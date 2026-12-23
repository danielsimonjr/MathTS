/**
 * Scorer functions `Gi`, `Hi` with their derivatives (Wolfram `ScorerGi`, `ScorerHi`,
 * `ScorerGiPrime`, `ScorerHiPrime`; DLMF §9.12) and the Weber function `E_v(z)` (Wolfram `WeberE`;
 * DLMF §11.10), #1632.
 *
 * `Hi(w) = (1/pi) integral_0^inf exp(w t - t^3 / 3) dt` is evaluated by double-exponential
 * quadrature only where `Re(w) <= -|w| / 2`. There the integrand decays without cancellation. The
 * rest of the plane follows from the connection formulas with the Airy functions (DLMF 9.12.11,
 * 9.12.13, 9.12.14), each used in the sector where its two terms do not cancel.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  airyCx,
  cxAdd,
  cxExp,
  cxIsNaN,
  cxMul,
  cxScale,
  cxSub,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { assertLoopOrder } from '../../shared/limits.js';
import { rootsLegendre } from '../../numeric/quadrature/gauss-nodes.js';
import { boxComplex, complexArgument, realArgument } from '../broadcast-kernel.js';

/** `r exp(i pi * turns)`. */
function polar(turns: number): Cx {
  return { re: Math.cos(Math.PI * turns), im: Math.sin(Math.PI * turns) };
}

/** `[Hi(w), Hi'(w)]` for `|arg(-w)| <= pi/3`. The path is turned by `-d/4`, `d = arg(-w)`, so that
 * both `exp(w t)` and `exp(-t^3 / 3)` decay within 45 degrees of the steepest descent. */
function hiQuadrature(w: Cx): [Cx, Cx] {
  const size = Math.hypot(w.re, w.im);
  const d = size === 0 ? 0 : Math.atan2(-w.im, -w.re);
  const direction: Cx = { re: Math.cos(d / 4), im: -Math.sin(d / 4) };
  const slope = cxMul(w, direction);
  const cube = cxMul(cxMul(direction, direction), direction);
  const length = 1 / Math.max(1, size);
  const h = 1 / 64;
  let sum: Cx = { re: 0, im: 0 };
  let moment: Cx = { re: 0, im: 0 };
  for (let k = -260; k <= 160; k++) {
    const u = k * h;
    const t = length * Math.exp(1.5 * Math.sinh(u));
    const t3 = (t * t * t) / 3;
    const re = slope.re * t - cube.re * t3;
    if (re < -745) break;
    const weight = 1.5 * Math.cosh(u) * t;
    const e = cxScale(cxExp({ re, im: slope.im * t - cube.im * t3 }), weight);
    sum = cxAdd(sum, e);
    moment = cxAdd(moment, cxScale(e, t));
  }
  const scale = h / Math.PI;
  return [
    cxScale(cxMul(sum, direction), scale),
    cxScale(cxMul(moment, cxMul(direction, direction)), scale),
  ];
}

const THIRD = 2 / 3;

/** `[Gi, Gi', Hi, Hi']` for `Im z >= 0`. */
function scorerUpper(z: Cx): [Cx, Cx, Cx, Cx] {
  const [ai, aip, bi, bip] = airyCx(z);
  const angle = Math.atan2(z.im, z.re);
  if (angle > (2 * Math.PI) / 3) {
    const [hi, hip] = hiQuadrature(z);
    return [cxSub(bi, hi), cxSub(bip, hip), hi, hip];
  }
  // 9.12.13: Gi(z) = exp(-i pi/3) Hi(z exp(2 pi i/3)) + i Ai(z).
  const turn = polar(THIRD);
  const [h, hp] = hiQuadrature(cxMul(z, turn));
  const gi = cxAdd(cxMul(polar(-1 / 3), h), { re: -ai.im, im: ai.re });
  const gip = cxAdd(cxMul(polar(1 / 3), hp), { re: -aip.im, im: aip.re });
  // 9.12.14: Hi(z) = exp(2 pi i/3) Hi(z exp(2 pi i/3)) + 2 exp(-i pi/6) Ai(z exp(-2 pi i/3)).
  const back = polar(-THIRD);
  const [far, farPrime] = airyCx(cxMul(z, back));
  const hi = cxAdd(cxMul(turn, h), cxScale(cxMul(polar(-1 / 6), far), 2));
  const hip = cxAdd(
    cxMul(cxMul(turn, turn), hp),
    cxScale(cxMul(cxMul(polar(-1 / 6), back), farPrime), 2)
  );
  return [gi, gip, hi, hip];
}

/** Index of a function in the result of {@link scorerUpper}. */
type ScorerIndex = 0 | 1 | 2 | 3;

function scorer(name: string, index: ScorerIndex, z: number | Complex): number | Complex {
  const point = complexArgument(name, 'z', z);
  const boxed = isComplex(z);
  if (cxIsNaN(point)) return boxed ? new Complex(NaN, NaN) : NaN;
  if (!Number.isFinite(point.re) || !Number.isFinite(point.im)) {
    if (point.im !== 0) return new Complex(NaN, NaN);
    const limit = point.re > 0 && index >= 2 ? Infinity : 0;
    // Gi'(x) = Bi'(x) - Hi'(x) oscillates with a growing amplitude as x -> -inf.
    const value = point.re < 0 && index === 1 ? NaN : limit;
    return boxed ? new Complex(value, 0) : value;
  }
  const upper = scorerUpper({ re: point.re, im: Math.abs(point.im) })[index];
  if (!boxed) return upper.re;
  if (point.im === 0) return new Complex(upper.re, 0);
  return boxComplex(point.im < 0 ? { re: upper.re, im: -upper.im } : upper);
}

