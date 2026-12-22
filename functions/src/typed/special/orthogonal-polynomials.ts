/* eslint-disable no-loss-of-precision -- special-function math constants (Airy, etc.)
   are written at full precision and round to the nearest IEEE-754 double. */
import { mathTyped } from '@danielsimonjr/mathts-core';
import { f64Unary } from '@danielsimonjr/mathts-matrix/internal';
import { kernelSource } from '../fast-paths/parallel-map.js';
import { lgammaScalar } from '@danielsimonjr/mathts-core/special';
import {
  MAX_CHEBYSHEV_ORDER,
  MAX_FERRERS_ORDER,
  MAX_LAGUERRE_ORDER,
  MAX_RECURRENCE_ORDER,
  assertArrayWork,
  assertLoopOrder,
} from '../../shared/limits.js';
import {
  bernsteinBasisSymbolic,
  orthopolyBinomialBigInt,
  chebyshevTSymbolic,
  chebyshevUSymbolic,
  hermiteHSymbolic,
  laguerreLSymbolic,
  legendrePAssociatedSymbolic,
  legendrePSymbolic,
} from '../../shared/orthopoly-symbolic.js';
import { numberLiteral, type registerWorkerKernels } from '../fast-paths/worker-kernels.js';
import {
  chebyshevTDispatch,
  legendrePDispatch,
} from '../../wasm/special/array-dispatch/orthogonal-poly.js';

/** 64-bit float (default for decimals) */
type f64 = number;

/** Chebyshev polynomial of the first kind T_n(x). */
function chebyshevTScalar(n: f64, x: f64): f64 {
  // A non-finite order has no defined value, and the recurrence below would never end.
  if (!Number.isFinite(n)) return NaN;
  const ni = Math.round(n);
  if (ni === 0) return 1;
  if (ni === 1) return x;
  // The scalar is serialized into worker kernels, so it cannot import the shared limit.
  // chebyshevT has its own limit: one step is cheaper (chebyshevT(3.5e9, 0.5) took 17.5 s).
  if (ni > 4000000000) {
    throw new RangeError(`chebyshevT: n = ${ni} exceeds the supported maximum of 4000000000`);
  }
  let prev = 1,
    curr = x;
  for (let k = 2; k <= ni; k++) {
    let next = 2 * x * curr - prev;
    if (!Number.isFinite(next)) {
      // The product 2 x T_{k-1} is about twice the result, so it can leave the range one step
      // before T_k does. 2 (x T_{k-1} - prev / 2) is the same value (scaling by 2 is exact) with
      // no such intermediate. It is computed only here, so every finite result keeps its bits.
      next = 2 * (x * curr - 0.5 * prev);
      if (Number.isNaN(next)) return NaN;
      // For |x| > 1, |T_k(x)| grows with k and T_k(x) has the sign (-1)^k when x < -1, so the
      // first overflow decides the result. A further step would compute Infinity - Infinity.
      if (!Number.isFinite(next)) return x < 0 && ni % 2 === 1 ? -Infinity : Infinity;
    }
    prev = curr;
    curr = next;
  }
  return curr;
}

/**
 * Certify a signed overflow, or return NaN to leave the answer to the recurrence.
 * For u = exp(-x²/2) H_n(x), u'' + q²u = 0 with q² = 2n + 1 - x².
 * In phase coordinates (u, u'/q), the radius is nondecreasing for x >= 0 and
 * the phase derivative differs from q by at most |q'/q|/2. Its integrated
 * error is log(q(0)/q(x))/2. At this order the initial radius exceeds 2^4000,
 * so any certified nonzero normalized component above the smallest double
 * is larger than the overflow threshold after restoring the radius.
 */
function hermiteOverflow(n: f64, x: f64): f64 {
  if (n < 1024 || Number.isNaN(x)) return NaN;
  const ax = Math.abs(x);
  const odd = n % 2 === 1;
  const k2 = 2 * n + 1;
  const k = Math.sqrt(k2);
  if (ax >= k) {
    // The Jacobi matrix bounds every Hermite root by sqrt(2(n-1)).
    // Pairing opposite roots gives factors x² - root² >= 3 here.
    return odd && x < 0 ? -Infinity : Infinity;
  }
  if (odd && ax === 0) return 0;
  const fraction = ax / k;
  const error = -0.25 * Math.log1p(-fraction * fraction);
  if (error >= 1) return NaN;
  const q = Math.sqrt((k - ax) * (k + ax));
  const phase = (k2 * Math.asin(fraction) + ax * q) / 2;
  const wave = odd ? Math.sin(phase) : Math.cos(phase);
  const roundoff = 1.7763568394002505e-15 * phase;
  if (Math.abs(wave) <= error + roundoff + 5e-324) return NaN;
  const sign = Math.floor(n / 2) % 2 === 0 ? wave : -wave;
  return sign < 0 !== (odd && x < 0) ? -Infinity : Infinity;
}

