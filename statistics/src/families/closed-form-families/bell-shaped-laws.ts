import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { betaDist } from '../beta.js';
import { logNormalDist } from '../log-normal.js';
import { normalDist } from '../normal.js';
import { tDist } from '../student-t.js';
import { withLocScale } from '../family-core/distribution-builder.js';
import {
  log1mexp,
  logBetaincScalar,
  logGammaincScalar,
  normalIlogcdfStd,
  normalLogCdfStd,
  normalLogSfStd,
} from '../family-core/tail-math.js';
import { erfinv } from '../../probability-laws/erfinv-erfcx-dawson.js';
import { gammaSampleRng, normalSampleRng } from '../../probability-laws/gamma-sample.js';
import {
  defineContinuousFamily,
  numericMode,
  requireFinite,
  requirePositive,
  shapeFromRawMoments,
} from '../parametric-families/family-helper.js';
import { type JohnsonType } from '../../matlab-procedures/matrix-and-johnson-draws.js';

const LN_SQRT_2PI = 0.9189385332046728;
const EULER_GAMMA = 0.5772156649015329;
const ZETA_3 = 1.2020569031595942;

/**
 * Hyperbolic secant distribution with the mean `mu` and the standard deviation `sigma`: the
 * density is `sech(pi (x - mu) / (2 sigma)) / (2 sigma)`.
 *
 * Wolfram: `SechDistribution[mu, sigma]`. SciPy `hypsecant(loc, scale)` has the density
 * `sech(z) / pi`, so it is `hyperbolicSecantDist(loc, scale * Math.PI / 2)`.
 *
 * @param mu - Mean (default 0)
 * @param sigma - Standard deviation > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * hyperbolicSecantDist().pdf(0); // 0.5
 * ```
 */
export function hyperbolicSecantDist(mu: number = 0, sigma: number = 1): Distribution {
  const fn = 'hyperbolicSecantDist';
  _noIgnoredOptions(fn, arguments, 2);
  mu = _numberArg(fn, 'mu', mu);
  sigma = _numberArg(fn, 'sigma', sigma);
  requireFinite(fn, 'mu', mu);
  requirePositive(fn, 'sigma', sigma);
  const logTwoOverPi = Math.log(2 / Math.PI);
  const lowerTail = (z: f64): f64 => (2 / Math.PI) * Math.atan(Math.exp(z));
  const logLower = (z: f64): f64 => (z < -30 ? logTwoOverPi + z : Math.log(lowerTail(z)));
  const point = (p: f64): f64 => Math.log(Math.tan((Math.PI / 2) * p));
  const quantile = (p: f64): f64 => (p <= 0.5 ? point(p) : -point(1 - p));
  return defineContinuousFamily(
    {
      support: [-Infinity, Infinity],
      logpdf: (z) => logTwoOverPi - Math.abs(z) - Math.log1p(Math.exp(-2 * Math.abs(z))),
      cdf: lowerTail,
      sf: (z) => lowerTail(-z),
      logcdf: logLower,
      logsf: (z) => logLower(-z),
      quantile,
      isf: (q) => -quantile(q),
      mean: 0,
      variance: (Math.PI * Math.PI) / 4,
      skewness: 0,
      kurtosis: 2,
      mode: 0,
      entropy: () => Math.log(2 * Math.PI),
      mgf: (t) => (Math.abs(t) < 1 ? 1 / Math.cos((Math.PI * t) / 2) : Infinity),
    },
    mu,
    (2 * sigma) / Math.PI
  );
}

/**
 * Asymmetric Laplace distribution with the density proportional to `exp(-kappa x)` for `x >= 0` and
 * `exp(x / kappa)` for `x < 0`. SciPy: `laplace_asymmetric(kappa, loc, scale)`.
 *
 * @param kappa - Asymmetry > 0; 1 gives the Laplace law
 * @param loc - Mode (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * asymmetricLaplaceDist(2).cdf(0); // 0.8
 * ```
 */
