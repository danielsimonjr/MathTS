/**
 * Regularized incomplete gamma and beta functions for large parameters.
 *
 * The classical series and continued fractions need a number of terms that grows with the
 * parameters, and a prefactor from differences of `lgamma` loses digits: both limit the kernels of
 * `gamma-beta.ts` to moderate parameters. These kernels have no such limit:
 *
 * - The prefactors come from the saddle-point form (C. Loader, "Fast and accurate computation of
 *   binomial probabilities", 2000).
 * - The incomplete gamma function uses the uniform expansion of Temme (A. Gil, J. Segura,
 *   N. M. Temme, SIAM J. Sci. Comput. 34, 2012, section 2.4), and far from `x = a` the series or
 *   the continued fraction, which are short there.
 * - The incomplete beta function uses the continued fraction, whose length grows with
 *   `min(a, b)` (about 600 terms at 1e6), and for larger parameters a Gauss-Legendre rule on the
 *   tail of the density, whose cost does not depend on the parameters.
 *
 * The functions keep the serialization invariant of this folder (see `index.ts`): a worker kernel
 * that calls one of them lists it with the functions that it calls.
 */
import * as sinPiGamma from './sin-pi-gamma.js';
import * as logGammaDd from './log-gamma-dd.js';

// Vite must retain bare names when workers serialize these functions.
const sinPiScalar = sinPiGamma.sinPiScalar;
const _lgamma = logGammaDd._lgamma;
const erfcSelfContained = logGammaDd.erfcSelfContained;
const gammaProdErr = logGammaDd.gammaProdErr;
const gammaSumErr = logGammaDd.gammaSumErr;

/** 64-bit float */
type f64 = number;

// =============================================================================
// Incomplete gamma and beta tails for large parameters
// =============================================================================

/**
 * `u - log(1 + u)` for `u > -1` without the cancellation at a small `u`. A caller that knows
 * `ratio = 1 + u` passes it: next to `u = -1` the sum has lost the digits of the ratio.
 */
export function logDeficit(u: f64, ratio: f64 = 1 + u): f64 {
  if (u < -0.4) return u - Math.log(ratio);
  if (u > 0.7) return u - Math.log1p(u);
  // log(1 + u) = 2 atanh(v) with v = u / (2 + u), and u - 2 v = u v
  const v = u / (2 + u);
  const v2 = v * v;
  let power = v * v2;
  let sum = 0;
  // |v| <= 0.26, so the terms fall by a factor of 15 or more.
  for (let k = 3; k < 40; k += 2) {
    sum += power / k;
    power *= v2;
    if (Math.abs(power) <= 1e-17 * Math.abs(sum)) break;
  }
  return u * v - 2 * sum;
}

/** `ln Gamma(n + 1) - (n + 1/2) ln(n) + n - ln(2 pi) / 2` for `n > 0`, the error of Stirling's formula. */
export function stirlingError(n: f64): f64 {
  // Upward recurrence to the range of the asymptotic series, at most 15 steps.
  let shift = 0;
  while (n < 15) {
    shift += (n + 0.5) * Math.log((n + 1) / n) - 1;
    n += 1;
  }
  const m = 1 / (n * n);
  return shift + (1 / 12 - m * (1 / 360 - m * (1 / 1260 - m * (1 / 1680 - m / 1188)))) / n;
}

/** The Poisson probability `exp(-rate) rate^m / m!` for `m` near `rate`. */
export function poissonMassNearMode(m: f64, rate: f64): f64 {
  if (m === 0) return Math.exp(-rate);
  return (
    Math.exp(-m * logDeficit((rate - m) / m, rate / m) - stirlingError(m)) /
    Math.sqrt(2 * Math.PI * m)
  );
}

/**
 * `sqrt(2 pi a) exp(a eta^2 / 2)` times the remainder of Temme's expansion of `Q(a, x)`, for
 * `|eta| < 1` with `eta^2 / 2 = x/a - 1 - log(x/a)`.
 */
