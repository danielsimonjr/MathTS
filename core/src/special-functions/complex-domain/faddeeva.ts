/* eslint-disable no-loss-of-precision -- special-function constants are written at full precision. */
/**
 * Faddeeva function `w(z) = exp(-z^2) * erfc(-i*z)` and derived complex error
 * and Fresnel functions (`erf`, `erfc`, `erfi`, `erfcx`, `dawson`, `fresnelC`, `fresnelS`).
 *
 * Uses Zaghloul & Ali (2011) Algorithm 916 (Salzer Poisson summation with `a = 0.5`)
 * for `|z| <= 10` and the Laplace continued fraction for `|z| > 10`, achieving
 * relative error `< 1e-14` across the complex plane.
 *
 * @packageDocumentation
 */

import { erfNumber } from '../erf.js';
import { erfcSelfContained } from '../log-gamma-dd.js';
import { type Cx, cxAdd, cxDiv, cxIsNaN, cxMul, cxScale, cxSub } from './cx.js';

const INV_SQRT_PI = 0.564189583547756286948079451560772585844;
const TWO_OVER_SQRT_PI = 1.128379167095512573896158903121545171688;
const SQRT_PI_HALF = 0.886226925452758013649083741670572591399;

/** Real scaled complementary error function `erfcx(y) = exp(y^2) * erfc(y)` for `y >= 0`. */
function erfcxRealPos(y: number): number {
  if (y < 25) return erfcSelfContained(y) * Math.exp(y * y);
  // Continued fraction for large y >= 25 (16 digits in ~12 steps)
  let cf = 0;
  for (let k = 16; k >= 1; k--) {
    cf = (0.5 * k) / (y + cf);
  }
  return INV_SQRT_PI / (y + cf);
}

/** Overflow-safe `exp(-z^2)` avoiding `x^2 - y^2` cancellation via `(y - x)*(y + x)`. */
function expNegSquare(re: number, im: number): Cx {
  const exponentRe = (im - re) * (im + re);
  const exponentIm = -2 * re * im;
  const r = Math.exp(exponentRe);
  if (exponentIm === 0) return { re: r, im: 0 };
  return { re: r * Math.cos(exponentIm), im: r * Math.sin(exponentIm) };
}

/**
 * Complex Faddeeva function `w(z) = exp(-z^2) * erfc(-i*z)`.
 *
 * @param z - Complex input
 * @returns `w(z)` accurate to ~1e-14 across the complex plane
 */
