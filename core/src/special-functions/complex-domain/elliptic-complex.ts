/* eslint-disable no-loss-of-precision -- special-function constants are written at full precision. */
/**
 * Complex complete elliptic integrals `K(m)` and `E(m)` via the complex AGM,
 * plus the complete elliptic integral of the third kind `Pi(n, m)` (including
 * negative `m` and Cauchy principal value for `n > 1`).
 *
 * Branch cut along `m in (1, +inf)` matches `scipy.special` / `mpmath`:
 * continuous from the upper half-plane (`1 - m` uses `sqrt` with `arg(1 - m) = +pi`
 * on the real axis `m > 1`, i.e. `sqrt(1 - m) = +i * sqrt(m - 1)`).
 * Wait: check `mpmath.ellipk(2) = 1.311028777 - 1.311028777i`!
 * For `b0 = +i * sqrt(m - 1)`: `a1 = (1 + i)/2`, `b1 = sqrt(i) = (1+i)/sqrt(2)`,
 * so `agm(1, i)` is in Q1 (`arg > 0`), and `pi / (2 * agm)` has `Im < 0`! Exact match!
 *
 * @packageDocumentation
 */

import { ellipticECompleteScalar, ellipticKScalar } from '../elliptic.js';
import {
  type Cx,
  cxAbs,
  cxAdd,
  cxDiv,
  cxIsFinite,
  cxIsNaN,
  cxMul,
  cxScale,
  cxSqrt,
  cxSub,
} from './cx.js';

const HALF_PI = 1.570796326794896619231321691639751442099;

/** Complex square root matching `mpmath` on negative real inputs (`sqrt(-r) = +i*sqrt(r)`). */
function cxSqrtCutAbove(z: Cx): Cx {
  if (z.im === 0 && z.re < 0) return { re: 0, im: Math.sqrt(-z.re) };
  return cxSqrt(z);
}

/**
 * Evaluate complex complete elliptic integrals `[K(m), E(m)]` simultaneously via
 * the complex arithmetic-geometric mean (AGM), choosing at each step the square
 * root `bNew` in the same half-plane as `aNew` (`Re(aNew * conj(bNew)) >= 0`).
 */
export function ellipticKECx(m: Cx): [Cx, Cx] {
  if (cxIsNaN(m)) {
    const nan: Cx = { re: NaN, im: NaN };
    return [nan, nan];
  }
  if (m.im === 0 && m.re <= 1) {
    return [
      { re: ellipticKScalar(m.re), im: 0 },
      { re: ellipticECompleteScalar(m.re), im: 0 },
    ];
  }
  if (!cxIsFinite(m)) {
    return [
      { re: 0, im: 0 },
      { re: NaN, im: NaN },
    ];
  }
  let a: Cx = { re: 1, im: 0 };
  let b = cxSqrtCutAbove({ re: 1 - m.re, im: -m.im });
  let sum: Cx = { re: m.re, im: m.im };
  let pow2 = 1;
  for (let i = 0; i < 60; i++) {
    const aNew = cxScale(cxAdd(a, b), 0.5);
    let bNew = cxSqrt(cxMul(a, b));
    // Pick the sign of bNew closest to aNew (strict AGM branch rule)
    if (aNew.re * bNew.re + aNew.im * bNew.im < 0) {
      bNew = { re: -bNew.re, im: -bNew.im };
    }
    const cNew = cxScale(cxSub(a, b), 0.5);
    pow2 *= 2;
    const c2 = cxMul(cNew, cNew);
    sum = { re: sum.re + pow2 * c2.re, im: sum.im + pow2 * c2.im };
    if (cxAbs(cNew) <= 1e-16 * Math.max(cxAbs(aNew), 1e-300)) {
      a = aNew;
      break;
    }
    a = aNew;
    b = bNew;
  }
  const k = cxDiv({ re: HALF_PI, im: 0 }, a);
  const e = cxMul(k, { re: 1 - 0.5 * sum.re, im: -0.5 * sum.im });
  return [k, e];
}

/** Complex complete elliptic integral of the first kind `K(m)`. */
export function ellipticKCx(m: Cx): Cx {
  return ellipticKECx(m)[0];
}

/** Complex complete elliptic integral of the second kind `E(m)`. */
export function ellipticECx(m: Cx): Cx {
  return ellipticKECx(m)[1];
}

