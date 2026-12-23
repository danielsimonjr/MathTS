/**
 * Logarithm of the Barnes G-function, the Riemann–Siegel theta function and the Riemann xi function
 * (Wolfram `LogBarnesG`, `RiemannSiegelTheta`, `RiemannXi`, #1631), for real and complex arguments.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxExp,
  cxHurwitzZeta,
  cxLgamma,
  cxLog,
  cxMul,
  cxScale,
  cxSub,
  cxZeta,
  lgammaScalar,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { assertLoopOrder } from '../../shared/limits.js';
import { readScalar } from '../special-args.js';

const ONE: Cx = { re: 1, im: 0 };
const LN_2PI = Math.log(2 * Math.PI);
const EULER_GAMMA = 0.5772156649015329;

/** `ζ'(-1) = 1/12 - ln A` with the Glaisher–Kinkelin constant `A`. */
const ZETA_PRIME_MINUS_ONE = -0.1654211437004509;

/** `B_{2k+2} / (4k(k+1))` for `k = 1..8`. */
const BARNES_TAIL = [
  -1 / 240,
  1 / 1008,
  -1 / 1440,
  1 / 1056,
  -691 / 327600,
  1 / 144,
  -3617 / 114240,
  43867 / 229824,
];

/** `ln G(w)` for a large `w` with `Re w >= 1/2`. */
function logBarnesLarge(w: Cx): Cx {
  const z = cxSub(w, ONE);
  const ln = cxLog(z);
  const z2 = cxMul(z, z);
  // z²/2 (ln z - 3/2) + z/2 ln 2π - (ln z)/12 + ζ'(-1) + Σ_k B_{2k+2} / (4k(k+1) z^{2k})
  let sum = cxMul(cxScale(z2, 0.5), cxSub(ln, { re: 1.5, im: 0 }));
  sum = cxAdd(sum, cxAdd(cxScale(z, LN_2PI / 2), cxScale(ln, -1 / 12)));
  const inverse = cxScale({ re: z2.re, im: -z2.im }, 1 / (z2.re * z2.re + z2.im * z2.im));
  let power = ONE;
  let tail: Cx = { re: ZETA_PRIME_MINUS_ONE, im: 0 };
  for (const c of BARNES_TAIL) {
    power = cxMul(power, inverse);
    tail = cxAdd(tail, cxScale(power, c));
  }
  return cxAdd(sum, tail);
}

let zetaTable: number[] | undefined;

/** `ln G(1 + z)` for `|z| <= 1.1`, with the exact zeros at `z = 0`. */
function logBarnesNearOne(z: Cx): Cx {
  // ζ(k) - 1, k = 2..70: the terms decrease as (|z|/2)^k.
  zetaTable ??= Array.from({ length: 69 }, (_, i) => {
    const k = i + 2;
    return k < 53 ? cxHurwitzZeta({ re: k, im: 0 }, { re: 2, im: 0 }).re : 2 ** -k;
  });
  const z2 = cxMul(z, z);
  // The part Σ (-1)^k z^{k+1}/(k+1) of the series has the closed form ln(1+z) - z + z²/2.
  let sum = cxScale(z, (LN_2PI - 1) / 2);
  sum = cxAdd(sum, cxScale(z2, -(1 + EULER_GAMMA) / 2));
  const log1p: Cx = {
    re: 0.5 * Math.log1p(2 * z.re + z.re * z.re + z.im * z.im),
    im: Math.atan2(z.im, 1 + z.re),
  };
  sum = cxAdd(sum, cxAdd(cxSub(log1p, z), cxScale(z2, 0.5)));
  let power = cxMul(z2, z);
  zetaTable.forEach((c, i) => {
    sum = cxAdd(sum, cxScale(power, (i % 2 === 0 ? c : -c) / (i + 3)));
    power = cxMul(power, z);
  });
  return sum;
}

/** Largest number of recurrence steps for a negative real part. */
const MAX_BARNES_SHIFT = 1_000_000;