export function asymmetricLaplaceDist(
  kappa: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'asymmetricLaplaceDist';
  _noIgnoredOptions(fn, arguments, 3);
  kappa = _numberArg(fn, 'kappa', kappa);
  loc = _numberArg(fn, 'loc', loc);
  scale = _numberArg(fn, 'scale', scale);
  requirePositive(fn, 'kappa', kappa);
  requireFinite(fn, 'loc', loc);
  requirePositive(fn, 'scale', scale);
  const k2 = kappa * kappa;
  const leftMass = k2 / (1 + k2);
  const rightMass = 1 / (1 + k2);
  const logLeft = Math.log(leftMass);
  const logRight = Math.log(rightMass);
  const logcdf = (x: f64): f64 =>
    x < 0 ? logLeft + x / kappa : Math.log1p(-rightMass * Math.exp(-kappa * x));
  const logsf = (x: f64): f64 =>
    x >= 0 ? logRight - kappa * x : Math.log1p(-leftMass * Math.exp(x / kappa));
  const lowerPoint = (p: f64): f64 => kappa * Math.log(p / leftMass);
  const upperPoint = (q: f64): f64 => -Math.log(q / rightMass) / kappa;
  return defineContinuousFamily(
    {
      support: [-Infinity, Infinity],
      logpdf: (x) => -Math.log(kappa + 1 / kappa) + (x < 0 ? x / kappa : -kappa * x),
      cdf: (x) => Math.exp(logcdf(x)),
      sf: (x) => Math.exp(logsf(x)),
      logcdf,
      logsf,
      quantile: (p) => (p < leftMass ? lowerPoint(p) : upperPoint(1 - p)),
      isf: (q) => (q <= rightMass ? upperPoint(q) : lowerPoint(1 - q)),
      mean: 1 / kappa - kappa,
      variance: 1 / k2 + k2,
      skewness: (2 * (1 - k2 ** 3)) / (1 + k2 * k2) ** 1.5,
      kurtosis: (6 * (1 + k2 ** 4)) / (1 + k2 * k2) ** 2,
      mode: 0,
      entropy: () => 1 + Math.log(kappa + 1 / kappa),
    },
    loc,
    scale
  );
}

/**
 * Moyal distribution with the density `exp(-(z + e^-z) / 2) / sqrt(2 pi)`; `e^-z` is a chi-squared
 * variable with 1 degree of freedom. SciPy: `moyal(loc, scale)`; Wolfram:
 * `MoyalDistribution[mu, sigma]`.
 *
 * @param mu - Mode (default 0)
 * @param sigma - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * moyalDist().cdf(0); // 0.31731...
 * ```
 */
export function moyalDist(mu: number = 0, sigma: number = 1): Distribution {
  const fn = 'moyalDist';
  _noIgnoredOptions(fn, arguments, 2);
  mu = _numberArg(fn, 'mu', mu);
  sigma = _numberArg(fn, 'sigma', sigma);
  requireFinite(fn, 'mu', mu);
  requirePositive(fn, 'sigma', sigma);
  const logcdf = (z: f64): f64 => Math.LN2 + normalLogCdfStd(-Math.exp(-z / 2));
  // erf(w) is 2 w / sqrt(pi) to double precision for z > 80.
  const logsf = (z: f64): f64 =>
    z > 80 ? Math.LN2 - LN_SQRT_2PI - z / 2 : logGammaincScalar(0.5, Math.exp(-z) / 2);
  const fromZ = (y: f64): f64 => -2 * Math.log(Math.abs(y));
  return defineContinuousFamily(
    {
      support: [-Infinity, Infinity],
      logpdf: (z) => -LN_SQRT_2PI - 0.5 * (z + Math.exp(-z)),
      cdf: (z) => Math.exp(logcdf(z)),
      sf: (z) => Math.exp(logsf(z)),
      logcdf,
      logsf,
      quantile: (p) => fromZ(normalIlogcdfStd(Math.log(p) - Math.LN2)),
      isf: (q) => fromZ(Math.SQRT2 * erfinv(q)),
      mean: Math.LN2 + EULER_GAMMA,
      variance: (Math.PI * Math.PI) / 2,
      skewness: (28 * Math.SQRT2 * ZETA_3) / Math.PI ** 3,
      kurtosis: 4,
      mode: 0,
      entropy: () => LN_SQRT_2PI + (Math.LN2 + EULER_GAMMA + 1) / 2,
      mgf: (t) => (t < 0.5 ? Math.exp(-t * Math.LN2 + _lgamma(0.5 - t) - _lgamma(0.5)) : Infinity),
      draw: (rng) => fromZ(normalSampleRng(rng)),
    },
    mu,
    sigma
  );
}

