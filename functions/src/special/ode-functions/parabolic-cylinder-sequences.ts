/**
 * Parabolic cylinder functions of `scipy.special` (#1631): `pbvv` and `pbwa`, and the sequences over
 * the order `pbdvSeq`, `pbvvSeq` and `pbdnSeq`.
 *
 * `D_v(x) = U(-v-1/2, x)` and `V_v(x) = V(-v-1/2, x)` solve `y'' = (x²/4 + a) y`, and `W(a, x)` solves
 * `y'' = (a - x²/4) y` (DLMF chapter 12). Each function is known at 0 (Γ values) and for a large `x`
 * (asymptotic series). Taylor steps of the ODE carry it from the end at which it is not dominated by
 * the second solution, so no value passes through a cancelling sum.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  cosPiScalar,
  cxAbs,
  cxAdd,
  cxDiv,
  cxExp,
  cxLgamma,
  cxMul,
  cxScale,
  cxSub,
  sinPiScalar,
  wofzCx,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { assertLoopOrder } from '../../shared/limits.js';
import { readScalar, requireInteger, requireNumber, toComplex } from '../special-args.js';
import { rgamma } from '../gamma-zeta/stable-scalars.js';
import {
  integrateLinearOde,
  type PolynomialOde,
  type ValueAndSlope,
} from './taylor-ode-stepper.js';

/** Largest `|v|` or `|a|`. */
const MAX_ORDER = 1000;

/** The equation `y'' = (sign·x²/4 + a) y`. */
function weberEquation(a: number, sign: 1 | -1): PolynomialOde {
  return { p: [1], q: [], r: [-a, 0, -sign / 4] };
}

function carry(a: number, sign: 1 | -1, x0: number, y0: ValueAndSlope, x1: number): ValueAndSlope {
  return integrateLinearOde(weberEquation(a, sign), x0, y0, x1, (x) => {
    const edge = Math.abs(x) + 1;
    return Math.min(1, 2 / Math.sqrt(Math.abs(a) + (edge * edge) / 4));
  });
}

/**
 * `Σ_s (sign)^s (p)_{2s} / (s! (2x²)^s)`, the series of `U` (`p = a + 1/2`, sign -1) and of `V`
 * (`p = 1/2 - a`, sign 1), with `Σ 2s · term_s`. Returns undefined when the terms do not become small.
 */
function weberSeries(p: number, sign: 1 | -1, x: number): { s: number; d: number } | undefined {
  let term = 1;
  let s = 1;
  let d = 0;
  const x2 = 2 * x * x;
  for (let k = 1; k < 400; k++) {
    const next = (term * sign * (p + 2 * k - 2) * (p + 2 * k - 1)) / (k * x2);
    if (next === 0) return { s, d };
    if (Math.abs(next) > 3) return undefined;
    if (Math.abs(next) >= Math.abs(term) && k > Math.abs(p) / 2 + 1) return undefined;
    term = next;
    s += term;
    d += 2 * k * term;
    if (Math.abs(term) <= 1e-17 * Math.abs(s)) return { s, d };
  }
  return undefined;
}

/** `V(a, x)` and its derivative at a point where the asymptotic series is exact. */
function vFar(a: number, x: number): ValueAndSlope | undefined {
  const series = weberSeries(0.5 - a, 1, x);
  if (series === undefined) return undefined;
  const lead = Math.sqrt(2 / Math.PI) * Math.exp((x * x) / 4 + (a - 0.5) * Math.log(x));
  const { s, d } = series;
  return [lead * s, lead * ((x / 2 + (a - 0.5) / x) * s - d / x)];
}

/** `U(a, x)` and its derivative for `x >= 0`. */
function uPositive(a: number, x: number): ValueAndSlope {
  if (x === 0) {
    const root = Math.sqrt(Math.PI);
    return [
      (root / 2 ** (a / 2 + 0.25)) * rgamma(0.75 + a / 2),
      (-root / 2 ** (a / 2 - 0.25)) * rgamma(0.25 + a / 2),
    ];
  }
  if (x === Infinity) return [0, 0];
  const turning = a < 0 ? 2 * Math.sqrt(-a) : 0;
  // Oscillating region: outwards from 0, where the values are exact.
  if (x < 0.8 * turning) return carry(a, 1, 0, uPositive(a, 0), x);
  let start = Math.max(x, 7);
  let series = weberSeries(a + 0.5, -1, start);
  while (series === undefined) {
    start *= 1.08;
    series = weberSeries(a + 0.5, -1, start);
  }
  // Carry y with the factor e^{-start²/4} start^{-a-1/2} in a logarithm: it underflows for a large |a|.
  let logScale = (-start * start) / 4 - (a + 0.5) * Math.log(start);
  let y: ValueAndSlope = [series.s, -(start / 2 + (a + 0.5) / start) * series.s - series.d / start];
  for (let from = start; from > x;) {
    const next = Math.max(x, from - 1);
    y = carry(a, 1, from, y, next);
    const size = Math.abs(y[0]) + Math.abs(y[1]);
    y = [y[0] / size, y[1] / size];
    logScale += Math.log(size);
    from = next;
  }
  const scale = Math.exp(logScale);
  return [scale * y[0], scale * y[1]];
}

