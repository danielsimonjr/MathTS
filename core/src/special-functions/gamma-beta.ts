/* eslint-disable no-loss-of-precision -- special-function math constants (Airy, etc.)
   are written at full precision and round to the nearest IEEE-754 double. */
import * as sinPiGamma from './sin-pi-gamma.js';
import * as logGammaDd from './log-gamma-dd.js';
import * as bessel from './bessel.js';
import * as tails from './large-parameter-tails.js';

// Vite must retain bare names when workers serialize these functions.
const sinPiScalar = sinPiGamma.sinPiScalar;
const _lgamma = logGammaDd._lgamma;
const rgammaScalar = logGammaDd.rgammaScalar;
const besselGammaAux = bessel.besselGammaAux;
const gammaTailLargeShape = tails.gammaTailLargeShape;
const betaTail = tails.betaTail;

/** 64-bit float (default for decimals) */
type f64 = number;

// =============================================================================
// Gamma / Beta family + modified Bessel I (lgamma / factorial consumers)
//
// Local bindings keep imported names intact when Vite serializes worker functions.
// =============================================================================

/** Factorial of a non-negative integer. */
export function factorial(n: number): number {
  if (n <= 1) return 1;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

/** Beta function B(a, b) = Gamma(a) Gamma(b) / Gamma(a + b). */
export function betaScalar(a: f64, b: f64): f64 {
  return Math.exp(_lgamma(a) + _lgamma(b) - _lgamma(a + b));
}

/**
 * Lentz continued-fraction kernel for the regularized incomplete beta on (0, 1),
 * on the side that does not use the symmetry flip. Caller supplies domain policy.
 * From `a + b = 100` the result comes from `betaTail`; below it the fraction needs at most
 * 60 terms.
 */
export function incompleteBetaFraction(a: f64, b: f64, x: f64): f64 {
  if (a + b >= 100) return betaTail(a, b, x, 1 - x);
  const lnBeta = _lgamma(a) + _lgamma(b) - _lgamma(a + b);
  const front = Math.exp(Math.log(x) * a + Math.log(1 - x) * b - lnBeta) / a;

  const TINY = 1e-30;
  let c = 1.0;
  let d = 1.0 - ((a + b) * x) / (a + 1);
  if (Math.abs(d) < TINY) d = TINY;
  d = 1.0 / d;
  let f = d;

  for (let m = 1; m <= 200; m++) {
    let numerator = (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m));
    d = 1.0 + numerator * d;
    if (Math.abs(d) < TINY) d = TINY;
    c = 1.0 + numerator / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1.0 / d;
    f *= d * c;

    numerator = (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1));
    d = 1.0 + numerator * d;
    if (Math.abs(d) < TINY) d = TINY;
    c = 1.0 + numerator / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1.0 / d;
    const delta = d * c;
    f *= delta;
    if (Math.abs(delta - 1) < 1e-14) break;
  }
  return front * f;
}

/**
 * Regularized incomplete beta I_x(a,b) with closed domain [0,1] (out-of-range → 0/1).
 * Argument order matches dist-objects/hypothesis call sites: (x, a, b). A caller that knows
 * `xc = 1 - x` more exactly than the subtraction gives it passes `xc`, so `x` may round to 1.
 * @internal — not re-exported from special.ts or the package barrel.
 */
export function betaincClosedScalar(x: f64, a: f64, b: f64, xc: f64 = 1 - x): f64 {
  if (a + b >= 100 && x > 0 && xc > 0) return betaTail(a, b, x, xc);
  if (x <= 0) return 0;
  if (xc <= 0) return 1;

  if (x > (a + 1) / (a + b + 2)) {
    return 1 - betaincClosedScalar(xc, b, a, x);
  }

  return incompleteBetaFraction(a, b, x);
}

/**
 * Binomial coefficient C(n, k) via stable multiplicative recurrence.
 * @internal — private call sites only; not re-exported from the package barrel.
 */