/** Carlson symmetric integral `R_F(x, y, z)` for real `x, y, z >= 0` (at most one zero). */
function rfReal(x: number, y: number, z: number): number {
  let xn = x;
  let yn = y;
  let zn = z;
  for (let i = 0; i < 40; i++) {
    const sx = Math.sqrt(xn);
    const sy = Math.sqrt(yn);
    const sz = Math.sqrt(zn);
    const lam = sx * sy + sy * sz + sz * sx;
    xn = 0.25 * (xn + lam);
    yn = 0.25 * (yn + lam);
    zn = 0.25 * (zn + lam);
    const a = (xn + yn + zn) / 3;
    const dx = (a - xn) / a;
    const dy = (a - yn) / a;
    const dz = (a - zn) / a;
    if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) < 1e-4) {
      const e2 = dx * dy - dz * dz;
      const e3 = dx * dy * dz;
      return (1 - e2 / 10 + e3 / 14 + (e2 * e2) / 24 - (3 * e2 * e3) / 44) / Math.sqrt(a);
    }
  }
  return 1 / Math.sqrt((xn + yn + zn) / 3);
}

/** Carlson symmetric integral `R_C(x, y)` for real `x >= 0, y > 0` (cancellation-free near `x == y`). */
function rcReal(x: number, y: number): number {
  if (x === y) return 1 / Math.sqrt(x);
  if (x < y) {
    const d = y - x;
    if (x === 0) return HALF_PI / Math.sqrt(y);
    return Math.atan(Math.sqrt(d / x)) / Math.sqrt(d);
  }
  const d = x - y;
  return Math.asinh(Math.sqrt(d / y)) / Math.sqrt(d);
}

/** Carlson symmetric integral `R_J(x, y, z, p)` for real `x, y, z >= 0` (at most one zero), `p > 0`. */
function rjRealPos(x: number, y: number, z: number, p: number): number {
  let xn = x;
  let yn = y;
  let zn = z;
  let pn = p;
  let sum = 0;
  let fac = 1;
  for (let i = 0; i < 40; i++) {
    const sx = Math.sqrt(xn);
    const sy = Math.sqrt(yn);
    const sz = Math.sqrt(zn);
    const sp = Math.sqrt(pn);
    const lam = sx * sy + sy * sz + sz * sx;
    const alpha = (pn * (sx + sy + sz) + sx * sy * sz) ** 2;
    const beta = pn * (pn + lam) ** 2;
    sum += fac * rcReal(alpha, beta);
    fac *= 0.25;
    xn = 0.25 * (xn + lam);
    yn = 0.25 * (yn + lam);
    zn = 0.25 * (zn + lam);
    pn = 0.25 * (pn + lam);
    const a = (xn + yn + zn + 2 * pn) / 5;
    const dx = (a - xn) / a;
    const dy = (a - yn) / a;
    const dz = (a - zn) / a;
    const dp = (a - pn) / a;
    if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz), Math.abs(dp)) < 1e-4) {
      const ea = dx * (dy + dz) + dy * dz;
      const eb = dx * dy * dz;
      const ec = dp * dp;
      const e2 = ea - 3 * ec;
      const e3 = eb + 2 * dp * (ea - ec);
      const e4 = (2 * eb + dp * (ea - 3 * ec)) * dp;
      const e5 = eb * ec;
      const poly =
        1 -
        (3 / 14) * e2 +
        (1 / 6) * e3 +
        (9 / 88) * e2 * e2 -
        (3 / 22) * e4 -
        (9 / 52) * e2 * e3 +
        (3 / 26) * e5;
      return 3 * sum + (fac * poly) / (a * Math.sqrt(a));
    }
    void sp;
  }
  const a = (xn + yn + zn + 2 * pn) / 5;
  return 3 * sum + fac / (a * Math.sqrt(a));
}

/**
 * Complete elliptic integral of the third kind `Pi(n, m) = int_0^(pi/2) dtheta / ((1 - n sin^2 theta) sqrt(1 - m sin^2 theta))`.
 *
 * Supports all real `m < 1` (including `m < 0`):
 * - `n < 1`: exact Carlson formula `R_F(0, 1 - m, 1) + (n/3) * R_J(0, 1 - m, 1, 1 - n)`.
 * - `n === 1`: `+Infinity`.
 * - `n > 1`: Cauchy principal value `K(m) - Pi(m / n, m)` (DLMF §19.25.14; since `m < 1 < n`, `m / n < 1`).
 */
export function ellipticPiCompleteScalar(n: number, m: number): number {
  if (Number.isNaN(n) || Number.isNaN(m)) return NaN;
  if (m > 1) return NaN;
  if (m === 1) return n === 1 ? Infinity : n < 1 ? Infinity : -Infinity;
  if (n === 1) return Infinity;
  if (n === 0) return ellipticKScalar(m);
  if (m === -Infinity) return 0;
  if (n === -Infinity || n === Infinity) return 0;
  if (n > 1) {
    // Cauchy principal value (DLMF §19.25.14): PV Pi(n, m) = K(m) - Pi(m / n, m)
    return ellipticKScalar(m) - ellipticPiCompleteScalar(m / n, m);
  }
  const oneMinusM = 1 - m;
  const oneMinusN = 1 - n;
  return rfReal(0, oneMinusM, 1) + (n / 3) * rjRealPos(0, oneMinusM, 1, oneMinusN);
}