/** `V(a, x)` and its derivative for `x >= 0`. */
function vPositive(a: number, x: number): ValueAndSlope {
  if (x === Infinity) return [Infinity, Infinity];
  const far = x > 6 ? vFar(a, x) : undefined;
  if (far !== undefined) return far;
  const g1 = rgamma(0.75 - a / 2);
  const g2 = rgamma(0.25 - a / 2);
  const zero: ValueAndSlope = [
    Math.PI * 2 ** (a / 2 + 0.25) * g1 * g1 * rgamma(0.25 + a / 2),
    Math.PI * 2 ** (a / 2 + 0.75) * g2 * g2 * rgamma(0.75 + a / 2),
  ];
  return x === 0 ? zero : carry(a, 1, 0, zero, x);
}

/** `D_v(x)` and its derivative for every real `x`. */
function weberD(v: number, x: number): ValueAndSlope {
  const a = -v - 0.5;
  if (x >= 0) return uPositive(a, x);
  // DLMF 12.2.15: U(a, -x) = -sin(πa) U(a, x) + π/Γ(1/2+a) V(a, x).
  const u = uPositive(a, -x);
  const c = cosPiScalar(v);
  const g = Math.PI * rgamma(-v);
  if (g === 0) return [c * u[0], -c * u[1]];
  const w = vPositive(a, -x);
  return [c * u[0] + g * w[0], -(c * u[1] + g * w[1])];
}

/** `V_v(x) = V(-v-1/2, x)` and its derivative for every real `x`. */
function weberV(v: number, x: number): ValueAndSlope {
  const a = -v - 0.5;
  if (x >= 0) return vPositive(a, x);
  // DLMF 12.2.16: V(a, -x) = cos(πa)/Γ(1/2-a) U(a, x) + sin(πa) V(a, x).
  const u = uPositive(a, -x);
  const s = -cosPiScalar(v);
  const c = -sinPiScalar(v) * rgamma(v + 1);
  const w: ValueAndSlope = s === 0 ? [0, 0] : vPositive(a, -x);
  return [c * u[0] + s * w[0], -(c * u[1] + s * w[1])];
}

function checkOrder(fn: string, v: number, x: number): boolean {
  requireNumber(fn, 'v', v);
  requireNumber(fn, 'x', x);
  if (Math.abs(v) > MAX_ORDER) {
    throw new RangeError(`${fn}: |v| must be at most ${MAX_ORDER}, got ${v}`);
  }
  return Number.isNaN(v) || Number.isNaN(x);
}

/** Orders `v0, v0±1, …, v` with `v0 = v - trunc(v)`, evaluated one by one. */
function orderSequence(
  fn: string,
  v: number,
  x: number,
  kernel: (v: number, x: number) => ValueAndSlope
): [number[], number[]] {
  if (checkOrder(fn, v, x)) return [[NaN], [NaN]];
  const n = Math.trunc(v);
  const v0 = v - n;
  const values: number[] = [];
  const slopes: number[] = [];
  for (let k = 0; k <= Math.abs(n); k++) {
    const [y, dy] = kernel(k === Math.abs(n) ? v : v0 + Math.sign(n) * k, x);
    values.push(y);
    slopes.push(dy);
  }
  return [values, slopes];
}

/**
 * Parabolic cylinder function `V_v(x) = V(-v-1/2, x)` and its derivative (`scipy.special.pbvv`).
 *
 * @param v - Real order, `|v| <= 1000`
 * @param x - Real argument
 * @returns `[V_v(x), V'_v(x)]`
 *
 * @example
 * pbvv(0, 0) // [0, 0.7978845608028653]
 */
export function pbvv(v: number, x: number): ValueAndSlope {
  return checkOrder('pbvv', v, x) ? [NaN, NaN] : weberV(v, x);
}

