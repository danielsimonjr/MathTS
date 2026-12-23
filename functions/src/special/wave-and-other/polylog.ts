/**
 * Polylogarithm `Li_s(z)` for real or complex order and argument (DLMF 25.12), with the branch cut
 * `(1, inf)`, on which the value is the limit from below (as `mpmath.polylog` and Mathematica).
 *
 * With `mu = ln z` one of these applies:
 *
 * - the power series, for a small `|z|`;
 * - `Re(s) < 0`: `Li_s(z) = Gamma(1 - s) sum_k (2 pi i k - mu)^(s - 1)` over all integers `k`;
 * - `Re(s) >= 0`, `|mu| <= 5`: the expansion in powers of `mu` (D. Wood, "The Computation of
 *   Polylogarithms", 1992, eq. 9.3 and 9.5);
 * - a larger `|mu|`: the Bose-Einstein integral on a ray between the poles, or for `Re(s) < 2`
 *   Jonquiere's inversion formula.
 *
 * Each of them cancels digits outside its region: the inversion loses all of them from `s = 15`.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  type Cx,
  cxAbs,
  cxAdd,
  cxDiv,
  cxExp,
  cxHurwitzZeta,
  cxInv,
  cxIsFinite,
  cxIsNaN,
  cxLgamma,
  cxLogCutAbove,
  cxMul,
  cxNeg,
  cxPow,
  cxScale,
  cxSub,
  cxZeta,
} from '@danielsimonjr/mathts-core/special';

type ScalarOrComplex = number | Complex;

const TWO_PI = 2 * Math.PI;
const RELTOL = 1e-17;
const MAX_TERMS = 10_000;
const NOT_A_NUMBER: Cx = { re: NaN, im: NaN };

function toCxArg(v: unknown): Cx {
  if (typeof v === 'number') return { re: v, im: 0 };
  if (isComplex(v)) return { re: v.re, im: v.im };
  throw new TypeError('polylog: expected numeric scalars');
}

/** Whether `s` is a real integer; its value is then `s.re`. */
function isIntegerCx(s: Cx): boolean {
  return s.im === 0 && Number.isInteger(s.re);
}

/** The power series `sum z^k / k^s`. */
function bySeries(s: Cx, z: Cx): Cx {
  let sum = z;
  let power = z;
  const real = s.im === 0;
  for (let k = 2; k <= MAX_TERMS; k++) {
    power = cxMul(power, z);
    const term = real
      ? cxScale(power, Math.pow(k, -s.re))
      : cxMul(power, cxPow({ re: k, im: 0 }, cxNeg(s)));
    sum = cxAdd(sum, term);
    if (cxAbs(term) <= RELTOL * cxAbs(sum)) break;
  }
  return sum;
}

/** `Gamma(1 - s) sum_k (2 pi i k - mu)^(s - 1)` for `Re(s) < 0`. */
function byLatticeSum(s: Cx, mu: Cx): Cx {
  const exponent: Cx = { re: s.re - 1, im: s.im };
  const oneMinusS = cxNeg(exponent);
  const center = cxExp(cxAdd(cxLgamma(oneMinusS), cxMul(exponent, cxLogCutAbove(cxNeg(mu)))));
  // (+-2 pi i)^(s - 1) times the Hurwitz zeta function sums the terms with k > 0 and k < 0.
  const shift = cxDiv(mu, { re: 0, im: TWO_PI });
  let sum = center;
  for (const side of [1, -1]) {
    const log: Cx = { re: Math.log(TWO_PI), im: (side * Math.PI) / 2 };
    const front = cxExp(cxAdd(cxLgamma(oneMinusS), cxMul(exponent, log)));
    const start: Cx = { re: 1 - side * shift.re, im: -side * shift.im };
    sum = cxAdd(sum, cxMul(front, cxHurwitzZeta(oneMinusS, start)));
  }
  return sum;
}