/**
 * Scorer function `Gi(z)` (Wolfram `ScorerGi`, DLMF §9.12): the solution of `w'' - z w = -1/pi`
 * that decays like `1 / (pi z)` for large positive `z`. `Gi(z) + Hi(z) = Bi(z)`.
 *
 * @param z - Real or complex argument
 * @returns A number for a real argument, a `Complex` for a `Complex` one
 * @throws TypeError if `z` is not a number or `Complex`
 *
 * @example
 * ScorerGi(0) // 0.2049755424820002
 */
export function ScorerGi(z: number): number;
export function ScorerGi(z: Complex): Complex;
export function ScorerGi(z: number | Complex): number | Complex {
  return scorer('ScorerGi', 0, z);
}

/**
 * Derivative `Gi'(z)` of the Scorer function (Wolfram `ScorerGiPrime`).
 *
 * @param z - Real or complex argument
 * @returns A number for a real argument, a `Complex` for a `Complex` one
 * @throws TypeError if `z` is not a number or `Complex`
 *
 * @example
 * ScorerGiPrime(0) // 0.1494294524512755
 */
export function ScorerGiPrime(z: number): number;
export function ScorerGiPrime(z: Complex): Complex;
export function ScorerGiPrime(z: number | Complex): number | Complex {
  return scorer('ScorerGiPrime', 1, z);
}

/**
 * Scorer function `Hi(z) = (1/pi) integral_0^inf exp(z t - t^3 / 3) dt` (Wolfram `ScorerHi`,
 * DLMF §9.12): the solution of `w'' - z w = 1/pi` that decays like `-1 / (pi z)` for large
 * negative `z`.
 *
 * @param z - Real or complex argument
 * @returns A number for a real argument, a `Complex` for a `Complex` one
 * @throws TypeError if `z` is not a number or `Complex`
 *
 * @example
 * ScorerHi(0) // 0.4099510849640005
 */
export function ScorerHi(z: number): number;
export function ScorerHi(z: Complex): Complex;
export function ScorerHi(z: number | Complex): number | Complex {
  return scorer('ScorerHi', 2, z);
}

/**
 * Derivative `Hi'(z)` of the Scorer function (Wolfram `ScorerHiPrime`).
 *
 * @param z - Real or complex argument
 * @returns A number for a real argument, a `Complex` for a `Complex` one
 * @throws TypeError if `z` is not a number or `Complex`
 *
 * @example
 * ScorerHiPrime(0) // 0.298858904902551
 */
export function ScorerHiPrime(z: number): number;
export function ScorerHiPrime(z: Complex): Complex;
export function ScorerHiPrime(z: number | Complex): number | Complex {
  return scorer('ScorerHiPrime', 3, z);
}

/** Largest `|v| + |z|` of `WeberE`: the quadrature takes about 4 points per unit. */
const MAX_WEBER_SIZE = 10_000_000;

const PANEL_NODES = 32;
let panelRule: { nodes: number[]; weights: number[] } | undefined;

/**
 * Weber function `E_v(z) = (1/pi) integral_0^pi sin(v t - z sin t) dt` (Wolfram `WeberE[v, z]`,
 * DLMF §11.10), by composite Gauss–Legendre quadrature with a fixed number of nodes per
 * oscillation.
 *
 * The error is about `1e-16 * max(1, |v|)` in absolute terms (relative to `exp(|Im z|)` for a
 * complex `z`), so the relative error grows near a zero of the function. The three-argument
 * associated Weber function is not supported.
 *
 * @param v - Real order
 * @param z - Real or complex argument
 * @returns A number for a real argument, a `Complex` for a `Complex` one
 * @throws TypeError if `v` is not a number or `z` is not a number or `Complex`
 * @throws RangeError if `|v| + |z|` is above 10,000,000
 *
 * @example
 * WeberE(0, 1) // -0.5686566270482879 (= -H_0(1), the Struve function)
 */
export function WeberE(v: number, z: number): number;
export function WeberE(v: number, z: Complex): Complex;
export function WeberE(v: number, z: number | Complex): number | Complex {
  const order = realArgument('WeberE', 'v', v);
  const point = complexArgument('WeberE', 'z', z);
  const boxed = isComplex(z);
  if (!Number.isFinite(order) || !Number.isFinite(point.re) || !Number.isFinite(point.im)) {
    const settled = !boxed && Number.isFinite(order) && !Number.isNaN(point.re);
    // E_v(x) -> 0 like x^(-1/2) for real x -> +-infinity.
    return boxed ? new Complex(NaN, NaN) : settled ? 0 : NaN;
  }
  const size = Math.abs(order) + Math.hypot(point.re, point.im);
  assertLoopOrder('WeberE', '|v| + |z|', size, MAX_WEBER_SIZE);
  panelRule ??= rootsLegendre(PANEL_NODES);
  const { nodes, weights } = panelRule;
  const panels = 2 + Math.ceil(size / 5);
  const half = Math.PI / (2 * panels);
  let re = 0;
  let im = 0;
  for (let p = 0; p < panels; p++) {
    let partRe = 0;
    let partIm = 0;
    const center = (2 * p + 1) * half;
    for (let i = 0; i < PANEL_NODES; i++) {
      const t = center + half * nodes[i];
      const s = Math.sin(t);
      const phase = order * t - point.re * s;
      if (point.im === 0) {
        partRe += weights[i] * Math.sin(phase);
      } else {
        // sin(phase - i y s)
        const y = point.im * s;
        partRe += weights[i] * Math.sin(phase) * Math.cosh(y);
        partIm -= weights[i] * Math.cos(phase) * Math.sinh(y);
      }
    }
    re += partRe;
    im += partIm;
  }
  const scale = half / Math.PI;
  return boxed ? new Complex(re * scale, im * scale) : re * scale;
}