function logBarnesKernel(w: Cx): Cx {
  // Up to Re w >= 1/2 by ln G(w) = ln G(w+1) - ln Γ(w).
  const up = Math.max(0, Math.ceil(0.5 - w.re));
  assertLoopOrder('logBarnesG', 'the shift of a negative argument', up, MAX_BARNES_SHIFT);
  let shift: Cx = { re: 0, im: 0 };
  let v = w;
  for (let j = 0; j < up; j++) {
    shift = cxSub(shift, cxLgamma(v));
    v = { re: v.re + 1, im: v.im };
  }
  if (cxAbs(v) >= 15) return cxAdd(shift, logBarnesLarge(v));
  if (Math.abs(v.im) <= 0.9) {
    // Down to [1/2, 3/2): every step adds ln Γ, which has the zeros of ln G at 2 and 3.
    while (v.re >= 1.5) {
      v = { re: v.re - 1, im: v.im };
      shift = cxAdd(shift, v.im === 0 ? { re: lgammaScalar(v.re), im: 0 } : cxLgamma(v));
    }
    return cxAdd(shift, logBarnesNearOne(cxSub(v, ONE)));
  }
  while (cxAbs(v) < 15) {
    shift = cxSub(shift, cxLgamma(v));
    v = { re: v.re + 1, im: v.im };
  }
  return cxAdd(shift, logBarnesLarge(v));
}

/**
 * Logarithm of the Barnes G-function (Wolfram `LogBarnesG`), analytic in the plane cut along the
 * negative real axis, with `G(z+1) = Γ(z) G(z)` and `G(1) = 1`.
 *
 * @param z - Real or complex argument
 * @returns A number for a positive `z` (and `-Infinity` for `0, -1, -2, …`, where `G` is 0); a `Complex` for
 *   a complex `z` and for the other negative numbers, as the limit from the upper half plane
 *
 * @example
 * logBarnesG(5) // 2.4849066497880004 (= ln 12)
 */
export function logBarnesG(z: number | Complex): number | Complex {
  const w = readScalar('logBarnesG', 'z', z);
  if (Number.isNaN(w.re) || Number.isNaN(w.im)) return NaN;
  if (w.im === 0 && w.re <= 0 && Number.isInteger(w.re)) return -Infinity;
  if (w.re === Infinity && w.im === 0) return Infinity;
  if (!Number.isFinite(w.re) || !Number.isFinite(w.im)) {
    throw new RangeError('logBarnesG: z must be finite or +Infinity');
  }
  const v = logBarnesKernel(w);
  return w.im === 0 && w.re > 0 && !isComplex(z) ? v.re : new Complex(v.re, v.im);
}

// =============================================================================
// Riemann–Siegel theta
// =============================================================================

/** Coefficients of `t^{-1}, t^{-3}, …` in the expansion of `θ(t)`. */
const THETA_TAIL = [
  1 / 48,
  7 / 5760,
  31 / 80640,
  127 / 430080,
  511 / 1216512,
  1414477 / 1476034560,
];

let thetaSeries: number[] | undefined;

/** `θ(t)` near 0, by its odd Taylor series (radius of convergence 1/2). */
function thetaNearZero(t: Cx): Cx {
  // t/2 (ψ(1/4) - ln π) + Σ_{n=3,5,…} ± (t/2)^n ζ(n, 1/4) / n
  thetaSeries ??= Array.from({ length: 12 }, (_, i) => {
    const n = 2 * i + 3;
    const value = cxHurwitzZeta({ re: n, im: 0 }, { re: 0.25, im: 0 }).re / (n * 2 ** n);
    return i % 2 === 0 ? value : -value;
  });
  const psi = -4.2274535333762655; // ψ(1/4) = -γ - π/2 - 3 ln 2
  let sum = cxScale(t, (psi - Math.log(Math.PI)) / 2);
  const t2 = cxMul(t, t);
  let power = t;
  for (const c of thetaSeries) {
    power = cxMul(power, t2);
    sum = cxAdd(sum, cxScale(power, c));
  }
  return sum;
}