export function chooseScalar(n: number, k: number): f64 {
  if (k < 0 || k > n) return 0;
  const kk = Math.min(k, n - k);
  let r = 1;
  for (let i = 0; i < kk; i++) r = (r * (n - i)) / (i + 1);
  return r;
}

/**
 * Upper incomplete-gamma tail `Q` from the modified Lentz continued fraction.
 *
 * `tol` is the `|delta - 1|` break. `gammaincScalar` passes `1e-14` on the
 * `x >= a + 1` branch and returns `1 - Q`. `gammaincpScalar` passes `1e-15`
 * and returns `Q`. Those two cutoffs are the behavior; do not unify them.
 * Worker kernels must list this function in `kernelSource` next to its callers.
 * From `a = 100` the result comes from `gammaTailLargeShape`; below it the fraction needs at most
 * 90 terms.
 */
export function upperGammaQ(a: f64, x: f64, tol: f64): f64 {
  if (a >= 100) return gammaTailLargeShape(a, x, true);
  const TINY = 1e-30;
  const b0 = x + 1 - a;
  let c = 1.0 / TINY;
  let d = 1.0 / b0;
  let f = d;
  for (let n = 1; n < 300; n++) {
    const an = n * (a - n);
    const bn = x + 2 * n + 1 - a;
    d = bn + an * d;
    if (Math.abs(d) < TINY) d = TINY;
    c = bn + an / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1.0 / d;
    const delta = d * c;
    f *= delta;
    if (Math.abs(delta - 1) < tol) break;
  }
  return f * Math.exp(-x + a * Math.log(x) - _lgamma(a));
}

/** Regularized lower incomplete gamma function P(a, x). */
export function gammaincScalar(a: f64, x: f64): f64 {
  if (x < 0) return NaN;
  if (x === 0) return 0;
  if (a >= 100) return gammaTailLargeShape(a, x, false);

  if (x < a + 1) {
    // Below a = 100 the series needs at most 90 terms.
    let sum = 1.0 / a;
    let term = 1.0 / a;
    for (let n = 1; n < 200; n++) {
      term *= x / (a + n);
      sum += term;
      if (Math.abs(term) < Math.abs(sum) * 1e-15) break;
    }
    return sum * Math.exp(-x + a * Math.log(x) - _lgamma(a));
  }
  return 1 - upperGammaQ(a, x, 1e-14);
}

/**
 * Upper regularized incomplete gamma Q(a, x).
 *
 * Computed DIRECTLY in the upper tail (x >= a + 1) by the modified Lentz
 * continued fraction, and as 1 − P below it where P is the series. `1 − P`
 * everywhere rounded a far tail to 0 (Q(5, 80) is 2.5e-28, and 1 − P gave 0);
 * a p-value of a bad χ² fit is that tail.
 */
export function gammaincpScalar(a: f64, x: f64): f64 {
  if (x < 0) return NaN;
  if (x === 0) return 1;
  if (a >= 100) return gammaTailLargeShape(a, x, true);
  if (x < a + 1) return 1 - gammaincScalar(a, x);
  return upperGammaQ(a, x, 1e-15);
}

/** Regularized incomplete beta function I_x(a, b). */
export function betaincScalar(a: f64, b: f64, x: f64): f64 {
  if (x < 0 || x > 1) return NaN;
  if (x === 0) return 0;
  if (x === 1) return 1;
  if (a + b >= 100) return betaTail(a, b, x, 1 - x);

  if (x > (a + 1) / (a + b + 2)) {
    return 1 - betaincScalar(b, a, 1 - x);
  }

  return incompleteBetaFraction(a, b, x);
}

/**
 * The gate of `besselKReal`: -1 when kScale * K_an(x) is 0, 1 when it is +-Infinity, 0 otherwise
 * (an >= 0, x > 0, kScale != 0). It reads the uniform (Debye) exponent
 * -hypot(an, x) + an asinh(an / x) + ln(pi / (2 hypot(an, x))) / 2 + ln|kScale| with a margin of
 * 1 past -745.2 and 709.79. No loop runs; the array guard uses the same test.
 */