function temmeRemainder(a: f64, eta: f64): f64 {
  // The coefficients of eta / (x/a - 1) in powers of eta (DLMF 8.12.10 to 8.12.12).
  const f = [
    1, -0.3333333333333333, 0.08333333333333333, -0.014814814814814815, 0.0011574074074074073,
    0.0003527336860670194, -0.0001787551440329218, 3.919263178522438e-5, -2.185448510679992e-6,
    -1.85406221071516e-6, 8.296711340953087e-7, -1.7665952736826078e-7, 6.707853543401498e-9,
    1.0261809784240309e-8, -4.382036018453353e-9, 9.14769958223679e-10, -2.5514193994946248e-11,
    -5.830772132550426e-11, 2.4361948020667415e-11, -5.0276692801141755e-12, 1.1004392031956135e-13,
    3.371763262400985e-13, -1.392388722418162e-13, 2.8534893807047445e-14, -5.139111834242572e-16,
    -1.9752288294349442e-15, 8.099521156704561e-16,
  ];
  let above = f[26];
  let b = f[25];
  let s = above * eta + b;
  for (let m = 23; m >= 1; m--) {
    const below = f[m] + ((m + 1) * above) / a;
    above = b;
    b = below;
    s = s * eta + b;
  }
  // b holds b[0] and above holds b[1].
  return s / (1 + above / a);
}

/** `exp(y^2) erfc(y)` for `y >= 0`. */
function scaledErfcTail(y: f64): f64 {
  if (y < 1.5) return Math.exp(y * y) * erfcSelfContained(y);
  // The Laplace continued fraction, from the inside out: 40 to 130 levels give full precision.
  let t = y;
  for (let k = Math.ceil(40 + 200 / (y * y)); k >= 1; k--) t = y + (0.5 * k) / t;
  return 1 / (Math.sqrt(Math.PI) * t);
}

/**
 * The factor `G` of the incomplete gamma tail on the side of `x` that does not hold `a`
 * (`P(a, x)` for `x < a`, `Q(a, x)` for `x >= a`), for `a >= 100` and `x > 0`: the tail is
 * `G exp(-a (x/a - 1 - log(x/a)))`. `G` does not underflow.
 */
export function gammaTailFactor(a: f64, x: f64): f64 {
  const half = logDeficit((x - a) / a, x / a);
  if (half < 0.5) {
    const remainder = temmeRemainder(a, (x < a ? -1 : 1) * Math.sqrt(2 * half));
    const main = 0.5 * scaledErfcTail(Math.sqrt(a * half));
    return main + ((x < a ? -1 : 1) * remainder) / Math.sqrt(2 * Math.PI * a);
  }
  const scale = Math.exp(-stirlingError(a)) / Math.sqrt(2 * Math.PI * a);
  if (x < a) {
    // Here x < 0.31 a, so the terms of the series fall at least that fast.
    let sum = 1;
    let term = 1;
    for (let n = 1; term > 1e-17 * sum; n++) {
      term *= x / (a + n);
      sum += term;
    }
    return scale * sum;
  }
  // Here x > 2.35 a: Lentz's method for the continued fraction ends after a few terms.
  let c = Infinity;
  let d = 1 / (x + 1 - a);
  let f = d;
  for (let n = 1; ; n++) {
    const an = n * (a - n);
    const bn = x + 2 * n + 1 - a;
    d = 1 / (bn + an * d);
    c = bn + an / c;
    const step = c * d;
    f *= step;
    if (!(Math.abs(step - 1) > 4.5e-16)) return scale * a * f;
  }
}

/** `Q(a, x)` (`upper`) or `P(a, x)` for `a >= 100` and `x > 0`. */
export function gammaTailLargeShape(a: f64, x: f64, upper: boolean): f64 {
  if (a === Infinity || x === Infinity) {
    if (a === x) return NaN;
    return upper === (a === Infinity) ? 1 : 0;
  }
  const own = Math.exp(-a * logDeficit((x - a) / a, x / a)) * gammaTailFactor(a, x);
  return upper === x >= a ? own : 1 - own;
}

/** The logarithm of {@link gammaTailLargeShape}; it does not underflow. */
export function logGammaTailLargeShape(a: f64, x: f64, upper: boolean): f64 {
  const exponent = -a * logDeficit((x - a) / a, x / a);
  const factor = gammaTailFactor(a, x);
  if (upper === x >= a) return exponent + Math.log(factor);
  return Math.log1p(-Math.exp(exponent) * factor);
}

/**
 * `integral_0^inf exp(-a s) ((1 - x exp(-s)) / xc)^(b - 1) ds`, which is `I_x(a, b)` without its
 * prefactor, for `a, b > 1e5` and `x` at or below the mean of the distribution. The integrand is
 * log-concave and decreases from 1, so panels of its decay length need 8 nodes each.
 */