/**
 * Parabolic cylinder functions `V` and their derivatives for the orders `v0, v0±1, …, v` with
 * `v0 = v - trunc(v)` (`scipy.special.pbvv_seq`).
 *
 * @param v - Last order, `|v| <= 1000`
 * @param x - Real argument
 * @returns `[values, derivatives]`, each of length `|trunc(v)| + 1`
 *
 * @example
 * pbvvSeq(1, 0) // [[0, -0.7978845608028653], [0.7978845608028653, 0]]
 */
export function pbvvSeq(v: number, x: number): [number[], number[]] {
  return orderSequence('pbvvSeq', v, x, weberV);
}

/**
 * Parabolic cylinder functions `D` and their derivatives for the orders `v0, v0±1, …, v` with
 * `v0 = v - trunc(v)` (`scipy.special.pbdv_seq`).
 *
 * @param v - Last order, `|v| <= 1000`
 * @param x - Real argument
 * @returns `[values, derivatives]`, each of length `|trunc(v)| + 1`
 *
 * @example
 * pbdvSeq(1, 0) // [[1, 0], [0, 1]] to rounding
 */
export function pbdvSeq(v: number, x: number): [number[], number[]] {
  return orderSequence('pbdvSeq', v, x, weberD);
}

// =============================================================================
// W(a, x)
// =============================================================================

/**
 * `√(2/x) e^{iω} Σ_s b_s x^{-2s}` and its derivative, with `ω = x²/4 - a ln x + π/4 + ph Γ(1/2+ia) / 2`
 * (DLMF 12.14.17): `W(a, x) = √k Re` and `W(a, -x) = Im / √k`.
 */
function wWave(a: number, x: number): { y: Cx; dy: Cx } | undefined {
  let term: Cx = { re: 1, im: 0 };
  let s: Cx = term;
  let d: Cx = { re: -0.5, im: -a };
  const x2 = x * x;
  let done = false;
  for (let k = 1; k < 400; k++) {
    // b_k = -i (ρ+2k-2)(ρ+2k-1) / (2k) b_{k-1} with ρ = 1/2 + i a.
    const factor = cxMul({ re: 2 * k - 1.5, im: a }, { re: 2 * k - 0.5, im: a });
    const next = cxScale(cxMul(term, { re: factor.im, im: -factor.re }), 1 / (2 * k * x2));
    const size = cxAbs(next);
    if (size > 3 || (size >= cxAbs(term) && k > Math.abs(a) / 2 + 1)) return undefined;
    term = next;
    s = cxAdd(s, term);
    d = cxAdd(d, cxMul(term, { re: -0.5 - 2 * k, im: -a }));
    if (size <= 1e-17 * cxAbs(s)) {
      done = true;
      break;
    }
  }
  if (!done) return undefined;
  const omega = x2 / 4 - a * Math.log(x) + Math.PI / 4 + cxLgamma({ re: 0.5, im: a }).im / 2;
  const wave = cxScale({ re: Math.cos(omega), im: Math.sin(omega) }, Math.sqrt(2 / x));
  return {
    y: cxMul(wave, s),
    dy: cxMul(wave, cxAdd(cxScale({ re: -s.im, im: s.re }, x / 2), cxScale(d, 1 / x))),
  };
}

/**
 * Parabolic cylinder function `W(a, x)` and its derivative (`scipy.special.pbwa`), the solution of
 * `y'' = (a - x²/4) y` of DLMF §12.14.
 *
 * SciPy returns `NaN` for `|a| > 5` or `|x| > 5`. This function covers `|a| <= 1000`.
 *
 * @param a - Real parameter
 * @param x - Finite real argument
 * @returns `[W(a, x), W'(a, x)]`
 *
 * @example
 * pbwa(0, 0) // [1.0227656721131682, -0.4888705337234621]
 */