/** Hermite polynomial H_n(x) (physicist's convention). */
function hermiteHScalar(n: f64, x: f64): f64 {
  // A non-finite order has no defined value, and the recurrence below would never end.
  if (!Number.isFinite(n) || n < 0) return NaN;
  const ni = Math.round(n);
  if (ni === 0) return 1;
  if (ni === 1) return 2 * x;
  // The scalar is serialized into worker kernels, so it cannot import the shared limit.
  // The literal is MAX_RECURRENCE_ORDER of shared/limits.ts. The values leave the double range
  // after a few hundred steps, but the sign of H_n(x) oscillates with n (H_1000(1.5) < 0 and
  // H_1001(1.5) < 0 with H_300(10) > 0), so the recurrence runs to the end on a rescaled copy.
  if (ni > 2500000000) {
    throw new RangeError(`hermiteH: n = ${ni} exceeds the supported maximum of 2500000000`);
  }
  const certified = hermiteOverflow(ni, x);
  if (!Number.isNaN(certified)) return certified;
  if (Number.isNaN(x)) return NaN;
  // Close to a zero or turning point the phase bound can be inconclusive.
  if (ni > 10000000) {
    throw new RangeError('hermiteH: uncertified overflow requires degree at most 10000000');
  }
  // Scaling by a power of 2 is exact. `curr` stays at or below 2^600 after each step, so a step
  // leaves the range only when |x| is above about 2^422 (or infinite); the true value is then the
  // leading term (2 x)^n, with its sign. `e` counts the scales: H_n(x) = curr * 2^(600 e).
  const big = Math.pow(2, 600);
  const small = Math.pow(2, -600);
  let prev = 1,
    curr = 2 * x,
    e = 0;
  for (let k = 2; k <= ni; k++) {
    const next = 2 * x * curr - 2 * (k - 1) * prev;
    if (Number.isNaN(next)) return NaN;
    if (!Number.isFinite(next)) return x < 0 && ni % 2 === 1 ? -Infinity : Infinity;
    prev = curr;
    curr = next;
    if (Math.abs(curr) > big) {
      prev *= small;
      curr *= small;
      e++;
    }
  }
  // Scale back in steps: the value is +-Infinity (with the sign of the scaled recurrence) when it
  // is out of range. There is no shortcut "e >= 2 gives Infinity": H_1001(0) is exactly 0.
  for (let i = 0; i < e && curr !== 0 && Number.isFinite(curr); i++) curr *= big;
  return curr;
}

/** Laguerre polynomial L_n(x). */
function laguerreLScalar(n: f64, x: f64): f64 {
  // A non-finite order has no defined value, and the recurrence below would never end.
  if (!Number.isFinite(n)) return NaN;
  const ni = Math.round(n);
  if (ni === 0) return 1;
  if (ni === 1) return 1 - x;
  // The scalar is serialized into worker kernels, so it cannot import the shared limit.
  // The literal is MAX_LAGUERRE_ORDER of shared/limits.ts.
  if (ni > 1000000000) {
    throw new RangeError(`laguerreL: n = ${ni} exceeds the supported maximum of 1000000000`);
  }
  // Rescaled recurrence (see hermiteHScalar): the values overflow and their sign oscillates with
  // n (L_1001(3000) < 0 and L_2000(3000) > 0). The numerator (2k - 1 - x) L_{k-1} is about k times
  // the result, so it overflowed before the result did.
  const big = Math.pow(2, 600);
  const small = Math.pow(2, -600);
  let prev = 1,
    curr = 1 - x,
    e = 0;
  for (let k = 2; k <= ni; k++) {
    const next = ((2 * k - 1 - x) * curr - (k - 1) * prev) / k;
    if (Number.isNaN(next)) return NaN;
    // A step out of range means |x| above about 2^422: the value is the leading term
    // (-x)^n / n! with its sign.
    if (!Number.isFinite(next)) return x > 0 && ni % 2 === 1 ? -Infinity : Infinity;
    prev = curr;
    curr = next;
    if (Math.abs(curr) > big) {
      prev *= small;
      curr *= small;
      e++;
    }
  }
  for (let i = 0; i < e && curr !== 0 && Number.isFinite(curr); i++) curr *= big;
  return curr;
}

/** Legendre polynomial P_n(x). */
function legendrePScalar(n: f64, x: f64): f64 {
  // A non-finite order has no defined value, and the recurrence below would never end.
  if (!Number.isFinite(n)) return NaN;
  const ni = Math.round(n);
  if (ni === 0) return 1;
  if (ni === 1) return x;
  // The scalar is serialized into worker kernels, so it cannot import the shared limit.
  if (ni > 2500000000) {
    throw new RangeError(`legendreP: n = ${ni} exceeds the supported maximum of 2500000000`);
  }
  let prev = 1,
    curr = x;
  for (let k = 2; k <= ni; k++) {
    let next = ((2 * k - 1) * x * curr - (k - 1) * prev) / k;
    if (!Number.isFinite(next)) {
      // The numerator (2k - 1) x P_{k-1} is about k times the result, so it can leave the range
      // before P_k does (legendreP(741, 1.5) gave NaN). x P_{k-1} + ((k - 1) / k) (x P_{k-1} - prev)
      // is the same value with no such intermediate. It is computed only here, so every finite
      // result keeps its bits.
      next = x * curr + ((k - 1) / k) * (x * curr - prev);
      if (Number.isNaN(next)) return NaN;
      // For |x| > 1, P_k is monotone in k (|P_k(x)| >= |x|^k) with the sign of x^k, so the first
      // overflow decides. |x| <= 1 never overflows. A further step would compute Infinity - Infinity.
      if (!Number.isFinite(next)) return x < 0 && ni % 2 === 1 ? -Infinity : Infinity;
    }
    prev = curr;
    curr = next;
  }
  return curr;
}

