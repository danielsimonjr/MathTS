/* eslint-disable no-loss-of-precision -- special-function math constants (Airy, etc.)
   are written at full precision and round to the nearest IEEE-754 double. */
import { mathTyped } from '@danielsimonjr/mathts-core';
import { f64Unary } from '@danielsimonjr/mathts-matrix/internal';
import { kernelSource } from '../fast-paths/parallel-map.js';
import type { registerWorkerKernels } from '../fast-paths/worker-kernels.js';
import {
  airyUCoeffs,
  airyAsymPQ,
  airyScalar,
  airyAiScalar,
  airyBiScalar,
} from '../../wasm/special/scalars.js';
import {
  WASM_SPECIAL_THRESHOLD,
  airyAiDispatch,
  airyBiDispatch,
} from '../../wasm/special/wasm-bridge.js';

/** 64-bit float (default for decimals) */
type f64 = number;

// ---------------------------------------------------------------------------
// Gauss-Legendre nodes for the contour integrals of the Fresnel and Si/Ci tails
// (#1596 BUG-21, BUG-22). A function, not a module constant, so the worker
// kernels that serialize these scalars stay self-contained.
// ---------------------------------------------------------------------------

/** Gauss-Legendre nodes and weights on [-1, 1] computed by Newton iteration on P_n. */
function gaussLegendreRule(n: number): { nodes: number[]; weights: number[] } {
  const nodes: number[] = new Array<number>(n).fill(0);
  const weights: number[] = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    let z = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5));
    let derivative = 0;
    for (let iteration = 0; iteration < 100; iteration++) {
      let p1 = 1;
      let p2 = 0;
      for (let j = 1; j <= n; j++) {
        const p3 = p2;
        p2 = p1;
        p1 = ((2 * j - 1) * z * p2 - (j - 1) * p3) / j;
      }
      derivative = (n * (z * p1 - p2)) / (z * z - 1);
      const previous = z;
      z = previous - p1 / derivative;
      if (Math.abs(z - previous) < 1e-16) break;
    }
    // Store in ascending order.
    nodes[n - 1 - i] = z;
    weights[n - 1 - i] = 2 / ((1 - z * z) * derivative * derivative);
  }
  return { nodes, weights };
}

/**
 * Tail integrals for x >= 2.5 (Fresnel, kind 0) and x >= 8 (Si/Ci, kind 1), #1596 BUG-21/22.
 * Both integrate a decaying contour tail with Gauss-Legendre on 12 quadratically spaced panels,
 * because the power series lose digits to cancellation for large x.
 *   Fresnel: contour t = x + s (1 + i)/sqrt(2); C + iS = (1 + i)/2 - integral exp(i pi t^2 / 2) dt.
 *   Si/Ci:   contour t = x + i s; integral exp(i t)/t dt = -Ci - i (Si - pi/2).
 * The returned pair is [fresnelC, fresnelS] or [Ci, Si].
 */
function contourTail(x: f64, kind: 0 | 1): [f64, f64] {
  const { nodes, weights } = gaussLegendreRule(32);
  const length = kind === 0 ? 40 / x + 1 : 45;
  const panels = 12;
  let real = 0;
  let imag = 0;
  for (let panel = 0; panel < panels; panel++) {
    const a = length * (panel / panels) ** 2;
    const b = length * ((panel + 1) / panels) ** 2;
    const mid = (a + b) / 2;
    const half = (b - a) / 2;
    for (let k = 0; k < nodes.length; k++) {
      const u = mid + half * nodes[k];
      const w = weights[k] * half;
      if (kind === 0) {
        const tr = x + u * Math.SQRT1_2;
        const ti = u * Math.SQRT1_2;
        const magnitude = Math.exp(-Math.PI * tr * ti) * w;
        const phase = (Math.PI * (tr * tr - ti * ti)) / 2;
        const vr = magnitude * Math.cos(phase);
        const vi = magnitude * Math.sin(phase);
        real += (vr - vi) * Math.SQRT1_2;
        imag += (vr + vi) * Math.SQRT1_2;
      } else {
        // exp(i t) = exp(-u) (cos x + i sin x); 1/t = (x - i u)/(x^2 + u^2); dt = i du
        const magnitude = (Math.exp(-u) * w) / (x * x + u * u);
        const er = magnitude * Math.cos(x);
        const ei = magnitude * Math.sin(x);
        real += -(ei * x - er * u);
        imag += er * x + ei * u;
      }
    }
  }
  return kind === 0 ? [0.5 - real, 0.5 - imag] : [-real, Math.PI / 2 - imag];
}

