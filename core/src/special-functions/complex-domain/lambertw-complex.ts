/* eslint-disable no-loss-of-precision -- special-function constants are written at full precision. */
/**
 * Complex Lambert W function `W_k(z)` for arbitrary integer branch `k` and complex `z`,
 * solving `w * exp(w) = z`.
 *
 * Uses Corless, Gonnet, Hare, Jeffrey & Knuth (1996) asymptotic / branch-point
 * initial approximations followed by Halley's method to machine precision (`~1e-15`).
 *
 * Branch cut conventions match SciPy (`scipy.special.lambertw`) and Mathematica (`ProductLog[k, z]`):
 * - `k = 0`: branch cut along `(-inf, -1/e]`, continuous from above (`Im(W_0(-1)) > 0`).
 * - `k = -1`: branch cut along `(-inf, 0]`, real on `[-1/e, 0)`.
 * - All other integer `k`: asymptotic expansion `L1 - L2 + L2/L1 + ...` with `L1 = ln(z) + 2*pi*i*k`.
 *
 * @packageDocumentation
 */

import {
  type Cx,
  cxAbs,
  cxAdd,
  cxDiv,
  cxExp,
  cxIsFinite,
  cxIsNaN,
  cxLog,
  cxMul,
  cxScale,
  cxSqrt,
  cxSub,
} from './cx.js';
import { lambertWBranchCoefficients, lambertWBranchDistance } from '../lambert-w-branch-point.js';

const NEG_INV_E = -1 / Math.E;
const TWO_PI = 2 * Math.PI;

/** The variable `p = sqrt(2 (e z + 1))` of the series around the branch point `z = -1/e`. */
function branchPointVariable(z: Cx): Cx {
  return cxSqrt({ re: 2 * Math.E * lambertWBranchDistance(z.re), im: 2 * Math.E * z.im });
}

/** Branch-point series: `W_0` for `p`, the branch below it for `-p`. */
function branchPointSeries(p: Cx): Cx {
  const c = lambertWBranchCoefficients();
  let w: Cx = { re: 0, im: 0 };
  for (let n = c.length - 1; n >= 0; n--) {
    w = cxMul(w, p);
    w.re += c[n];
  }
  return w;
}

/**
 * Corless asymptotic initial guess `L1 - L2 + L2/L1 + L2*(L2 - 2)/(2*L1^2)`.
 */
function asymptoticGuess(z: Cx, k: number): Cx {
  const lnz = cxLog(z);
  const l1: Cx = { re: lnz.re, im: lnz.im + TWO_PI * k };
  const l2 = cxLog(l1);
  const invL1 = cxDiv({ re: 1, im: 0 }, l1);
  const term1 = cxMul(l2, invL1);
  const term2 = cxMul(cxMul(l2, { re: l2.re - 2, im: l2.im }), cxScale(cxMul(invL1, invL1), 0.5));
  return cxAdd(cxSub(l1, l2), cxAdd(term1, term2));
}

/**
 * Complex Lambert W function `W_k(z)` on integer branch `k` (default `k = 0`).
 *
 * @param z - Complex input
 * @param k - Integer branch index (`0` = principal branch, `-1` = lower real branch, etc.)
 * @returns Complex value `w` satisfying `w * exp(w) = z`
 */
export function lambertWCx(z: Cx, k = 0): Cx {
  if (cxIsNaN(z) || Number.isNaN(k)) return { re: NaN, im: NaN };
  if (!Number.isInteger(k)) {
    throw new RangeError(`lambertW: branch k must be an integer, got ${k}`);
  }
  if (!cxIsFinite(z)) {
    if (z.im === 0 && z.re === Infinity && k === 0) return { re: Infinity, im: 0 };
    return { re: NaN, im: NaN };
  }
  if (z.re === 0 && z.im === 0) {
    return k === 0 ? { re: 0, im: 0 } : { re: -Infinity, im: 0 };
  }
  // Exact branch point z = -1/e on k = 0 or k = -1
  if (z.re === NEG_INV_E && z.im === 0 && (k === 0 || k === -1)) {
    return { re: -1, im: 0 };
  }

  const az = cxAbs(z);
  const distBranch = Math.hypot(z.re - NEG_INV_E, z.im);

  let w: Cx;
  // Close to the branch point the series is exact, and Halley's step loses half of the digits.
  let isExact = false;
  if (k === 0) {
    if (distBranch < 0.2) {
      const p = branchPointVariable(z);
      w = branchPointSeries(p);
      isExact = cxAbs(p) < 0.2;
    } else if (az < 1.5 && !(z.re < NEG_INV_E && Math.abs(z.im) < 0.5)) {
      // Padé [2/1] around z = 0: w ~ z * (1 + (4/3)*z) / (1 + (7/3)*z + (5/6)*z^2)
      // Safe at z = 1 (avoids log(log(1)) = log(0)!) and accurate for |z| < 1.5 away from the branch cut.
      const z2 = cxMul(z, z);
      const num = cxMul(z, { re: 1 + (4 / 3) * z.re, im: (4 / 3) * z.im });
      const den: Cx = {
        re: 1 + (7 / 3) * z.re + (5 / 6) * z2.re,
        im: (7 / 3) * z.im + (5 / 6) * z2.im,
      };
      w = cxDiv(num, den);
    } else {
      w = asymptoticGuess(z, 0);
    }
  } else if (k === -1) {
    if (distBranch < 0.2 && z.im >= 0) {
      const p = branchPointVariable(z);
      w = branchPointSeries({ re: -p.re, im: -p.im });
      isExact = cxAbs(p) < 0.2;
    } else {
      w = asymptoticGuess(z, -1);
    }
  } else if (k === 1 && distBranch < 0.2 && z.im < 0) {
    const p = branchPointVariable(z);
    w = branchPointSeries({ re: -p.re, im: -p.im });
    isExact = cxAbs(p) < 0.2;
  } else {
    w = asymptoticGuess(z, k);
  }

  // Halley's method: w_{n+1} = w_n - f / (f' - f * f'' / (2 * f'))
  // For f(w) = w*e^w - z: f' = (w + 1)*e^w, f'' = (w + 2)*e^w.
  for (let iter = 0; iter < 50 && !isExact; iter++) {
    const ew = cxExp(w);
    const wew = cxMul(w, ew);
    const f = cxSub(wew, z);
    const wp1: Cx = { re: w.re + 1, im: w.im };
    const wp2: Cx = { re: w.re + 2, im: w.im };
    const fp = cxMul(wp1, ew);
    const denom = cxSub(fp, cxDiv(cxMul(f, wp2), cxScale(wp1, 2)));
    const dw = cxDiv(f, denom);
    w = cxSub(w, dw);
    if (cxAbs(dw) <= 1e-15 * Math.max(cxAbs(w), 1e-15)) break;
  }

  // Clean tiny imaginary noise on real-valued real-axis segments
  if (
    z.im === 0 &&
    ((k === 0 && z.re >= NEG_INV_E) || (k === -1 && z.re >= NEG_INV_E && z.re < 0))
  ) {
    return { re: w.re, im: 0 };
  }
  return w;
}