/**
 * Member of the Johnson system: `x = mu + sigma g((Z - gamma) / delta)` for a standard normal `Z`,
 * where `g(u)` is `1 / (1 + e^-u)` for `'SB'` (bounded), `sinh(u)` for `'SU'` (unbounded), `e^u` for
 * `'SL'` (lognormal) and `u` for `'SN'` (normal).
 *
 * Wolfram: `JohnsonDistribution[type, gamma, delta, mu, sigma]`; SciPy: `johnsonsb(a, b, loc, scale)`
 * is `johnsonDist('SB', a, b, loc, scale)` and `johnsonsu` is the type `'SU'`.
 *
 * @param type - `'SB'`, `'SU'`, `'SL'` or `'SN'`
 * @param gamma - First shape
 * @param delta - Second shape > 0
 * @param mu - Location (default 0)
 * @param sigma - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * johnsonDist('SU', 0, 1).cdf(Math.sinh(1)); // 0.84134...
 * ```
 */
export function johnsonDist(
  type: JohnsonType,
  gamma: number,
  delta: number,
  mu: number = 0,
  sigma: number = 1
): Distribution {
  const fn = 'johnsonDist';
  _noIgnoredOptions(fn, arguments, 5);
  gamma = _numberArg(fn, 'gamma', gamma);
  delta = _numberArg(fn, 'delta', delta);
  mu = _numberArg(fn, 'mu', mu);
  sigma = _numberArg(fn, 'sigma', sigma);
  requireFinite(fn, 'gamma', gamma);
  requirePositive(fn, 'delta', delta);
  requireFinite(fn, 'mu', mu);
  requirePositive(fn, 'sigma', sigma);
  if (type === 'SN') return normalDist(mu - (sigma * gamma) / delta, sigma / delta);
  if (type === 'SL') return withLocScale(logNormalDist(-gamma / delta, 1 / delta), mu, sigma);
  if (type !== 'SB' && type !== 'SU') {
    throw new RangeError(`${fn}: type must be 'SB', 'SU', 'SL' or 'SN' (got ${String(type)})`);
  }
  const bounded = type === 'SB';
  const toU = bounded ? (x: f64): f64 => Math.log(x) - Math.log1p(-x) : Math.asinh;
  const fromU = bounded ? (u: f64): f64 => 1 / (1 + Math.exp(-u)) : Math.sinh;
  /** `ln(du/dx)`. */
  const logSlope = bounded
    ? (x: f64): f64 => -Math.log(x) - Math.log1p(-x)
    : (x: f64): f64 => -Math.log(Math.hypot(1, x));
  const toZ = (x: f64): f64 => gamma + delta * toU(x);
  const fromZ = (z: f64): f64 => fromU((z - gamma) / delta);
  const logpdf = (x: f64): f64 => {
    if (bounded && (x === 0 || x === 1)) return -Infinity;
    const z = toZ(x);
    return Math.log(delta) - LN_SQRT_2PI - 0.5 * z * z + logSlope(x);
  };
  const logcdf = (x: f64): f64 => normalLogCdfStd(toZ(x));
  const logsf = (x: f64): f64 => normalLogSfStd(toZ(x));
  let moments = {};
  if (!bounded) {
    const w = Math.exp(1 / (delta * delta));
    const w1 = Math.expm1(1 / (delta * delta));
    const ratio = gamma / delta;
    const variance = 0.5 * w1 * (w * Math.cosh(2 * ratio) + 1);
    const third =
      -0.25 * Math.sqrt(w) * w1 ** 2 * (w * (w + 2) * Math.sinh(3 * ratio) + 3 * Math.sinh(ratio));
    const fourth =
      0.125 *
      w1 ** 2 *
      (w ** 2 * (w ** 4 + 2 * w ** 3 + 3 * w ** 2 - 3) * Math.cosh(4 * ratio) +
        4 * w ** 2 * (w + 2) * Math.cosh(2 * ratio) +
        3 * (2 * w + 1));
    moments = {
      mean: -Math.sqrt(w) * Math.sinh(ratio),
      variance,
      skewness: third / variance ** 1.5,
      kurtosis: fourth / variance ** 2 - 3,
    };
  }
  return defineContinuousFamily(
    {
      support: bounded ? [0, 1] : [-Infinity, Infinity],
      logpdf,
      cdf: (x) => Math.exp(logcdf(x)),
      sf: (x) => Math.exp(logsf(x)),
      logcdf,
      logsf,
      quantile: (p) => fromZ(normalIlogcdfStd(Math.log(p))),
      isf: (q) => fromZ(-normalIlogcdfStd(Math.log(q))),
      ...moments,
      mode: numericMode(logpdf, fromZ(-6), fromZ(6)),
      draw: (rng) => fromZ(normalSampleRng(rng)),
    },
    mu,
    sigma
  );
}