function betaTailQuadrature(b: f64, x: f64, xc: f64, delta: f64): f64 {
  const nodes = [0.1834346424956498, 0.525532409916329, 0.7966664774136267, 0.9602898564975363];
  const weights = [
    0.362683783378362, 0.31370664587788727, 0.22238103445337448, 0.10122853629037626,
  ];
  const r = x / xc;
  const slope = (delta - x) / xc;
  const curvature = ((b - 1) * r) / xc;
  const width = 1 / Math.max(Math.abs(slope), Math.sqrt(curvature));
  const value = (s: f64): f64 => {
    // s + expm1(-s) for a small s
    const excess =
      s * s * (1 / 2 - s * (1 / 6 - s * (1 / 24 - s * (1 / 120 - s * (1 / 720 - s / 5040)))));
    const w = -r * Math.expm1(-s);
    return Math.exp(slope * s - (b - 1) * (r * excess + logDeficit(w)));
  };
  let sum = 0;
  for (let panel = 0; ; panel++) {
    const middle = (panel + 0.5) * width;
    let part = 0;
    for (let i = 0; i < 4; i++) {
      const h = 0.5 * width * nodes[i];
      part += weights[i] * (value(middle - h) + value(middle + h));
    }
    sum += part;
    if (!(part > 1e-17 * sum)) return 0.5 * width * sum;
  }
}

/**
 * `x (a + b) - a`, the distance of `x` from the mean times `a + b`, rounded once. It is a small
 * difference of large numbers, and its error would be the error of the result. The smaller of `x`
 * and `xc` is taken as exact.
 */
function betaMeanOffset(a: f64, b: f64, x: f64, xc: f64): f64 {
  const t = Math.min(x, xc);
  const pa = t * a;
  const pb = t * b;
  const sum = pa + pb;
  const error = gammaProdErr(t, a, pa) + gammaProdErr(t, b, pb) + gammaSumErr(pa, pb, sum);
  return x <= xc ? sum - a + error : b - sum - error;
}

/**
 * The classical continued fraction of `I_x(a, b)` without its prefactor, by Lentz's method, for a
 * small `b` and `x` above the mean, where the terms of the other form cancel.
 */
function betaFractionAboveMean(a: f64, b: f64, x: f64): f64 {
  let c = 1;
  let d = 1 - ((a + b) * x) / (a + 1);
  d = 1 / (Math.abs(d) < 1e-300 ? 1e-300 : d);
  let f = d;
  for (let m = 1; ; m++) {
    const even = (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m));
    const odd = (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1));
    let step = 1;
    for (const term of [even, odd]) {
      d = 1 + term * d;
      d = 1 / (Math.abs(d) < 1e-300 ? 1e-300 : d);
      c = 1 + term / c;
      if (Math.abs(c) < 1e-300) c = 1e-300;
      step = d * c;
      f *= step;
    }
    if (!(Math.abs(step - 1) > 4.5e-16)) return f;
  }
}

/**
 * `I_x(a, b)` for `b <= 0.1`, `a >= 10` and `(a + b) xc < 1`, from the power series of
 * `1 - I_x(a, b)`, without the cancellation of that difference for a small `b`.
 */
function betaNearOneSmallShape(a: f64, b: f64, xc: f64): f64 {
  // log Gamma(1 + b); the series in zeta(k) keeps the relative precision of a small b
  const c = [
    -0.5772156649015329, 0.8224670334241132, -0.40068563438653143, 0.27058080842778454,
    -0.20738555102867398, 0.1695571769974082, -0.1440498967688461,
  ];
  let logGamma1 = 0;
  for (let k = 6; k >= 0; k--) logGamma1 = (logGamma1 + c[k]) * b;
  if (b >= 0.01) logGamma1 = _lgamma(1 + b);
  // log(Gamma(a + b) / Gamma(a)) from Stirling's formula, where every term is O(b)
  let errorChange = stirlingError(a + b) - stirlingError(a);
  if (b < 1e-5) {
    // The difference would lose the digits of b: use the derivative of the error at the midpoint
    const u = 1 / ((a + b / 2) * (a + b / 2));
    errorChange =
      -b * u * (1 / 12 - u * (1 / 120 - u * (1 / 252 - u * (1 / 240 - u * (1 / 132 - u / 48)))));
  }
  const logRatio = (a - 0.5) * Math.log1p(b / a) + b * (Math.log(a + b) - 1) + errorChange;
  const logLead = b * Math.log(xc) + logRatio - logGamma1;
  let sum = 0;
  let term = 1;
  for (let n = 1; n < 40; n++) {
    term *= ((n - a) * xc) / n;
    sum += term / (b + n);
    if (Math.abs(term) <= 1e-18 * Math.abs(sum)) break;
  }
  return -Math.expm1(logLead) - Math.exp(logLead) * b * sum;
}