/** Lambert W function (principal branch W_0). */
function lambertWScalar(x: f64): f64 {
  if (x < -1 / Math.E) return NaN;
  if (x === 0) return 0;
  if (x === Math.E) return 1;

  let w: f64;
  if (x < 1) {
    w = x;
  } else if (x < Math.E) {
    w = Math.log(x);
  } else {
    w = Math.log(x) - Math.log(Math.log(x));
  }

  for (let i = 0; i < 100; i++) {
    const ew = Math.exp(w);
    const wew = w * ew;
    const f = wew - x;
    const fp = ew * (w + 1);
    const fpp = ew * (w + 2);
    const dw = f / (fp - (f * fpp) / (2 * fp));
    w -= dw;
    if (Math.abs(dw) < 1e-15) break;
  }

  return w;
}

/** Lambert W function, lower real branch W_-1. Defined for x in [-1/e, 0); NaN otherwise. */
function lambertWm1Scalar(x: f64): f64 {
  if (x < -1 / Math.E || x >= 0) return NaN;
  if (x === -1 / Math.E) return -1;

  let w = Math.log(-x) - Math.log(-Math.log(-x));

  for (let i = 0; i < 60; i++) {
    const ew = Math.exp(w);
    const wew = w * ew;
    const f = wew - x;
    const fp = ew * (w + 1);
    const fpp = ew * (w + 2);
    const dw = f / (fp - (f * fpp) / (2 * fp));
    w -= dw;
    if (Math.abs(dw) < 1e-15) break;
  }

  return w;
}

/** Cosine integral Ci(x). */
function cosIntegralScalar(x: f64): f64 {
  if (x <= 0) return NaN;
  const euler = 0.5772156649015329;

  // The convergent power series (DLMF §6.6.4) is accurate in double precision up
  // to roughly x ~ 35 before catastrophic cancellation degrades it; the older
  // x <= 4 cutoff handed moderate x to a divergent asymptotic series that
  // produced wildly wrong values (e.g. Ci(10) overflowed to ~1e20). Use the
  // convergent series across its reliable range.
  if (x <= 8) {
    let sum: f64 = 0;
    let term: f64 = 1;
    for (let n = 1; n < 200; n++) {
      term *= (-x * x) / ((2 * n - 1) * (2 * n));
      sum += term / (2 * n);
      if (Math.abs(term / (2 * n)) < Math.abs(sum) * 1e-16) break;
    }
    return euler + Math.log(x) + sum;
  }
  if (x === Infinity) return 0;

  // Above x = 8 the series loses digits to cancellation (Ci(30) was off by 1e-4
  // relative, Ci(34.75) by 5%), so use the contour tail instead (#1596 BUG-22).
  return contourTail(x, 1)[0];
}

/** Sine integral Si(x). */
function sinIntegralScalar(x: f64): f64 {
  if (x === 0) return 0;

  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);

  if (ax > 8) {
    // The power series loses digits to cancellation for large x (Si(60) was
    // 1.6e7), so use the contour tail instead (#1596 BUG-22).
    if (ax === Infinity) return sign * (Math.PI / 2);
    return sign * contourTail(ax, 1)[1];
  }

  let sum: f64 = 0;
  let term: f64 = ax;
  for (let n = 0; n < 100; n++) {
    sum += term / (2 * n + 1);
    term *= (-ax * ax) / ((2 * n + 2) * (2 * n + 3));
    if (Math.abs(term / (2 * n + 3)) < 1e-15) break;
  }

  return sign * sum;
}

/** Exponential integral Ei(x). */
function expIntegralEiScalar(x: f64): f64 {
  if (x === 0) return -Infinity;
  const euler = 0.5772156649015329;

  if (Math.abs(x) <= 40) {
    let sum: f64 = 0;
    let term: f64 = 1;
    for (let n = 1; n < 200; n++) {
      term *= x / n;
      sum += term / n;
      if (Math.abs(term / n) < Math.abs(sum) * 1e-15) break;
    }
    return euler + Math.log(Math.abs(x)) + sum;
  }

  let sum: f64 = 1;
  let term: f64 = 1;
  for (let n = 1; n <= 30; n++) {
    term *= n / x;
    sum += term;
    if (Math.abs(term) < 1e-15) break;
  }
  return (Math.exp(x) / x) * sum;
}