export function besselKGate(an: f64, x: f64, kScale: f64): f64 {
  // Each log is taken apart: pi / (2 hyp) is 0 for an order above 9e307 and Infinity for
  // hyp below 8.7e-309 (besselK(0, 5e-324) is 744.6).
  const l =
    -besselUniformExponent(an, x) +
    0.5 * (Math.log(Math.PI / 2) - Math.log(Math.hypot(an, x))) +
    Math.log(Math.abs(kScale));
  return l < -746.2 ? -1 : l > 710.79 ? 1 : 0;
}

/**
 * hypot(nu, x) - nu asinh(nu / x) for nu >= 0 and x > 0: the uniform (Debye) exponent of
 * I_nu(x), and minus that of K_nu(x) (DLMF 10.41.3, 10.41.4). No step overflows where the result
 * is finite: asinh(nu / x) is ln(2 nu / x) when nu / x is Infinity (x below 1e-300 with
 * nu >= 1e8, or any nu > 0 at x = 5e-324), and 0 * asinh(0) is 0.
 */
export function besselUniformExponent(nu: f64, x: f64): f64 {
  if (nu === 0) return x;
  const t = nu / x;
  const ash = Number.isFinite(t) ? Math.asinh(t) : Math.log(nu) + Math.LN2 - Math.log(x);
  return Math.hypot(nu, x) - nu * ash;
}

/**
 * kScale * K_an(x) for an order an >= 0 and x > 0 (modified Bessel function of the second kind,
 * K_(-nu) = K_nu). K_mu and K_(mu+1) at the reduced order mu = an - round(an), |mu| <= 1/2, come
 * from Temme's series (x < 2) or Steed's continued fraction CF2 (x >= 2), as in Numerical Recipes
 * `bessik`, and the upward recurrence, which is stable for K, runs to an. Accurate to about 2e-15
 * for a short recurrence and 5e-15 after 2000 steps (besselK(2100.5, 1300) is 20 units of 2^-52
 * off); the exponent mu ln(x/2) is rounded, so 2e-14 below x = 1e-100.
 *
 * `kScale` multiplies K_mu and K_(mu+1) before the recurrence (which is linear): a caller that
 * needs `c * K_an` with a small `c` passes `c`, and the product can be a double where K_an alone
 * is not (I_(-nu) = I_nu + (2 / pi) sin(nu pi) K_nu). K is positive, so every term has the sign of
 * kScale. A loop that does not converge gives NaN.
 *
 * A gate runs before any loop. The uniform (Debye) exponent of K_an(x),
 * L = -hypot(an, x) + an asinh(an / x) + ln(pi / (2 hypot(an, x))) / 2 + ln|kScale|, decides a
 * result that is far outside the double range: below -746.2 it is 0 and above 710.79 it is
 * +-Infinity (a margin of 1 on each side). So a huge order returns at once
 * (besselK(1e15, 701) is Infinity) and a huge x needs no CF2 (besselK(0, 1e308) is 0, where
 * 2 (1 + x) is Infinity). Then the order limit 2500000000, as for J, Y and I.
 *
 * For x >= 2 the recurrence carries e^x K, not K: exp(-x) loses bits from x = 708.4 and is 0 from
 * 745.2, so K_mu and K_(mu+1) underflowed and the recurrence started from 0 (#1362:
 * besselK(2000.5, 1200) was 0, true 6.98e100). The recurrence rescales by 2^-600 when a value
 * passes 1e280 and counts the rescales. It returns +-Infinity as soon as the value with its
 * count and exp(-x) is above e^711 (K grows with the order). At the end exp(-x) is applied in
 * steps of at most 700, and before each step the value takes back a 2^600 while it is below
 * 1e120. This costs about x / 700 roundings: 2 for x = 1300.
 */