/** Wood's expansion in powers of `mu` for `|mu| < 2 pi`, not for `s` close to a positive integer. */
function byPowersOfLog(s: Cx, mu: Cx): Cx {
  const order = isIntegerCx(s) && s.re >= 1 ? s.re : 0;
  const lnNegMu = cxLogCutAbove(cxNeg(mu));
  let sum: Cx = { re: 0, im: 0 };
  if (order === 0) {
    const exponent: Cx = { re: s.re - 1, im: s.im };
    sum = cxExp(cxAdd(cxLgamma(cxNeg(exponent)), cxMul(exponent, lnNegMu)));
  }
  // power = mu^k / k!
  let power: Cx = { re: 1, im: 0 };
  let small = 0;
  for (let k = 0; k <= 400 && small < 3; k++) {
    if (k > 0) power = cxScale(cxMul(power, mu), 1 / k);
    let factor: Cx;
    if (order > 0 && k === order - 1) {
      let harmonic = 0;
      for (let j = 1; j < order; j++) harmonic += 1 / j;
      factor = cxSub({ re: harmonic, im: 0 }, lnNegMu);
    } else {
      factor = cxZeta({ re: s.re - k, im: s.im });
    }
    const term = cxMul(factor, power);
    sum = cxAdd(sum, term);
    // zeta vanishes at the negative even integers, so one small term is not the end.
    small = cxAbs(term) <= RELTOL * cxAbs(sum) && k > order ? small + 1 : 0;
  }
  return sum;
}

/**
 * `z / Gamma(s) * integral of t^(s - 1) / (e^t - z)` for `Re(s) >= 2`. The poles are
 * `mu + 2 pi i k`; the ray passes in the middle between the two that enclose the real axis.
 */
function byBoseIntegral(s: Cx, mu: Cx): Cx {
  const height = mu.im > 0 ? mu.im - Math.PI : mu.im + Math.PI;
  const angle = Math.atan2(height, mu.re);
  // Distance of the ray from the poles in the variable x = ln t.
  const width = Math.min(
    Math.abs(Math.atan2(height + Math.PI, mu.re) - angle),
    Math.abs(Math.atan2(height - Math.PI, mu.re) - angle),
    Math.PI / 2 - Math.abs(angle)
  );
  const step = 0.16 * width;
  const last = Math.log((mu.re + 45 + 3 * s.re) / Math.cos(angle));
  const first = -40 / s.re;
  const logGamma = cxLgamma(s);
  let sum: Cx = { re: 0, im: 0 };
  for (let j = 0; j <= (last - first) / step; j++) {
    const log: Cx = { re: last - j * step, im: angle };
    const t = cxExp(log);
    // 1 / (e^(t - mu) - 1) without an overflow
    const decay = cxExp(cxSub(mu, t));
    const weight = cxDiv(decay, { re: 1 - decay.re, im: -decay.im });
    sum = cxAdd(sum, cxMul(cxExp(cxSub(cxMul(s, log), logGamma)), weight));
  }
  return cxScale(sum, step);
}

/**
 * Jonquiere's inversion `Li_s(z) = (2 pi i)^s / Gamma(s) zeta(1 - s, u) - e^(i pi s) Li_s(1 / z)`
 * with `u = 1/2 + ln(-z) / (2 pi i)`, for `Im(z) <= 0`.
 */
function byInversion(s: Cx, z: Cx, mu: Cx): Cx {
  const lnNegZ: Cx = { re: mu.re, im: mu.im + Math.PI };
  const u = cxAdd({ re: 0.5, im: 0 }, cxDiv(lnNegZ, { re: 0, im: TWO_PI }));
  const front = cxExp(cxSub(cxMul(s, { re: Math.log(TWO_PI), im: Math.PI / 2 }), cxLgamma(s)));
  const phase = cxExp({ re: -Math.PI * s.im, im: Math.PI * s.re });
  return cxSub(
    cxMul(front, cxHurwitzZeta({ re: 1 - s.re, im: -s.im }, u)),
    cxMul(phase, polylogCx(s, cxInv(z)))
  );
}

/**
 * `Li_s(z)` for `s` close to an integer `>= 0`, where two terms of the formulas have a pole in
 * `s` that cancels: the mean value over a circle in `s` (Cauchy's formula).
 */
function nearIntegerOrder(s: Cx, z: Cx, mu: Cx): Cx {
  const center = Math.round(s.re);
  const offset: Cx = { re: s.re - center, im: s.im };
  const points = 36;
  let sum: Cx = { re: 0, im: 0 };
  for (let j = 0; j < points; j++) {
    const turn = (TWO_PI * (j + 0.5)) / points;
    const w: Cx = { re: 0.35 * Math.cos(turn), im: 0.35 * Math.sin(turn) };
    const value = away({ re: center + w.re, im: w.im }, z, mu);
    sum = cxAdd(sum, cxMul(value, cxDiv(w, cxSub(w, offset))));
  }
  return cxScale(sum, 1 / points);
}