/**
 * `I_x(a, b) = exp(e) F` for `a, b > 0` and `0 < x < 1`, as `[e, F]`, where `F` does not underflow.
 * `x` must not be above the mean `a / (a + b)`, except for `b < 1`.
 */
function betaTailParts(a: f64, b: f64, x: f64, xc: f64): [exponent: f64, factor: f64] {
  const n = a + b;
  const delta = betaMeanOffset(a, b, x, xc);
  const exponent =
    -a * logDeficit(delta / a, (x * n) / a) -
    b * logDeficit(-delta / b, (xc * n) / b) +
    stirlingError(n) -
    stirlingError(a) -
    stirlingError(b);
  const scale = Math.sqrt((b / n) * (1 / (2 * Math.PI * a)));
  if (delta > 0) return [exponent, scale * betaFractionAboveMean(a, b, x)];
  if (a > 1e6 && b > 1e6) {
    return [exponent, scale * (a / xc) * betaTailQuadrature(b, x, xc, delta)];
  }
  // The even part of the classical fraction, arranged so that x enters through `delta` where the
  // terms would cancel (A. R. DiDonato, A. H. Morris, ACM TOMS 18, 1992, BFRAC), by Lentz's method.
  const c0 = 1 - delta;
  let c = Infinity;
  let d = (a + 1) / (c0 * a);
  let f = d;
  for (let m = 1; ; m++) {
    const w = m * (b - m) * x;
    const q = a / (a + 2 * m - 1);
    const p = 1 + (m - 1) / a;
    const alpha = p * (p + b / a) * q * q * w * x;
    const beta = m + w / (a + 2 * m - 1) + ((a + m) / (a + 1 + 2 * m)) * (c0 + m * (1 + xc));
    d = 1 / (beta + alpha * d);
    c = beta + alpha / c;
    const step = c * d;
    f *= step;
    if (!(Math.abs(step - 1) > 4.5e-16)) return [exponent, scale * a * f];
  }
}

/**
 * `I_x(a, b)` for `a, b > 0` and `0 < x < 1`, with `xc = 1 - x` given by the caller, so that the
 * upper tail `I_xc(b, a)` has no rounding of `1 - x`.
 */
export function betaTail(a: f64, b: f64, x: f64, xc: f64): f64 {
  // 1 - I_xc(b, a) cancels for a small b, and the fractions are slow next to the end of the range
  if (b <= 0.1 && a >= 10 && (a + b) * xc < 1) return betaNearOneSmallShape(a, b, xc);
  if (a <= 0.1 && b >= 10 && (a + b) * x < 1) return 1 - betaNearOneSmallShape(b, a, x);
  if (betaMeanOffset(a, b, x, xc) > 0 && (b > 0.1 || xc < 1e-8)) return 1 - betaTail(b, a, xc, x);
  const parts = betaTailParts(a, b, x, xc);
  return Math.exp(parts[0]) * parts[1];
}

/** The logarithm of {@link betaTail}; it does not underflow. */
export function logBetaTail(a: f64, b: f64, x: f64, xc: f64): f64 {
  const p = betaTail(a, b, x, xc);
  if (p > 0.5) return Math.log1p(-betaTail(b, a, xc, x));
  if (p > 1e-290) return Math.log(p);
  const parts = betaTailParts(a, b, x, xc);
  return parts[0] + Math.log(parts[1]);
}

/** What a worker kernel needs besides the caller itself when it calls `gammaTailLargeShape`. */
export const GAMMA_TAIL_KERNEL_DEPS = [
  sinPiScalar,
  _lgamma,
  erfcSelfContained,
  logDeficit,
  stirlingError,
  temmeRemainder,
  scaledErfcTail,
  gammaTailFactor,
  gammaTailLargeShape,
];

/** What a worker kernel needs besides the caller itself when it calls `betaTail`. */
export const BETA_TAIL_KERNEL_DEPS = [
  sinPiScalar,
  _lgamma,
  gammaSumErr,
  gammaProdErr,
  logDeficit,
  stirlingError,
  betaMeanOffset,
  betaTailQuadrature,
  betaFractionAboveMean,
  betaNearOneSmallShape,
  betaTailParts,
  betaTail,
];