export function besselKReal(an: f64, x: f64, kScale: f64 = 1): f64 {
  const EPS = 1e-16;
  const MAXIT = 100000;
  if (kScale === 0) return 0;
  const gate = besselKGate(an, x, kScale);
  if (gate < 0) return kScale < 0 ? -0 : 0;
  if (gate > 0) return kScale < 0 ? -Infinity : Infinity;
  // The scalar is serialized into worker kernels, so it cannot import the shared limit.
  if (an > 2500000000) {
    throw new RangeError(`besselK: n = ${an} exceeds the supported maximum of 2500000000`);
  }
  const nl = Math.floor(an + 0.5);
  const xmu = an - nl;
  const xmu2 = xmu * xmu;
  let rkmu: f64;
  let rk1: f64;
  // The exponent of exp(-x) that the start values do not carry yet: x for x >= 2, 0 below.
  let expo: f64 = 0;
  if (x < 2) {
    // Temme's series. ln(x/2) is Math.log(x) - Math.LN2 and every division is by x, so it works
    // down to x = 5e-324.
    const x2 = 0.5 * x;
    const pimu = Math.PI * xmu;
    const fact = Math.abs(pimu) < EPS ? 1 : pimu / Math.sin(pimu);
    const d = -(Math.log(x) - Math.LN2);
    let e = xmu * d;
    const fact2 = Math.abs(e) < EPS ? 1 : Math.sinh(e) / e;
    const g = besselGammaAux(xmu);
    let ff = fact * (g[0] * Math.cosh(e) + g[1] * fact2 * d);
    let sum = ff;
    e = Math.exp(e);
    let p = (0.5 * e) / g[2];
    let q = 0.5 / (e * g[3]);
    let c: f64 = 1;
    const dd = x2 * x2;
    let sum1 = p;
    let converged = false;
    for (let i = 1; i <= MAXIT; i++) {
      ff = (i * ff + p + q) / (i * i - xmu2);
      c *= dd / i;
      p /= i - xmu;
      q /= i + xmu;
      const del = c * ff;
      sum += del;
      sum1 += c * (p - i * ff);
      if (Math.abs(del) < Math.abs(sum) * EPS) {
        converged = true;
        break;
      }
    }
    if (!converged) return NaN;
    rkmu = sum * kScale;
    rk1 = (sum1 * 2 * kScale) / x;
  } else {
    // Steed's CF2 and the normalization by sqrt(pi / (2 x)). exp(-x) is applied at the end.
    const a1 = 0.25 - xmu2;
    let b = 2 * (1 + x);
    let d = 1 / b;
    let h = d;
    let delh = d;
    let q1: f64 = 0;
    let q2: f64 = 1;
    let q = a1;
    let c = a1;
    let a = -a1;
    let s = 1 + q * delh;
    let converged = false;
    for (let i = 2; i <= MAXIT; i++) {
      a -= 2 * (i - 1);
      c = (-a * c) / i;
      const qnew = (q1 - b * q2) / a;
      q1 = q2;
      q2 = qnew;
      q += c * qnew;
      b += 2;
      d = 1 / (b + a * d);
      delh = (b * d - 1) * delh;
      h += delh;
      const dels = q * delh;
      s += dels;
      if (Math.abs(dels / s) < EPS) {
        converged = true;
        break;
      }
    }
    if (!converged) return NaN;
    h = a1 * h;
    const k0 = Math.sqrt(Math.PI / (2 * x)) / s;
    rkmu = k0 * kScale;
    rk1 = (rkmu * (xmu + x + 0.5 - h)) / x;
    expo = x;
  }
  const down = Math.pow(2, -600);
  let shifts = 0;
  let v = rkmu;
  if (nl > 0) {
    for (let i = 1; i < nl; i++) {
      const rktemp = (2 * (xmu + i) * rk1) / x + rkmu;
      rkmu = rk1;
      rk1 = rktemp;
      if (Math.abs(rk1) > 1e280) {
        rk1 *= down;
        rkmu *= down;
        shifts++;
        if (Math.log(Math.abs(rk1)) + 600 * shifts * Math.LN2 - expo > 711) {
          return kScale < 0 ? -Infinity : Infinity;
        }
      }
      if (!Number.isFinite(rk1)) return rk1;
    }
    v = rk1;
  }
  // v * 2^(600 shifts) * exp(-expo), in steps that keep v inside the double range.
  const up = Math.pow(2, 600);
  while (expo > 0 && v !== 0) {
    // Below 1e120 one 2^600 (4e180) cannot overflow, and after exp(-700) the value stays above
    // 1e-184 while a rescale is left: no bit is lost to a subnormal.
    while (shifts > 0 && Math.abs(v) < 1e120) {
      v *= up;
      shifts--;
    }
    const step = Math.min(expo, 700);
    v *= Math.exp(-step);
    expo -= step;
  }
  while (shifts > 0 && Number.isFinite(v)) {
    v *= up;
    shifts--;
  }
  return v;
}