/**
 * Skew t distribution of Jones and Faddy: the law of `(2B - 1) sqrt(a + b) / (2 sqrt(B (1 - B)))`
 * for a beta variable `B` with the shapes `a` and `b`. SciPy: `jf_skew_t(a, b, loc, scale)`.
 * `a = b` gives Student t with `2a` degrees of freedom.
 *
 * @param a - Shape > 0 of the upper tail
 * @param b - Shape > 0 of the lower tail; moments of the order `n < 2 min(a, b)` exist
 * @param loc - Location (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * jonesFaddySkewTDist(2, 2).cdf(0); // 0.5
 * ```
 */
export function jonesFaddySkewTDist(
  a: number,
  b: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'jonesFaddySkewTDist';
  _noIgnoredOptions(fn, arguments, 4);
  a = _numberArg(fn, 'a', a);
  b = _numberArg(fn, 'b', b);
  loc = _numberArg(fn, 'loc', loc);
  scale = _numberArg(fn, 'scale', scale);
  requirePositive(fn, 'a', a);
  requirePositive(fn, 'b', b);
  requireFinite(fn, 'loc', loc);
  requirePositive(fn, 'scale', scale);
  if (a === b) return withLocScale(tDist(2 * a), loc, scale);
  const sum = a + b;
  const root = Math.sqrt(sum);
  /** `(1 - |x| / r) / 2` with `r = sqrt(a + b + x^2)`, without cancellation. */
  const smallPart = (x: f64): f64 => {
    const r = Math.hypot(root, x);
    return sum / (2 * r * (r + Math.abs(x)));
  };
  const logB = _lgamma(a) + _lgamma(b) - _lgamma(sum);
  const logNorm = (sum - 1) * Math.LN2 + logB + 0.5 * Math.log(sum);
  const base = betaDist(a, b);
  const mirrored = betaDist(b, a);
  const logcdf = (x: f64): f64 =>
    x < 0 ? logBetaincScalar(smallPart(x), a, b) : Math.log1p(-mirrored.cdf(smallPart(x)));
  const logsf = (x: f64): f64 =>
    x > 0 ? logBetaincScalar(smallPart(x), b, a) : Math.log1p(-base.cdf(smallPart(x)));
  /** Point from the beta variable `y` (at most 1/2) of the near tail. */
  const fromY = (y: f64): f64 => -(root * (1 - 2 * y)) / (2 * Math.sqrt(y * (1 - y)));
  const atZero = base.cdf(0.5);
  const quantile = (p: f64): f64 =>
    p <= atZero ? fromY(base.quantile(p)) : -fromY(mirrored.isf(p));
  const isf = (q: f64): f64 =>
    q >= 1 - atZero ? fromY(base.isf(q)) : -fromY(mirrored.quantile(q));
  const limit = 2 * Math.min(a, b);
  /** `E[T^n] = (a + b)^(n/2) 2^-n sum_i (-1)^i C(n, i) B(a + n/2 - i, b - n/2 + i) / B(a, b)`. */
  const raw = (n: number): f64 => {
    if (!(n < limit))
      return n % 2 === 0
        ? Infinity
        : 2 * a === n && 2 * b === n
          ? NaN
          : a < b
            ? Infinity
            : -Infinity;
    let total = 0;
    let choose = 1;
    for (let i = 0; i <= n; i++) {
      const [u, v] = [a + n / 2 - i, b - n / 2 + i];
      total +=
        (i % 2 === 0 ? 1 : -1) * choose * Math.exp(_lgamma(u) + _lgamma(v) - _lgamma(sum) - logB);
      choose = (choose * (n - i)) / (i + 1);
    }
    return Math.pow(root / 2, n) * total;
  };
  const shape = shapeFromRawMoments((n) => (n < limit ? raw(n) : NaN));
  return defineContinuousFamily(
    {
      support: [-Infinity, Infinity],
      logpdf: (x) => {
        const small = Math.log(2 * smallPart(x));
        const large = Math.log1p(Math.abs(x) / Math.hypot(root, x));
        const [plus, minus] = x >= 0 ? [large, small] : [small, large];
        return (a + 0.5) * plus + (b + 0.5) * minus - logNorm;
      },
      cdf: (x) => Math.exp(logcdf(x)),
      sf: (x) => Math.exp(logsf(x)),
      logcdf,
      logsf,
      quantile,
      isf,
      mean: limit > 1 ? shape.mean : NaN,
      variance: limit > 2 ? shape.variance : limit > 1 ? Infinity : NaN,
      skewness: shape.skewness,
      kurtosis: shape.kurtosis,
      mode: ((a - b) * root) / Math.sqrt((2 * a + 1) * (2 * b + 1)),
      draw: (rng) => {
        const [g, h] = [gammaSampleRng(a, rng), gammaSampleRng(b, rng)];
        return (root * (g - h)) / (2 * Math.sqrt(g * h));
      },
    },
    loc,
    scale
  );
}