// =============================================================================
// Orthogonal Polynomials
// =============================================================================

/** The per-call budget of each polynomial family: the order limit of its scalar (#1290). */
const POLYNOMIAL_CALL_BUDGET = {
  chebyshevT: MAX_CHEBYSHEV_ORDER,
  hermiteH: 10_000_000,
  laguerreL: MAX_LAGUERRE_ORDER,
  legendreP: MAX_RECURRENCE_ORDER,
} as const;

/**
 * Recurrence steps that `chebyshevTScalar` and `legendrePScalar` run for the degree `ni` at `x`.
 * For `|x| > 1` both stop at the first overflow: `|T_k(x)| >= (|x| + sqrt(x^2 - 1))^k / 2` and
 * `P_k(x) >= |x|^k` (the mean of `(x + sqrt(x^2 - 1) cos t)^k`, by Jensen), so the value
 * is above the largest double after about `709.8 / ln|x|` steps. A NaN `x` ends at the first step.
 */
function overflowSteps(kind: 'chebyshevT' | 'legendreP', ni: number, x: number): number {
  if (Number.isNaN(x)) return 0;
  const ax = Math.abs(x);
  if (ax <= 1) return ni;
  const rate = kind === 'chebyshevT' ? Math.acosh(ax) : Math.log(ax);
  return Math.min(ni, Math.ceil(709.8 / rate) + 3);
}

/**
 * Throw a RangeError when one array call of `chebyshevT`, `hermiteH`, `legendreP` or `laguerreL`
 * needs more recurrence steps than the order limit of its scalar. The scalar limit bounds one
 * element, so an array of 1000 elements at the largest degree ran for hours. A degree that the
 * scalar rejects keeps the message of the scalar. `laguerreL` and `hermiteH` count the full degree
 * for every element that is not NaN.
 *
 * @param kind - Polynomial family
 * @param n - Degree
 * @param xs - Arguments
 * @throws RangeError if the total work is above the budget of the family
 */
function assertPolynomialArrayWork(
  kind: keyof typeof POLYNOMIAL_CALL_BUDGET,
  n: number,
  xs: Float64Array
): void {
  if (!Number.isFinite(n)) return;
  const ni = Math.round(n);
  const max = POLYNOMIAL_CALL_BUDGET[kind];
  if (ni < 2 || ni > max || ni * xs.length <= max) return;
  let steps = 0;
  for (let i = 0; i < xs.length; i++) {
    if (Number.isNaN(xs[i])) continue;
    steps +=
      kind === 'laguerreL'
        ? ni
        : kind === 'hermiteH'
          ? Number.isNaN(hermiteOverflow(ni, xs[i]))
            ? ni
            : 0
          : overflowSteps(kind, ni, xs[i]);
  }
  assertArrayWork(kind, n, xs.length, Math.ceil(steps), max);
}