/** Logarithmic integral li(x) = Ei(ln(x)). */
function logIntegralScalar(x: f64): f64 {
  if (x <= 0 || x === 1) return NaN;
  return expIntegralEiScalar(Math.log(x));
}

/** Fresnel cosine integral C(x). */
function fresnelCScalar(x: f64): f64 {
  const ax = Math.abs(x);
  const sign = x < 0 ? -1 : 1;
  if (ax > 2.5) {
    // The power series is capped at 50 terms and loses digits to cancellation
    // beyond x ~ 3 (C(5) was -0.028), so use the contour tail (#1596 BUG-21).
    if (ax === Infinity) return sign * 0.5;
    return sign * contourTail(ax, 0)[0];
  }

  let sum: f64 = ax;
  let term: f64 = ax;
  const piHalf = Math.PI / 2;
  const x4 = ax * ax * ax * ax;

  for (let n = 1; n < 50; n++) {
    term *= (((-piHalf * piHalf * x4) / (2 * n * (2 * n - 1))) * (4 * n - 3)) / (4 * n + 1);
    sum += term;
    if (Math.abs(term) < Math.abs(sum) * 1e-15) break;
  }

  return sign * sum;
}

// Airy scalars airyUCoeffs / airyAsymPQ / airyAiScalar / airyBiScalar live
// in ../../wasm/special/airy.ts (shared with the WASM-bridge JS fallbacks).

/** Fresnel sine integral S(x). */
function fresnelSScalar(x: f64): f64 {
  const ax = Math.abs(x);
  const sign = x < 0 ? -1 : 1;
  if (ax > 2.5) {
    // See fresnelCScalar (#1596 BUG-21).
    if (ax === Infinity) return sign * 0.5;
    return sign * contourTail(ax, 0)[1];
  }

  const piHalf = Math.PI / 2;
  let term: f64 = (piHalf * ax * ax * ax) / 3;
  let sum: f64 = term;
  const x4 = ax * ax * ax * ax;

  for (let n = 1; n < 50; n++) {
    term *= (((-piHalf * piHalf * x4) / ((2 * n + 1) * (2 * n))) * (4 * n - 1)) / (4 * n + 3);
    sum += term;
    if (Math.abs(term) < Math.abs(sum) * 1e-15) break;
  }

  return sign * sum;
}

// =============================================================================
// Lambert W Function
// =============================================================================

/**
 * Lambert W function.
 *
 * @param x - Input value (>= -1/e), or Float64Array of values
 * @param branch - Branch selector: 0 (default, principal branch W_0) or -1
 *   (lower real branch W_-1, defined for x in [-1/e, 0); NaN outside that range)
 * @returns W_branch(x)
 *
 * @example
 * lambertW(1) // ~0.5671 (omega constant)
 * lambertW(-0.3, -1) // ~-1.7813 (lower branch)
 */
export const lambertW = mathTyped('lambertW', {
  number: lambertWScalar,
  'number, number': (x: f64, branch: f64): f64 => {
    if (branch === 0) return lambertWScalar(x);
    if (branch === -1) return lambertWm1Scalar(x);
    throw new Error('lambertW: branch must be 0 or -1');
  },
  Float64Array: (x: Float64Array): Float64Array => f64Unary(x, lambertWScalar),
});

// =============================================================================
// Integral Functions
// =============================================================================

/**
 * Cosine integral Ci(x).
 *
 * @param x - Input value (positive), or Float64Array of values
 * @returns Ci(x)
 */
export const cosIntegral = mathTyped('cosIntegral', {
  number: cosIntegralScalar,
  Float64Array: (x: Float64Array): Float64Array => f64Unary(x, cosIntegralScalar),
});

/**
 * Sine integral Si(x).
 *
 * @param x - Input value, or Float64Array of values
 * @returns Si(x)
 */
export const sinIntegral = mathTyped('sinIntegral', {
  number: sinIntegralScalar,
  Float64Array: (x: Float64Array): Float64Array => f64Unary(x, sinIntegralScalar),
});

/**
 * Logarithmic integral li(x) = Ei(ln(x)).
 *
 * @param x - Input value (> 0, != 1), or Float64Array of values
 * @returns li(x)
 */
export const logIntegral = mathTyped('logIntegral', {
  number: logIntegralScalar,
  Float64Array: (x: Float64Array): Float64Array => f64Unary(x, logIntegralScalar),
});

/**
 * Exponential integral Ei(x).
 *
 * @param x - Input value (x != 0), or Float64Array of values
 * @returns Ei(x)
 */