/**
 * Power-normal distribution with the survival function `Phi(-x)^c`: the smallest of `c` independent
 * standard normal variables for an integer `c`. SciPy: `powernorm(c, loc, scale)`.
 *
 * @param c - Power > 0
 * @param loc - Location (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * powerNormalDist(2).sf(0); // 0.25
 * ```
 */
export function powerNormalDist(c: number, loc: number = 0, scale: number = 1): Distribution {
  const fn = 'powerNormalDist';
  _noIgnoredOptions(fn, arguments, 3);
  c = _numberArg(fn, 'c', c);
  loc = _numberArg(fn, 'loc', loc);
  scale = _numberArg(fn, 'scale', scale);
  requirePositive(fn, 'c', c);
  requireFinite(fn, 'loc', loc);
  requirePositive(fn, 'scale', scale);
  const logsf = (x: f64): f64 => c * normalLogSfStd(x);
  const logpdf = (x: f64): f64 =>
    Math.log(c) - LN_SQRT_2PI - 0.5 * x * x + (c - 1) * normalLogSfStd(x);
  const quantile = (p: f64): f64 => -normalIlogcdfStd(Math.log1p(-p) / c);
  const isf = (q: f64): f64 => -normalIlogcdfStd(Math.log(q) / c);
  return defineContinuousFamily(
    {
      support: [-Infinity, Infinity],
      logpdf,
      cdf: (x) => -Math.expm1(logsf(x)),
      sf: (x) => Math.exp(logsf(x)),
      logcdf: (x) => log1mexp(-logsf(x)),
      logsf,
      quantile,
      isf,
      mode: numericMode(logpdf, quantile(1e-3), isf(1e-3)),
    },
    loc,
    scale
  );
}