/** `Li_s(z)` outside the region of the power series, not for `s` close to an integer `>= 0`. */
function away(s: Cx, z: Cx, mu: Cx): Cx {
  const near = cxAbs(mu) <= 5;
  if (s.re < 0 && (near || mu.re < 0)) return byLatticeSum(s, mu);
  if (near) return byPowersOfLog(s, mu);
  return s.re >= 2 ? byBoseIntegral(s, mu) : byInversion(s, z, mu);
}

/** Core complex polylogarithm `Li_s(z)` for finite `s` and `z`. */
function polylogCx(s: Cx, z: Cx): Cx {
  if (cxIsNaN(s) || cxIsNaN(z) || !cxIsFinite(s) || !cxIsFinite(z)) return NOT_A_NUMBER;
  if (z.re === 0 && z.im === 0) return { re: 0, im: 0 };
  if (z.im > 0) {
    // Schwarz reflection; the formulas below hold for Im(z) <= 0.
    const mirrored = polylogCx({ re: s.re, im: -s.im }, { re: z.re, im: -z.im });
    return { re: mirrored.re, im: -mirrored.im };
  }
  if (z.re === 1 && z.im === 0) {
    return s.re <= 1 && s.im === 0 ? { re: Infinity, im: 0 } : cxZeta(s);
  }

  const size = cxAbs(z);
  if (isIntegerCx(s)) {
    if (s.re === 1) return logOneMinus(z);
    if (s.re === 0) return cxDiv(z, { re: 1 - z.re, im: -z.im });
    if (s.re < 0 && size > 1) {
      const inner = polylogCx(s, cxInv(z));
      return s.re % 2 === 0 ? cxNeg(inner) : inner;
    }
  }
  // The terms of the series have one sign for z > 0; else they must decrease from the first one.
  const steady = (z.re > 0 && z.im === 0) || s.re > -1 || size * Math.pow(2, -s.re) < 0.1;
  if (size <= 0.65 && steady) return bySeries(s, z);

  const log = cxLogCutAbove(z);
  // On the cut the value belongs to Im(z) < 0; ln z is real there and -mu has the argument +pi.
  const mu: Cx = z.im === 0 && z.re < 0 ? { re: log.re, im: -Math.PI } : log;
  const distance = Math.hypot(s.re - Math.round(s.re), s.im);
  if (s.re > -0.5 && distance < 0.12 && distance > 0) return nearIntegerOrder(s, z, mu);
  return away(s, z, mu);
}

/** `Li_1(z) = -ln(1 - z)`, on the cut the limit from below. */
function logOneMinus(z: Cx): Cx {
  if (cxAbs(z) < 0.5) {
    // ln|1 - z| = log1p(|z|^2 - 2 Re z) / 2
    const re = -Math.log1p(z.re * z.re + z.im * z.im - 2 * z.re) / 2;
    return { re, im: -Math.atan2(-z.im, 1 - z.re) };
  }
  return cxNeg(cxLogCutAbove({ re: 1 - z.re, im: -z.im }));
}

/**
 * Polylogarithm `Li_s(z)` with full complex analytic continuation across `C`
 * (branch cut along `(1, +inf)` matching `mpmath.polylog` and Mathematica `PolyLog[s, z]`).
 *
 * Returns a real `number` when both `s` and `z` are real numbers and the value is real
 * (`z <= 1`, or `s` is a non-positive integer); returns a `Complex` for `Complex` inputs
 * or real `z > 1`.
 *
 * @param s - Order (real number or `Complex`)
 * @param z - Argument (real number or `Complex`)
 * @returns `Li_s(z)`
 *
 * @example
 * polylog(2, 0.5) // 0.5822405264650125
 */
export function polylog(s: number, z: number): number | Complex;
export function polylog(s: ScalarOrComplex, z: ScalarOrComplex): Complex;
export function polylog(s: ScalarOrComplex, z: ScalarOrComplex): number | Complex {
  const order = toCxArg(s);
  const point = toCxArg(z);
  const value = polylogCx(order, point);
  if (typeof s === 'number' && typeof z === 'number') {
    if (Number.isNaN(s) || Number.isNaN(z)) return NaN;
    const isReal =
      z <= 1 ||
      (Number.isInteger(s) && s <= 0) ||
      Math.abs(value.im) <= 1e-14 * Math.max(Math.abs(value.re), 1);
    if (isReal) return value.re;
  }
  return new Complex(value.re, value.im);
}