/**
 * Modified Bessel function of the second kind, K_nu(x), for a real order (K_(-nu) = K_nu). Main
 * rounded a real order to an integer. A NaN or infinite order or a NaN x has no defined value,
 * x <= 0 is outside the domain, and K_nu(Infinity) is 0.
 */
export function besselKScalar(n: f64, x: f64): f64 {
  if (!Number.isFinite(n) || x !== x || x <= 0) return NaN;
  if (x === Infinity) return 0;
  return besselKReal(Math.abs(n), x, 1);
}

/**
 * The plan of the power series of I_nu(x) for nu >= 0 and 0 < x < Infinity:
 * [m, steps, verdict]. I_nu(x) = sum T(m) with T(m) = (x/2)^(nu + 2m) / (m! Gamma(nu + m + 1)),
 * all terms positive and the largest one at m = (sqrt(nu^2 + x^2) - nu) / 2 (rounded). The sum
 * is at least that term and at most (2 m + 50) times it, so ln T above 709.79 means Infinity
 * (verdict 1) and ln T + ln(2 m + 50) below -745.2 means 0 (verdict -1). Otherwise verdict 0 and
 * `steps` = nu + 2 m is the work of the product and of the series. No loop runs here.
 */
export function besselIPlan(nu: f64, x: f64): [f64, f64, f64] {
  const t = nu / x;
  const m = Math.round(x / (2 * (Math.sqrt(1 + t * t) + t)));
  let lt = (nu + 2 * m) * (Math.log(x) - Math.LN2) - _lgamma(m + 1) - _lgamma(nu + m + 1);
  // From m of about 2.5e305 both the power and _lgamma are Infinity, and lt was NaN: no gate
  // fired and the work count threw a RangeError (besselI(0, 1e306)). The uniform (Debye) exponent
  // of I_nu(x) (besselUniformExponent) decides there; it is within a few units of ln T.
  if (!Number.isFinite(lt)) lt = besselUniformExponent(nu, x);
  if (lt > 709.79) return [m, 0, 1];
  if (lt + Math.log(2 * m + 50) < -745.2) return [m, 0, -1];
  return [m, nu + 2 * m, 0];
}

/**
 * Modified Bessel function of the first kind I_nu(x) for a real order nu >= 0 and 0 < x < Infinity,
 * from the power series in log scale. The first term (x/2)^nu / Gamma(nu + 1) is built by a
 * running product with one power-of-2 exponent for the whole sum (2^600 per step), so an order
 * of 200 at x = 700 does not underflow in the first term; the sum is rescaled the same way when
 * it passes 2^600, and the result is sum * 2^(600 e). The gates of `besselIPlan` run first; a
 * RangeError when the work nu + 2 m is above 2500000000. A series that does not converge in
 * 2 m + 100 + 10 sqrt(m + 1) terms gives NaN, never its partial sum.
 */