export function wofzCx(z: Cx): Cx {
  const { re: x, im: y } = z;
  if (Number.isNaN(x) || Number.isNaN(y)) return { re: NaN, im: NaN };
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    if (y === Infinity) return { re: 0, im: 0 };
    if (y === -Infinity) return { re: Infinity, im: NaN };
    if (Number.isFinite(y) && (x === Infinity || x === -Infinity)) {
      return y >= 0 ? { re: 0, im: 0 } : { re: NaN, im: NaN };
    }
    return { re: NaN, im: NaN };
  }

  const negX = x < 0;
  const negY = y < 0;
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  const r2 = ax * ax + ay * ay;

  let w: Cx;
  if (r2 > 100) {
    const zc: Cx = { re: ax, im: ay };
    const nTerms = r2 < 400 ? 32 : 16;
    let cf: Cx = { re: 0, im: 0 };
    for (let k = nTerms; k >= 1; k--) {
      cf = cxDiv({ re: 0.5 * k, im: 0 }, cxSub(zc, cf));
    }
    w = cxDiv({ re: 0, im: INV_SQRT_PI }, cxSub(zc, cf));
    if (ay === 0) {
      w = { re: Math.exp(-ax * ax), im: w.im };
    }
  } else {
    const a = 0.5;
    const x2 = ax * ax;
    const y2 = ay * ay;
    const expMx2 = Math.exp(-x2);
    const c2xy = Math.cos(2 * ax * ay);
    const s2xy = Math.sin(2 * ax * ay);
    const erfcxY = erfcxRealPos(ay);
    const sxy = Math.sin(ax * ay);

    let t2Re: number;
    let t2Im: number;
    if (ay > 1e-8) {
      t2Re = (expMx2 * (sxy * sxy)) / (Math.PI * ay);
      t2Im = (expMx2 * s2xy) / (2 * Math.PI * ay);
    } else {
      t2Re = (expMx2 * (x2 * ay)) / Math.PI;
      const xy = ax * ay;
      t2Im = expMx2 * (ax / Math.PI) * (1 - (2 / 3) * xy * xy);
    }

    let reSum = 0;
    let imSum = 0;
    const nMax = Math.ceil((ax + 7.5) / a);
    for (let n = 1; n <= nMax; n++) {
      const an = a * n;
      const denom = an * an + y2;
      const e0 = Math.exp(-(an * an + x2));
      const dm = an - ax;
      const dp = an + ax;
      const em = Math.exp(-dm * dm);
      const ep = Math.exp(-dp * dp);
      reSum += (ay * (em + ep) - 2 * ay * e0 * c2xy) / denom;
      imSum += (an * (em - ep) + 2 * ay * e0 * s2xy) / denom;
    }

    const scale = a / Math.PI;
    w = {
      re: expMx2 * erfcxY * c2xy + t2Re + scale * reSum,
      im: -expMx2 * erfcxY * s2xy + t2Im + scale * imSum,
    };
  }

  if (negX) {
    w = { re: w.re, im: -w.im };
  }
  if (negY) {
    const ez2 = expNegSquare(x, y);
    w = { re: 2 * ez2.re - w.re, im: 2 * ez2.im + w.im };
  }
  return w;
}

/**
 * Complex error function `erf(z)` derived from {@link wofzCx} (with convergent
 * Taylor series for `|z| < 0.5` and exact symmetries along both axes).
 */
export function erfCx(z: Cx): Cx {
  const { re: x, im: y } = z;
  if (Number.isNaN(x) || Number.isNaN(y)) return { re: NaN, im: NaN };
  if (y === 0) return { re: erfNumber(x), im: 0 };
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    if (Number.isFinite(y)) return { re: x > 0 ? 1 : -1, im: 0 };
    return { re: NaN, im: NaN };
  }

  // Convergent series for small |z| avoids cancellation in both Re and Im.
  if (x * x + y * y < 0.25) {
    const z2 = cxMul(z, z);
    let term: Cx = z;
    let sum: Cx = term;
    for (let n = 1; n < 60; n++) {
      term = cxScale(cxMul(term, z2), -1 / n);
      const add = cxScale(term, 1 / (2 * n + 1));
      sum = cxAdd(sum, add);
      if (Math.hypot(add.re, add.im) <= 1e-16 * Math.hypot(sum.re, sum.im)) break;
    }
    const out = cxScale(sum, TWO_OVER_SQRT_PI);
    return x === 0 ? { re: 0, im: out.im } : out;
  }

  // Pure imaginary: erf(i*y) = i * erfi(y) -> Re = 0 exactly.
  const sx = x < 0 ? -1 : 1;
  const sy = y < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const ay = Math.abs(y);

  // In the first quadrant, erfc(z) = exp(-z^2) * w(i*z) with Im(i*z) = ax >= 0.
  const w = wofzCx({ re: -ay, im: ax });
  const ez2 = expNegSquare(ax, ay);
  const prod = cxMul(ez2, w);
  const re = x === 0 ? 0 : sx * (1 - prod.re);
  const im = sy * -prod.im;
  return { re, im };
}

/**
 * Complex complementary error function `erfc(z) = 1 - erf(z)`.
 *
 * Uses `exp(-z^2) * w(i*z)` directly in the right half-plane `Re(z) >= 0` to
 * avoid catastrophic cancellation in the decaying tail.
 */