export const expIntegralEi = mathTyped('expIntegralEi', {
  number: expIntegralEiScalar,
  Float64Array: (x: Float64Array): Float64Array => f64Unary(x, expIntegralEiScalar),
});

// =============================================================================
// Fresnel Integrals
// =============================================================================

/**
 * Fresnel cosine integral C(x) = integral_0^x cos(pi*t^2/2) dt.
 *
 * @param x - Input value, or Float64Array of values
 * @returns C(x)
 */
export const fresnelC = mathTyped('fresnelC', {
  number: fresnelCScalar,
  Float64Array: (x: Float64Array): Float64Array => f64Unary(x, fresnelCScalar),
});

/**
 * Fresnel sine integral S(x) = integral_0^x sin(pi*t^2/2) dt.
 *
 * @param x - Input value, or Float64Array of values
 * @returns S(x)
 */
export const fresnelS = mathTyped('fresnelS', {
  number: fresnelSScalar,
  Float64Array: (x: Float64Array): Float64Array => f64Unary(x, fresnelSScalar),
});

// =============================================================================
// Airy Functions
// =============================================================================

/**
 * Airy function of the first kind Ai(x).
 *
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; Airy kernels
 * are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * Algorithm:
 *   - |x| ≤ 4.5: power series (DLMF §9.2.2) — ~1e-10 relative error
 *   - x > 4.5:   decaying asymptotic exp(−ζ)/... (DLMF §9.7.3) — ~1e-7
 *   - x < −4.5:  oscillatory asymptotic sin/cos (DLMF §9.7.5) — ~1e-7
 *
 * Reference values (DLMF §9.2):
 *   Ai(0) ≈ 0.355028053887817
 *   Ai(1) ≈ 0.135292416312881
 *   Ai(−1) ≈ 0.535560883292352
 *
 * @param x - Input value, or Float64Array of values
 * @returns Ai(x)
 */
export const airyAi = mathTyped('airyAi', {
  number: airyAiScalar,
  Float64Array: (x: Float64Array): Float64Array => {
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return airyAiDispatch(x);
    }
    return f64Unary(x, airyAiScalar);
  },
});

/**
 * Airy function of the second kind Bi(x).
 *
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; Airy kernels
 * are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * Reference values (DLMF §9.2):
 *   Bi(0) ≈ 0.614926627446001
 *   Bi(1) ≈ 1.207423594952871
 *   Bi(−1) ≈ 0.103997389496945
 *
 * @param x - Input value, or Float64Array of values
 * @returns Bi(x)
 */
export const airyBi = mathTyped('airyBi', {
  number: airyBiScalar,
  Float64Array: (x: Float64Array): Float64Array => {
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return airyBiDispatch(x);
    }
    return f64Unary(x, airyBiScalar);
  },
});

export default {
  lambertW: [0, 0, () => kernelSource([lambertWScalar], '(x) => lambertWScalar(x)')],
  cosIntegral: [
    0,
    0,
    () =>
      kernelSource(
        [gaussLegendreRule, contourTail, cosIntegralScalar],
        '(x) => cosIntegralScalar(x)'
      ),
  ],
  sinIntegral: [
    0,
    0,
    () =>
      kernelSource(
        [gaussLegendreRule, contourTail, sinIntegralScalar],
        '(x) => sinIntegralScalar(x)'
      ),
  ],
  logIntegral: [
    0,
    0,
    () => kernelSource([expIntegralEiScalar, logIntegralScalar], '(x) => logIntegralScalar(x)'),
  ],
  expIntegralEi: [0, 0, () => kernelSource([expIntegralEiScalar], '(x) => expIntegralEiScalar(x)')],
  fresnelC: [
    0,
    0,
    () =>
      kernelSource([gaussLegendreRule, contourTail, fresnelCScalar], '(x) => fresnelCScalar(x)'),
  ],
  fresnelS: [
    0,
    0,
    () =>
      kernelSource([gaussLegendreRule, contourTail, fresnelSScalar], '(x) => fresnelSScalar(x)'),
  ],
  airyAi: [
    0,
    0,
    () =>
      kernelSource([airyUCoeffs, airyAsymPQ, airyScalar, airyAiScalar], '(x) => airyAiScalar(x)'),
  ],
  airyBi: [
    0,
    0,
    () =>
      kernelSource([airyUCoeffs, airyAsymPQ, airyScalar, airyBiScalar], '(x) => airyBiScalar(x)'),
  ],
} satisfies Parameters<typeof registerWorkerKernels>[0];