export function besselIPositive(nu: f64, x: f64): f64 {
  const plan = besselIPlan(nu, x);
  if (plan[2] > 0) return Infinity;
  if (plan[2] < 0) return 0;
  // The scalar is serialized into worker kernels, so it cannot import the shared limit.
  if (plan[1] > 2500000000) {
    throw new RangeError(
      `besselI: n = ${nu} at x = ${x} needs about ${plan[1]} steps, above the supported maximum of 2500000000`
    );
  }
  const mstar = plan[0];
  const up = Math.pow(2, 600);
  const down = Math.pow(2, -600);
  const h = x / 2;
  const n = Math.floor(nu);
  const f = nu - n;
  let t: f64 = 1;
  if (f !== 0) t = (Math.pow(x, f) * Math.pow(2, -f)) / Math.exp(_lgamma(f + 1));
  let e = 0;
  // Three roundings repeat at every step with the same error and add up over the steps: the sum
  // f + j and the sum m + 1 + nu (the fraction f rounds to the grid of the binade) and the product
  // h h (I_50.1(300.5) was 8.7e-15 off after 127 steps). Each error is exact (Fast2Sum,
  // Veltkamp split). `err` is their sum as a relative error of t and of every term: a term is
  // term (1 + err), and the sum of term * err is added at the end. A factor 1 + err cannot be
  // applied to a term, because 1e-17 is below half an ulp of it.
  let err = 0;
  for (let j = 1; j <= n; j++) {
    const fj = f + j;
    t *= h / fj;
    err -= (f - (fj - j)) / fj;
    if (t < down) {
      t *= up;
      e--;
    } else if (t > up) {
      t *= down;
      e++;
    }
  }
  const hs = h * 134217729;
  const hh = hs - (hs - h);
  const hl = h - hh;
  const q = h * h;
  const qErr = q > 1e-290 && q < 1e290 ? (hh * hh - q + 2 * hh * hl + hl * hl) / q : 0;
  let sum = t;
  let sumErr = t * err;
  let term = t;
  const cap = 2 * mstar + 100 + Math.ceil(10 * Math.sqrt(mstar + 1));
  let converged = false;
  for (let m = 0; m < cap; m++) {
    const a = m + 1 + n;
    const den = a + f;
    term *= q / ((m + 1) * den);
    err += qErr - (f - (den - a)) / den;
    sum += term;
    sumErr += term * err;
    if (sum > up) {
      sum *= down;
      sumErr *= down;
      term *= down;
      e++;
    }
    if (m >= mstar && term <= 1e-17 * sum) {
      converged = true;
      break;
    }
  }
  if (!converged) return NaN;
  sum += sumErr;
  while (e > 0 && sum !== Infinity) {
    sum *= up;
    e--;
  }
  while (e < 0 && sum !== 0) {
    sum *= down;
    e++;
  }
  return sum;
}

/**
 * Modified Bessel function of the first kind, I_nu(x), for a real order nu. An integer order has
 * I_(-n) = I_n and I_n(-x) = (-1)^n I_n(x); a non-integer order with x < 0 is complex, so NaN.
 * A non-integer order below 0 is I_nu = I_an + (2 / pi) sin(an pi) K_an (DLMF 10.27.2, with
 * sinPiScalar for the exact reduction): the K term goes into `besselKReal` as its scale, so the
 * sum is right next to an integer order, where K_an alone is outside the double range
 * (besselI(-150.000000001, 0.9) = 3.97e303). Positive order: `besselIPositive`.
 */
export function besselIScalar(n: f64, x: f64): f64 {
  // A non-finite order has no defined value, and the series would never end.
  if (!Number.isFinite(n) || x !== x) return NaN;
  const an = Math.abs(n);
  const integer = n === Math.round(n);
  if (x < 0) {
    if (!integer) return NaN;
    const v = besselIScalar(an, -x);
    return an % 2 === 1 ? -v : v;
  }
  if (x === 0) {
    if (integer) return an === 0 ? 1 : 0;
    // As x -> 0+ the leading term is (x/2)^(-an) / Gamma(1 - an), with the sign of Gamma.
    if (n > 0) return 0;
    return rgammaScalar(1 - an) > 0 ? Infinity : -Infinity;
  }
  if (x === Infinity) return Infinity;
  if (integer || n > 0) return besselIPositive(an, x);
  // The scale 2 sin(an pi) / pi times K_an is a recurrence of about an steps.
  if (an > 2500000000) {
    throw new RangeError(`besselI: n = ${an} exceeds the supported maximum of 2500000000`);
  }
  return besselIPositive(an, x) + besselKReal(an, x, (2 / Math.PI) * sinPiScalar(an));
}