export function erfcCx(z: Cx): Cx {
  const { re: x, im: y } = z;
  if (Number.isNaN(x) || Number.isNaN(y)) return { re: NaN, im: NaN };
  if (y === 0) return { re: erfcSelfContained(x), im: 0 };
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    if (Number.isFinite(y)) return { re: x > 0 ? 0 : 2, im: 0 };
    return { re: NaN, im: NaN };
  }
  if (x >= 0) {
    const w = wofzCx({ re: -y, im: x });
    return cxMul(expNegSquare(x, y), w);
  }
  const neg = erfcCx({ re: -x, im: -y });
  return { re: 2 - neg.re, im: -neg.im };
}

/** Complex imaginary error function `erfi(z) = -i * erf(i*z)`. */
export function erfiCx(z: Cx): Cx {
  if (cxIsNaN(z)) return { re: NaN, im: NaN };
  const e = erfCx({ re: -z.im, im: z.re });
  return { re: e.im, im: -e.re };
}

/** Complex scaled complementary error function `erfcx(z) = exp(z^2) * erfc(z) = w(i*z)`. */
export function erfcxCx(z: Cx): Cx {
  if (cxIsNaN(z)) return { re: NaN, im: NaN };
  return wofzCx({ re: -z.im, im: z.re });
}

/** Complex Dawson's integral `F(z) = exp(-z^2) * int_0^z exp(t^2) dt = (sqrt(pi)/2) * i * (exp(-z^2) - w(z))`. */
export function dawsonCx(z: Cx): Cx {
  if (cxIsNaN(z)) return { re: NaN, im: NaN };
  if (z.re === 0 && z.im === 0) return { re: 0, im: 0 };
  if (z.re * z.re + z.im * z.im < 0.04) {
    // Power series for small |z| avoids cancellation in exp(-z^2) - w(z).
    const z2 = cxMul(z, z);
    let term = z;
    let sum = term;
    for (let n = 1; n < 40; n++) {
      term = cxScale(cxMul(term, z2), -2 / (2 * n + 1));
      sum = cxAdd(sum, term);
      if (Math.hypot(term.re, term.im) <= 1e-16 * Math.hypot(sum.re, sum.im)) break;
    }
    return sum;
  }
  const w = wofzCx(z);
  const ez2 = expNegSquare(z.re, z.im);
  const diff = cxSub(ez2, w);
  // i * diff = (-diff.im, diff.re)
  return { re: -SQRT_PI_HALF * diff.im, im: SQRT_PI_HALF * diff.re };
}

/**
 * Complex Fresnel integrals `[C(z), S(z)]` via DLMF §7.5.10:
 *   `C(z) = ((1 - i)/4) * [erf((sqrt(pi)/2)*(1 + i)*z) + i*erf((sqrt(pi)/2)*(1 - i)*z)]`
 *   `S(z) = ((1 + i)/4) * [erf((sqrt(pi)/2)*(1 + i)*z) - i*erf((sqrt(pi)/2)*(1 - i)*z)]`
 */
export function fresnelCx(z: Cx): [Cx, Cx] {
  if (cxIsNaN(z)) {
    const nan: Cx = { re: NaN, im: NaN };
    return [nan, nan];
  }
  const zp = cxScale(cxMul({ re: 1, im: 1 }, z), SQRT_PI_HALF);
  const zm = cxScale(cxMul({ re: 1, im: -1 }, z), SQRT_PI_HALF);
  const ep = erfCx(zp);
  const em = erfCx(zm);
  const iEm: Cx = { re: -em.im, im: em.re };
  const c = cxScale(cxMul({ re: 1, im: -1 }, cxAdd(ep, iEm)), 0.25);
  const s = cxScale(cxMul({ re: 1, im: 1 }, cxSub(ep, iEm)), 0.25);
  return [c, s];
}