/** Validate and extract a plain number array for orthogonal polynomial evaluation. */
function assertNumberArray(name: string, arr: unknown[]): number[] {
  const out = new Array<number>(arr.length);
  for (let i = 0; i < arr.length; i++) {
    const v = arr[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${name}: array elements must be numbers, got ${typeof v} at index ${i}`);
    }
    out[i] = v;
  }
  return out;
}

/** Chebyshev polynomial of the second kind U_n(x). */
function chebyshevUScalar(n: f64, x: f64): f64 {
  if (!Number.isFinite(n) || Number.isNaN(x)) return NaN;
  if (!Number.isInteger(n)) {
    if (x === 1) return n + 1;
    if (x > -1 && x < 1) {
      return Math.sin((n + 1) * Math.acos(x)) / Math.sqrt(1 - x * x);
    }
    if (x > 1) {
      return Math.sinh((n + 1) * Math.acosh(x)) / Math.sqrt(x * x - 1);
    }
    return NaN;
  }
  if (n === -1) return 0;
  if (n < -1) return -chebyshevUScalar(-n - 2, x);
  if (n === 0) return 1;
  if (n === 1) return x === 0 ? 0 : 2 * x;
  if (n > MAX_CHEBYSHEV_ORDER) {
    throw new RangeError(
      `chebyshevU: n = ${n} exceeds the supported maximum of ${MAX_CHEBYSHEV_ORDER}`
    );
  }
  if (!Number.isFinite(x)) {
    if (x === Infinity) return Infinity;
    return n % 2 === 1 ? -Infinity : Infinity;
  }
  let prev = 1;
  let curr = 2 * x;
  for (let k = 2; k <= n; k++) {
    let next = 2 * x * curr - prev;
    if (!Number.isFinite(next)) {
      next = 2 * (x * curr - 0.5 * prev);
      if (Number.isNaN(next)) return NaN;
      if (!Number.isFinite(next)) return x < 0 && n % 2 === 1 ? -Infinity : Infinity;
    }
    prev = curr;
    curr = next;
  }
  return curr === 0 ? 0 : curr;
}

/** Generalized Laguerre polynomial L_n^(alpha)(x). */
function laguerreLGeneralizedScalar(n: f64, alpha: f64, x: f64): f64 {
  if (!Number.isFinite(n) || !Number.isFinite(alpha) || Number.isNaN(x) || n < 0) return NaN;
  if (!Number.isInteger(n)) {
    throw new RangeError(`laguerreL: degree n must be a non-negative integer, got ${n}`);
  }
  if (n === 0) return 1;
  if (n === 1) return 1 + alpha - x;
  if (n > 1000000000) {
    throw new RangeError(`laguerreL: n = ${n} exceeds the supported maximum of 1000000000`);
  }
  const big = Math.pow(2, 600);
  const small = Math.pow(2, -600);
  let prev = 1;
  let curr = 1 + alpha - x;
  let e = 0;
  for (let k = 2; k <= n; k++) {
    const next = ((2 * k - 1 + alpha - x) * curr - (k - 1 + alpha) * prev) / k;
    if (Number.isNaN(next)) return NaN;
    if (!Number.isFinite(next)) return x > 0 && n % 2 === 1 ? -Infinity : Infinity;
    prev = curr;
    curr = next;
    if (Math.abs(curr) > big) {
      prev *= small;
      curr *= small;
      e++;
    }
  }
  for (let i = 0; i < e && curr !== 0 && Number.isFinite(curr); i++) curr *= big;
  return curr;
}

/** Bernstein basis polynomial B_{k,n}(x) = C(n, k) * x^k * (1 - x)^(n - k). */
function bernsteinBasisScalar(n: f64, k: f64, x: f64): f64 {
  if (!Number.isFinite(n) || !Number.isFinite(k) || Number.isNaN(x)) return NaN;
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`bernstein: degree n must be a non-negative integer, got ${n}`);
  }
  if (!Number.isInteger(k)) {
    throw new RangeError(`bernstein: index k must be an integer, got ${k}`);
  }
  if (k < 0 || k > n) return 0;
  const coeff = Number(orthopolyBinomialBigInt(n, k));
  const xPow = k === 0 ? 1 : Math.pow(x, k);
  const omxPow = n - k === 0 ? 1 : Math.pow(1 - x, n - k);
  return coeff * xPow * omxPow;
}

/**
 * Chebyshev polynomial of the first kind T_n(x).
 *
 * Accepts a scalar `number`, a `Float64Array`, a plain `number[]`, or a
 * symbolic variable/expression `string` (returning the exact expanded
 * polynomial string).
 *
 * @param n - Degree
 * @param x - Input value, array of values, or symbolic variable string
 * @returns T_n(x)
 */
export const chebyshevT = mathTyped('chebyshevT', {
  'number, number': chebyshevTScalar,
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertPolynomialArrayWork('chebyshevT', n, x);
    return chebyshevTDispatch(n, x, (deg, arr) => f64Unary(arr, (v) => chebyshevTScalar(deg, v)));
  },
  'number, Array': (n: f64, x: unknown[]): number[] => {
    const nums = assertNumberArray('chebyshevT', x);
    assertPolynomialArrayWork('chebyshevT', n, new Float64Array(nums));
    return nums.map((v) => chebyshevTScalar(n, v));
  },
  'number, string': (n: f64, x: string): string => chebyshevTSymbolic(n, x),
});

/**
 * Chebyshev polynomial of the second kind U_n(x).
 *
 * Accepts a scalar `number`, a `Float64Array`, a plain `number[]`, or a
 * symbolic variable/expression `string`.
 *
 * @param n - Non-negative integer degree
 * @param x - Input value, array of values, or symbolic variable string
 * @returns U_n(x)
 */
export const chebyshevU = mathTyped('chebyshevU', {
  'number, number': chebyshevUScalar,
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    const effN = Number.isInteger(n) ? (n < -1 ? -n - 2 : n) : 0;
    assertPolynomialArrayWork('chebyshevT', effN, x);
    return f64Unary(x, (v) => chebyshevUScalar(n, v));
  },
  'number, Array': (n: f64, x: unknown[]): number[] => {
    const nums = assertNumberArray('chebyshevU', x);
    const effN = Number.isInteger(n) ? (n < -1 ? -n - 2 : n) : 0;
    assertPolynomialArrayWork('chebyshevT', effN, new Float64Array(nums));
    return nums.map((v) => chebyshevUScalar(n, v));
  },
  'number, string': (n: f64, x: string): string => chebyshevUSymbolic(n, x),
});

/**
 * Hermite polynomial H_n(x) (physicist's convention).
 *
 * Accepts a scalar `number`, a `Float64Array`, a plain `number[]`, or a
 * symbolic variable/expression `string`.
 *
 * @param n - Degree
 * @param x - Input value, array of values, or symbolic variable string
 * @returns H_n(x)
 */
export const hermiteH = mathTyped('hermiteH', {
  'number, number': hermiteHScalar,
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertPolynomialArrayWork('hermiteH', n, x);
    return f64Unary(x, (v) => hermiteHScalar(n, v));
  },
  'number, Array': (n: f64, x: unknown[]): number[] => {
    const nums = assertNumberArray('hermiteH', x);
    assertPolynomialArrayWork('hermiteH', n, new Float64Array(nums));
    return nums.map((v) => hermiteHScalar(n, v));
  },
  'number, string': (n: f64, x: string): string => hermiteHSymbolic(n, x),
});

/**
 * Laguerre polynomial `L_n(x)` and generalized (associated) Laguerre
 * polynomial `L_n^(alpha)(x)`.
 *
 * Accepts 2 arguments `(n, x)` for ordinary Laguerre or 3 arguments
 * `(n, alpha, x)` for generalized Laguerre. `x` may be a `number`,
 * `Float64Array`, plain `number[]`, or symbolic `string`.
 *
 * @param n - Degree
 * @param alphaOrX - Parameter alpha (3-arg) or input value (2-arg)
 * @param x - Input value (3-arg)
 * @returns `L_n(x)` or `L_n^(alpha)(x)`
 */
export const laguerreL = mathTyped('laguerreL', {
  'number, number': laguerreLScalar,
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertPolynomialArrayWork('laguerreL', n, x);
    return f64Unary(x, (v) => laguerreLScalar(n, v));
  },
  'number, Array': (n: f64, x: unknown[]): number[] => {
    const nums = assertNumberArray('laguerreL', x);
    assertPolynomialArrayWork('laguerreL', n, new Float64Array(nums));
    return nums.map((v) => laguerreLScalar(n, v));
  },
  'number, string': (n: f64, x: string): string => laguerreLSymbolic(n, 0, x),
  'number, number, number': laguerreLGeneralizedScalar,
  'number, number, Float64Array': (n: f64, alpha: f64, x: Float64Array): Float64Array => {
    assertPolynomialArrayWork('laguerreL', n, x);
    return f64Unary(x, (v) => laguerreLGeneralizedScalar(n, alpha, v));
  },
  'number, number, Array': (n: f64, alpha: f64, x: unknown[]): number[] => {
    const nums = assertNumberArray('laguerreL', x);
    assertPolynomialArrayWork('laguerreL', n, new Float64Array(nums));
    return nums.map((v) => laguerreLGeneralizedScalar(n, alpha, v));
  },
  'number, number, string': (n: f64, alpha: f64, x: string): string =>
    laguerreLSymbolic(n, alpha, x),
});

/**
 * Associated Legendre function `P_n^m(x)` supporting:
 * - `branchCut = 2` (default, Ferrers on `[-1, 1]` with Condon-Shortley phase `(-1)^m`)
 * - `branchCut = 3` (Legendre type 3 on `(1, +inf)` with `(x^2 - 1)^(m/2)` and no `(-1)^m`)
 * - negative integer `m` (`-|m|`)
 * - `norm = true` (orthonormal scaling `sqrt((2n + 1)/2 * (n - m)! / (n + m)!)`)
 */
function assocLegendreValue(n: number, m: number, x: f64, norm: boolean, branchCut: 2 | 3): f64 {
  if (Number.isNaN(x) || !Number.isFinite(n) || !Number.isFinite(m)) return NaN;
  const ni = Math.round(n);
  const mi = Math.round(m);
  if (ni < 0) return NaN;
  if (Math.abs(mi) > ni) return 0;
  if (branchCut === 2 && Math.abs(x) > 1) return NaN;
  if (branchCut === 3 && x < -1) return NaN;

  assertLoopOrder('legendreP', 'n', ni, MAX_FERRERS_ORDER);
  const am = Math.abs(mi);
  const useOutside = branchCut === 3 && x > 1;
  const rad = useOutside ? Math.sqrt(x * x - 1) : Math.sqrt(Math.max(0, 1 - x * x));
  const csStep = useOutside ? 1 : -1;

  let pmm = 1;
  if (am > 0) {
    let fact = 1;
    for (let i = 1; i <= am; i++) {
      pmm *= csStep * fact * rad;
      fact += 2;
    }
  }
  let val: f64;
  if (ni === am) {
    val = pmm;
  } else {
    let pmmp1 = x * (2 * am + 1) * pmm;
    if (ni === am + 1) {
      val = pmmp1;
    } else {
      let pnn = pmmp1;
      for (let nn = am + 2; nn <= ni; nn++) {
        pnn = ((2 * nn - 1) * x * pmmp1 - (nn + am - 1) * pmm) / (nn - am);
        pmm = pmmp1;
        pmmp1 = pnn;
      }
      val = pnn;
    }
  }

  if (mi < 0) {
    const sign = !useOutside && am % 2 === 1 ? -1 : 1;
    const ratio = Math.exp(lgammaScalar(ni - am + 1) - lgammaScalar(ni + am + 1));
    val = sign * ratio * val;
  }

  if (norm) {
    const scale = Math.sqrt(
      ((2 * ni + 1) / 2) * Math.exp(lgammaScalar(ni - mi + 1) - lgammaScalar(ni + mi + 1))
    );
    val *= scale;
  }
  return val;
}

/**
 * Evaluate associated Legendre function `P_n^m(x)` and its 1st/2nd derivatives matching
 * `scipy.special.assoc_legendre_p`.
 */
function assocLegendreWithDerivs(
  n: number,
  m: number,
  x: f64,
  norm: boolean,
  branchCut: 2 | 3,
  diffN: 0 | 1 | 2
): f64 | f64[] {
  const p = assocLegendreValue(n, m, x, norm, branchCut);
  if (diffN === 0) return p;
  if (Number.isNaN(p)) {
    return diffN === 1 ? [NaN, NaN] : [NaN, NaN, NaN];
  }
  const ni = Math.round(n);
  const mi = Math.round(m);
  const am = Math.abs(mi);
  const normScale = norm
    ? Math.sqrt(
        ((2 * ni + 1) / 2) * Math.exp(lgammaScalar(ni - mi + 1) - lgammaScalar(ni + mi + 1))
      )
    : 1;

  // Endpoint x = +/-1 exact limits
  if (Math.abs(x) === 1) {
    const s = x < 0 ? -1 : 1;
    let d1: f64;
    let d2: f64;
    if (am === 0) {
      const p1 = (ni * (ni + 1)) / 2;
      const p2 = ((ni - 1) * ni * (ni + 1) * (ni + 2)) / 8;
      d1 = (s < 0 && (ni + 1) % 2 === 1 ? -1 : 1) * p1 * normScale;
      d2 = (s < 0 && ni % 2 === 1 ? -1 : 1) * p2 * normScale;
    } else if (am === 1) {
      d1 = Infinity;
      d2 = Infinity;
    } else if (am === 2) {
      const base1 = -((ni - 1) * ni * (ni + 1) * (ni + 2)) / 4;
      const base2 = -((ni - 1) * ni * (ni + 1) * (ni + 2) * (ni * (ni + 1) - 6)) / 12;
      const negFactor = mi < 0 ? Math.exp(lgammaScalar(ni - 2 + 1) - lgammaScalar(ni + 2 + 1)) : 1;
      d1 = (s < 0 && (ni + 1) % 2 === 1 ? -1 : 1) * base1 * negFactor * normScale;
      d2 = (s < 0 && ni % 2 === 1 ? -1 : 1) * base2 * negFactor * normScale;
    } else {
      d1 = 0;
      d2 = 0;
    }
    return diffN === 1 ? [p, d1] : [p, d1, d2];
  }

  // Interior / outside-cut exact recurrence: (1 - x^2) P'_n^m = -n x P_n^m + (n + m) P_{n-1}^m
  const oneMinusX2 = 1 - x * x;
  const pUnnorm = norm ? assocLegendreValue(ni, mi, x, false, branchCut) : p;
  const pPrevUnnorm = ni - 1 >= am ? assocLegendreValue(ni - 1, mi, x, false, branchCut) : 0;
  const d1Unnorm = (-ni * x * pUnnorm + (ni + mi) * pPrevUnnorm) / oneMinusX2;
  const d1 = d1Unnorm * normScale;
  if (diffN === 1) return [p, d1];
  // Legendre ODE: (1 - x^2) P'' = 2 x P' - (n(n+1) - m^2/(1 - x^2)) P
  const d2Unnorm =
    (2 * x * d1Unnorm - (ni * (ni + 1) - (mi * mi) / oneMinusX2) * pUnnorm) / oneMinusX2;
  return [p, d1, d2Unnorm * normScale];
}

/**
 * Legendre polynomial `P_n(x)` (2 arguments) or associated Legendre function `P_n^m(x)`
 * (3 arguments, supporting `-n <= m <= n` with Condon-Shortley phase `(-1)^m`).
 *
 * @param n - Degree (`n >= 0`)
 * @param mOrX - Order `m` (3-arg form) or argument `x` (2-arg form)
 * @param x - Argument `x in [-1, 1]` (3-arg form)
 * @returns `P_n(x)` or `P_n^m(x)`
 */
export const legendreP = mathTyped('legendreP', {
  'number, number': legendrePScalar,
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertPolynomialArrayWork('legendreP', n, x);
    return legendrePDispatch(n, x, (deg, arr) => f64Unary(arr, (v) => legendrePScalar(deg, v)));
  },
  'number, Array': (n: f64, x: unknown[]): number[] => {
    const nums = assertNumberArray('legendreP', x);
    assertPolynomialArrayWork('legendreP', n, new Float64Array(nums));
    return nums.map((v) => legendrePScalar(n, v));
  },
  'number, string': (n: f64, x: string): string => legendrePSymbolic(n, x),
  'number, number, number': (n: f64, m: f64, x: f64): f64 => assocLegendreValue(n, m, x, false, 2),
  'number, number, Float64Array': (n: f64, m: f64, x: Float64Array): Float64Array =>
    f64Unary(x, (v) => assocLegendreValue(n, m, v, false, 2)),
  'number, number, Array': (n: f64, m: f64, x: unknown[]): number[] =>
    assertNumberArray('legendreP', x).map((v) => assocLegendreValue(n, m, v, false, 2)),
  'number, number, string': (n: f64, m: f64, x: string): string =>
    legendrePAssociatedSymbolic(n, m, x),
});

/** Evaluate the n-th degree Bernstein polynomial approximation of `f` at scalar `t`. */
function bernsteinApproxScalar(f: (u: number) => number, n: f64, t: f64): f64 {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`bernstein: degree n must be a non-negative integer, got ${n}`);
  }
  if (Number.isNaN(t)) return NaN;
  if (n === 0) return f(0);
  let sum = 0;
  for (let k = 0; k <= n; k++) {
    sum += f(k / n) * bernsteinBasisScalar(n, k, t);
  }
  return sum;
}

/**
 * Bernstein basis polynomial `B_{k,n}(x) = C(n, k) * x^k * (1 - x)^(n - k)`,
 * or MATLAB-style Bernstein polynomial approximation `bernstein(f, n, t)`.
 *
 * - `bernstein(n, k, x)` evaluates the basis polynomial at a `number`,
 *   `Float64Array`, `number[]`, or symbolic variable `string`.
 * - `bernstein(f, n, t)` evaluates the `n`-th degree Bernstein approximation of
 *   a callback `f: (u: number) => number` at `t`.
 *
 * @param nOrFn - Degree `n` (basis mode) or function `f` (approximation mode)
 * @param kOrN - Basis index `k` (basis mode) or degree `n` (approximation mode)
 * @param x - Evaluation point(s) or symbolic variable string
 * @returns Evaluated value(s) or symbolic expression string
 */
export const bernstein = mathTyped('bernstein', {
  'number, number, number': bernsteinBasisScalar,
  'number, number, Float64Array': (n: f64, k: f64, x: Float64Array): Float64Array =>
    f64Unary(x, (v) => bernsteinBasisScalar(n, k, v)),
  'number, number, Array': (n: f64, k: f64, x: unknown[]): number[] =>
    assertNumberArray('bernstein', x).map((v) => bernsteinBasisScalar(n, k, v)),
  'number, number, string': (n: f64, k: f64, x: string): string => bernsteinBasisSymbolic(n, k, x),
  'function, number, number': (f: (u: number) => number, n: f64, t: f64): f64 =>
    bernsteinApproxScalar(f, n, t),
  'function, number, Float64Array': (
    f: (u: number) => number,
    n: f64,
    t: Float64Array
  ): Float64Array => f64Unary(t, (v) => bernsteinApproxScalar(f, n, v)),
  'function, number, Array': (f: (u: number) => number, n: f64, t: unknown[]): number[] =>
    assertNumberArray('bernstein', t).map((v) => bernsteinApproxScalar(f, n, v)),
});

/**
 * Construct the Bernstein matrix of degree `n`.
 *
 * Matches MATLAB's `bernsteinMatrix(n, t)`: entry `(i, j)` is
 * `B_{j,n}(t_i) = C(n, j) * t_i^j * (1 - t_i)^(n - j)` for `j = 0, ..., n`.
 * When `t` is omitted, defaults to `[0, 1/n, 2/n, ..., 1]` (or `[0]` when
 * `n = 0`), yielding an `(n + 1) x (n + 1)` matrix. Supports numeric vectors
 * (`number[]`, `Float64Array`) and symbolic variables (`string`, `string[]`).
 *
 * @param n - Non-negative integer degree
 * @param t - Optional evaluation points or symbolic variable(s)
 * @returns Numeric `number[][]` or symbolic `string[][]` Bernstein matrix
 */
export function bernsteinMatrix(n: number): number[][];
export function bernsteinMatrix(n: number, t: readonly number[] | Float64Array): number[][];
export function bernsteinMatrix(n: number, t: string | readonly string[]): string[][];
export function bernsteinMatrix(
  n: number,
  t?: readonly number[] | Float64Array | string | readonly string[]
): number[][] | string[][] {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`bernsteinMatrix: degree n must be a non-negative integer, got ${n}`);
  }
  if (n > 200) {
    throw new RangeError(`bernsteinMatrix: degree ${n} exceeds maximum of 200`);
  }
  if (t === undefined) {
    const pts = n === 0 ? [0] : Array.from({ length: n + 1 }, (_, i) => i / n);
    return pts.map((ti) => Array.from({ length: n + 1 }, (_, j) => bernsteinBasisScalar(n, j, ti)));
  }
  if (typeof t === 'string') {
    return [Array.from({ length: n + 1 }, (_, j) => bernsteinBasisSymbolic(n, j, t))];
  }
  if (t instanceof Float64Array) {
    const out: number[][] = new Array(t.length);
    for (let i = 0; i < t.length; i++) {
      out[i] = Array.from({ length: n + 1 }, (_, j) => bernsteinBasisScalar(n, j, t[i]));
    }
    return out;
  }
  if (!Array.isArray(t)) {
    throw new TypeError(
      'bernsteinMatrix: t must be a numeric array, Float64Array, string, or string[]'
    );
  }
  if (t.length === 0) return [];
  if (t.every((v) => typeof v === 'string')) {
    return t.map((ti) => Array.from({ length: n + 1 }, (_, j) => bernsteinBasisSymbolic(n, j, ti)));
  }
  const nums = assertNumberArray('bernsteinMatrix', t);
  return nums.map((ti) => Array.from({ length: n + 1 }, (_, j) => bernsteinBasisScalar(n, j, ti)));
}

/** Normalization modes supported by MATLAB-compatible {@link legendre}. */
export type LegendreNorm = 'unnorm' | 'sch' | 'norm';

/**
 * MATLAB-compatible associated Legendre vector `legendre(n, x, norm?)`,
 * returning `[P_n^0(x), P_n^1(x), ..., P_n^n(x)]` for all orders `m = 0..n`.
 *
 * - `'unnorm'` (default): standard Ferrers `P_n^m(x)` with Condon-Shortley phase `(-1)^m`.
 * - `'sch'`: Schmidt semi-normalized (`m = 0 -> P_n^0`; `m > 0 -> (-1)^m sqrt(2 (n-m)!/(n+m)!) P_n^m`).
 * - `'norm'`: fully normalized (`(-1)^m sqrt((n + 1/2) (n-m)!/(n+m)!) P_n^m`).
 */
export function legendre(n: number, x: number, norm?: LegendreNorm): number[];
export function legendre(
  n: number,
  x: Float64Array | readonly number[],
  norm?: LegendreNorm
): number[][];
export function legendre(
  n: number,
  x: number | Float64Array | readonly number[],
  norm: LegendreNorm = 'unnorm'
): number[] | number[][] {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`legendre: degree n must be a non-negative integer, got ${n}`);
  }
  if (norm !== 'unnorm' && norm !== 'sch' && norm !== 'norm') {
    throw new RangeError(
      `legendre: unknown normalization "${String(norm)}" (expected "unnorm", "sch", or "norm")`
    );
  }
  if (typeof x !== 'number') {
    const len = x.length;
    const rows: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(len));
    for (let j = 0; j < len; j++) {
      const col = legendre(n, x[j], norm);
      for (let m = 0; m <= n; m++) rows[m][j] = col[m];
    }
    return rows;
  }
  const out = new Array<number>(n + 1);
  if (Number.isNaN(x) || Math.abs(x) > 1) {
    out.fill(NaN);
    return out;
  }
  for (let m = 0; m <= n; m++) {
    const raw = assocLegendreValue(n, m, x, false, 2);
    if (norm === 'unnorm') {
      out[m] = raw;
    } else if (norm === 'sch') {
      if (m === 0) {
        out[m] = raw;
      } else {
        const sign = m % 2 === 1 ? -1 : 1;
        const factor = Math.sqrt(2 * Math.exp(lgammaScalar(n - m + 1) - lgammaScalar(n + m + 1)));
        out[m] = sign * factor * raw;
      }
    } else {
      // MATLAB 'norm' keeps the Condon-Shortley phase (-1)^m already present in Ferrers `raw`.
      const factor = Math.sqrt(
        (n + 0.5) * Math.exp(lgammaScalar(n - m + 1) - lgammaScalar(n + m + 1))
      );
      out[m] = factor * raw;
    }
  }
  return out;
}

/** Options for SciPy-compatible {@link assocLegendreP}. */
export interface AssocLegendrePOptions {
  /** Orthonormal scaling `sqrt((2n+1)/2 * (n-m)!/(n+m)!)`. Defaults to `false`. */
  norm?: boolean;
  /** Branch-cut convention: `2` = Ferrers on `[-1, 1]` (default), `3` = type-3 on `(1, +inf)`. */
  branchCut?: 2 | 3;
  /** Derivative order `0 | 1 | 2`. Returns scalar for `0`, `[P, P']` for `1`, `[P, P', P'']` for `2`. */
  diffN?: 0 | 1 | 2;
}

/**
 * SciPy-compatible associated Legendre function `assocLegendreP(n, m, x, options?)`
 * matching `scipy.special.assoc_legendre_p`.
 */
export function assocLegendreP(
  n: number,
  m: number,
  x: number,
  options: AssocLegendrePOptions = {}
): number | number[] {
  if (typeof options !== 'object' || options === null) {
    throw new TypeError('assocLegendreP: options must be an object');
  }
  const norm = Boolean(options.norm);
  const branchCut = options.branchCut ?? 2;
  const diffN = options.diffN ?? 0;
  if (branchCut !== 2 && branchCut !== 3) {
    throw new RangeError(`assocLegendreP: branchCut must be 2 or 3, got ${String(branchCut)}`);
  }
  if (diffN !== 0 && diffN !== 1 && diffN !== 2) {
    throw new RangeError(`assocLegendreP: diffN must be 0, 1, or 2, got ${String(diffN)}`);
  }
  if (Number.isNaN(n) || Number.isNaN(m) || Number.isNaN(x)) {
    return diffN === 0 ? NaN : new Array<number>(diffN + 1).fill(NaN);
  }
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`assocLegendreP: degree n must be a non-negative integer, got ${n}`);
  }
  if (!Number.isInteger(m)) {
    throw new RangeError(`assocLegendreP: order m must be an integer, got ${m}`);
  }
  return assocLegendreWithDerivs(n, m, x, norm, branchCut, diffN);
}

export default {
  chebyshevT: [
    1,
    1,
    (n: number) =>
      kernelSource([chebyshevTScalar], `(x) => chebyshevTScalar(${numberLiteral(n)}, x)`),
  ],
  chebyshevU: [
    1,
    1,
    (n: number) =>
      kernelSource([chebyshevUScalar], `(x) => chebyshevUScalar(${numberLiteral(n)}, x)`),
  ],
  hermiteH: [
    1,
    1,
    (n: number) =>
      kernelSource(
        [hermiteOverflow, hermiteHScalar],
        `(x) => hermiteHScalar(${numberLiteral(n)}, x)`
      ),
  ],
  laguerreL: [
    1,
    1,
    (n: number) =>
      kernelSource([laguerreLScalar], `(x) => laguerreLScalar(${numberLiteral(n)}, x)`),
  ],
  legendreP: [
    1,
    1,
    (n: number) =>
      kernelSource([legendrePScalar], `(x) => legendrePScalar(${numberLiteral(n)}, x)`),
  ],
} satisfies Parameters<typeof registerWorkerKernels>[0];