function thetaKernel(t: Cx): Cx {
  if (cxAbs(t) < 0.1) return thetaNearZero(t);
  if (t.im === 0) {
    const x = Math.abs(t.re);
    let value: number;
    if (x >= 30) {
      value = (x / 2) * (Math.log(x / (2 * Math.PI)) - 1) - Math.PI / 8;
      let power = 1 / x;
      for (const c of THETA_TAIL) {
        value += c * power;
        power /= x * x;
      }
    } else {
      value = cxLgamma({ re: 0.25, im: x / 2 }).im - (x / 2) * Math.log(Math.PI);
    }
    return { re: t.re < 0 ? -value : value, im: 0 };
  }
  // θ(t) = (ln Γ(1/4 + it/2) - ln Γ(1/4 - it/2)) / (2i) - (t/2) ln π
  const plus = cxLgamma({ re: 0.25 - t.im / 2, im: t.re / 2 });
  const minus = cxLgamma({ re: 0.25 + t.im / 2, im: -t.re / 2 });
  const d = cxSub(plus, minus);
  return cxSub({ re: d.im / 2, im: -d.re / 2 }, cxScale(t, Math.log(Math.PI) / 2));
}

/**
 * Riemann–Siegel theta function `θ(t) = Im ln Γ(1/4 + it/2) - (t/2) ln π` (Wolfram `RiemannSiegelTheta`).
 * It is the phase that makes `Z(t) = e^{iθ(t)} ζ(1/2 + it)` real for a real `t`.
 *
 * @param t - Real or complex argument. The continuation has branch points at `t = ±i(1/2 + 2k)`.
 *
 * @example
 * riemannSiegelTheta(1) // -1.7675479528122378
 */
export function riemannSiegelTheta(t: number): number;
export function riemannSiegelTheta(t: Complex): Complex;
export function riemannSiegelTheta(t: number | Complex): number | Complex {
  const w = readScalar('riemannSiegelTheta', 't', t);
  if (!isComplex(t) && !Number.isFinite(t)) return t;
  const v = thetaKernel(w);
  return isComplex(t) ? new Complex(v.re, v.im) : v.re;
}

// =============================================================================
// Riemann xi
// =============================================================================

/**
 * Riemann xi function `ξ(s) = s(s-1)/2 · π^{-s/2} Γ(s/2) ζ(s)` (Wolfram `RiemannXi`), an entire function
 * with `ξ(s) = ξ(1-s)`.
 *
 * @param s - Real or complex argument
 *
 * @example
 * riemannXi(2) // 0.5235987755982989 (= π/6)
 */
export function riemannXi(s: number): number;
export function riemannXi(s: Complex): Complex;
export function riemannXi(s: number | Complex): number | Complex {
  const w = readScalar('riemannXi', 's', s);
  if (Number.isNaN(w.re) || Number.isNaN(w.im)) return NaN;
  if (!Number.isFinite(w.re) || !Number.isFinite(w.im)) {
    if (w.im === 0) return Infinity;
    throw new RangeError('riemannXi: s must be finite');
  }
  // (u-1) ζ(u) π^{-u/2} Γ(u/2 + 1) in the half plane Re u >= 1/2, where no factor is singular but at u = 1.
  const u = w.re >= 0.5 ? w : { re: 1 - w.re, im: -w.im };
  const less = w.re >= 0.5 ? cxSub(w, ONE) : { re: -w.re, im: -w.im };
  let v: Cx;
  if (less.re === 0 && less.im === 0) v = { re: 0.5, im: 0 };
  else {
    const lnGamma = cxLgamma({ re: u.re / 2 + 1, im: u.im / 2 });
    const scale = cxExp(cxSub(lnGamma, cxScale(u, Math.log(Math.PI) / 2)));
    v = cxMul(cxMul(less, cxZeta(u)), scale);
  }
  if (!isComplex(s)) return v.re;
  // ξ is real on the critical line.
  return new Complex(v.re, w.re === 0.5 || w.im === 0 ? 0 : v.im);
}