/**
 * Power-lognormal distribution with the survival function `Phi(-ln(x) / s)^c` on `[0, Infinity)`.
 * SciPy: `powerlognorm(c, s, loc, scale)`.
 *
 * @param c - Power > 0
 * @param s - Shape > 0, the standard deviation of the logarithm for `c = 1`
 * @param loc - Location (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * powerLogNormalDist(2, 0.5).sf(1); // 0.25
 * ```
 */
export function powerLogNormalDist(
  c: number,
  s: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'powerLogNormalDist';
  _noIgnoredOptions(fn, arguments, 4);
  c = _numberArg(fn, 'c', c);
  s = _numberArg(fn, 's', s);
  loc = _numberArg(fn, 'loc', loc);
  scale = _numberArg(fn, 'scale', scale);
  requirePositive(fn, 'c', c);
  requirePositive(fn, 's', s);
  requireFinite(fn, 'loc', loc);
  requirePositive(fn, 'scale', scale);
  const logsf = (x: f64): f64 => c * normalLogSfStd(Math.log(x) / s);
  const logpdf = (x: f64): f64 => {
    if (x === 0) return -Infinity;
    const z = Math.log(x) / s;
    return Math.log(c / s) - Math.log(x) - LN_SQRT_2PI - 0.5 * z * z + (c - 1) * normalLogSfStd(z);
  };
  const quantile = (p: f64): f64 => Math.exp(-s * normalIlogcdfStd(Math.log1p(-p) / c));
  const isf = (q: f64): f64 => Math.exp(-s * normalIlogcdfStd(Math.log(q) / c));
  return defineContinuousFamily(
    {
      support: [0, Infinity],
      logpdf,
      cdf: (x) => -Math.expm1(logsf(x)),
      sf: (x) => Math.exp(logsf(x)),
      logcdf: (x) => log1mexp(-logsf(x)),
      logsf,
      quantile,
      isf,
      // The mode is far below the median for a large s, so the search runs in ln(x).
      mode: Math.exp(
        numericMode((u) => logpdf(Math.exp(u)), Math.log(quantile(1e-12)), Math.log(isf(1e-3)))
      ),
    },
    loc,
    scale
  );
}

/**
 * Tsallis q-Gaussian distribution with the density proportional to
 * `(1 - (1 - q) / (3 - q) z^2)^(1 / (1 - q))` for `z = (x - mu) / beta`.
 * Wolfram: `TsallisQGaussianDistribution[mu, beta, q]`.
 *
 * `q = 1` is the normal law with the standard deviation `beta` and `q = 2` the Cauchy law with the
 * scale `beta`; in between and up to 3 it is a scaled Student t law with `(3 - q) / (q - 1)` degrees
 * of freedom. For `q < 1` it is a symmetric beta law on `|z| <= sqrt((3 - q) / (1 - q))`.
 *
 * @param mu - Mean (default 0)
 * @param beta - Scale > 0 (default 1)
 * @param q - Deformation, below 3 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * tsallisQGaussianDist(0, 1, 2).pdf(0); // 1 / pi
 * ```
 */
export function tsallisQGaussianDist(
  mu: number = 0,
  beta: number = 1,
  q: number = 1
): Distribution {
  const fn = 'tsallisQGaussianDist';
  _noIgnoredOptions(fn, arguments, 3);
  mu = _numberArg(fn, 'mu', mu);
  beta = _numberArg(fn, 'beta', beta);
  q = _numberArg(fn, 'q', q);
  requireFinite(fn, 'mu', mu);
  requirePositive(fn, 'beta', beta);
  requireFinite(fn, 'q', q);
  if (!(q < 3)) throw new RangeError(`${fn}: q must be below 3`);
  if (q === 1) return normalDist(mu, beta);
  if (q > 1) return withLocScale(tDist((3 - q) / (q - 1)), mu, beta);
  const shape = 1 + 1 / (1 - q);
  const radius = beta * Math.sqrt((3 - q) / (1 - q));
  return withLocScale(betaDist(shape, shape), mu - radius, 2 * radius);
}