export function pbwa(a: number, x: number): ValueAndSlope {
  requireNumber('pbwa', 'a', a);
  requireNumber('pbwa', 'x', x);
  if (Number.isNaN(a) || !Number.isFinite(x)) return [NaN, NaN];
  if (Math.abs(a) > MAX_ORDER) {
    throw new RangeError(`pbwa: |a| must be at most ${MAX_ORDER}, got ${a}`);
  }
  // k = √(1 + e^{2πa}) - e^{πa}
  const e = Math.exp(Math.PI * a);
  const k = e === Infinity ? 0 : 1 / (Math.hypot(1, e) + e);
  const ax = Math.abs(x);
  const decaying = a > 0 && x > 0;
  let start = Math.max(ax, 7);
  let wave = decaying || ax > 7 ? wWave(a, start) : undefined;
  if (decaying) {
    // Inwards from the oscillating region, towards which W(a, x) decays.
    while (wave === undefined) {
      start *= 1.08;
      wave = wWave(a, start);
    }
  }
  if (wave !== undefined && (decaying || start === ax)) {
    const root = Math.sqrt(k);
    if (x < 0) return [wave.y.im / root, -wave.dy.im / root];
    const far: ValueAndSlope = [root * wave.y.re, root * wave.dy.re];
    return start === ax ? far : carry(a, -1, start, far, x);
  }
  const ratio = Math.exp(
    (cxLgamma({ re: 0.25, im: a / 2 }).re - cxLgamma({ re: 0.75, im: a / 2 }).re) / 2
  );
  const zero: ValueAndSlope = [2 ** -0.75 * ratio, -(2 ** -0.25) / ratio];
  return x === 0 ? zero : carry(a, -1, 0, zero, x);
}

// =============================================================================
// D_n(z) of integer order and complex argument
// =============================================================================

/** Smallest `Re z` for which the negative orders run backwards (the start index grows as `1/(Re z)²`). */
const BACKWARD_REAL_PART = 0.1;

/**
 * Parabolic cylinder functions `D_k(z)` of integer order and their derivatives, for `k = 0..n`, or for
 * `k = 0, -1, …, n` when `n` is negative (`scipy.special.pbdn_seq`).
 *
 * @param n - Last order, an integer with `|n| <= 1000`
 * @param z - Real or complex argument
 * @returns `[values, derivatives]`, each of length `|n| + 1`
 *
 * @example
 * pbdnSeq(1, 0) // [[1, 0], [0, 1]] as Complex values
 */
export function pbdnSeq(n: number, z: number | Complex): [Complex[], Complex[]] {
  requireInteger('pbdnSeq', 'n', n, -MAX_ORDER);
  assertLoopOrder('pbdnSeq', 'n', Math.abs(n), MAX_ORDER);
  const t = isComplex(z) ? { re: z.re, im: z.im } : readScalar('pbdnSeq', 'z', z);
  const count = Math.abs(n);
  const values: Cx[] = [cxExp(cxScale(cxMul(t, t), -0.25))];
  const slopes: Cx[] = [cxScale(cxMul(t, values[0]), -0.5)];
  if (n > 0) {
    // D_{k+1} = z D_k - k D_{k-1} and D'_k = k D_{k-1} - z/2 D_k.
    values.push(cxMul(t, values[0]));
    for (let k = 1; k < count; k++) {
      values.push(cxSub(cxMul(t, values[k]), cxScale(values[k - 1], k)));
    }
    for (let k = 1; k <= count; k++) {
      slopes.push(cxSub(cxScale(values[k - 1], k), cxScale(cxMul(t, values[k]), 0.5)));
    }
  } else if (n < 0) {
    // D_{-1} = √(π/2) e^{-z²/4} w(iz/√2) with the Faddeeva function w.
    const w = wofzCx({ re: -t.im * Math.SQRT1_2, im: t.re * Math.SQRT1_2 });
    values.push(cxScale(cxMul(values[0], w), Math.sqrt(Math.PI / 2)));
    if (t.re > BACKWARD_REAL_PART) {
      // D_{-k} is the minimal solution: r_k = D_{-k-1}/D_{-k} = 1/(z + (k+1) r_{k+1}), backwards.
      const start = Math.ceil((Math.sqrt(count) + 22 / t.re) ** 2) + 20;
      let ratio: Cx = { re: 0, im: 0 };
      const ratios: Cx[] = [];
      for (let k = start; k >= 1; k--) {
        ratio = cxDiv({ re: 1, im: 0 }, cxAdd(t, cxScale(ratio, k + 1)));
        if (k <= count) ratios[k] = ratio;
      }
      for (let k = 1; k <= count; k++) values.push(cxMul(values[k], ratios[k]));
      for (let k = 1; k <= count; k++) {
        slopes.push(cxSub(cxScale(cxMul(t, values[k]), -0.5), cxScale(values[k + 1], k)));
      }
      values.length = count + 1;
    } else {
      for (let k = 1; k < count; k++) {
        values.push(cxScale(cxSub(values[k - 1], cxMul(t, values[k])), 1 / k));
      }
      for (let k = 1; k <= count; k++) {
        slopes.push(cxSub(cxScale(cxMul(t, values[k]), 0.5), values[k - 1]));
      }
    }
  }
  return [values.map(toComplex), slopes.map(toComplex)];
}
