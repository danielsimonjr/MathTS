import { _lgamma, digammaScalar } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { gammaDist } from '../gamma.js';
import { erfinv } from '../../probability-laws/erfinv-erfcx-dawson.js';
import { gammaSampleRng, normalSampleRng } from '../../probability-laws/gamma-sample.js';
import {
  log1mexp,
  logGammaincScalar,
  logGammaincpScalar,
  normalIlogcdfStd,
  normalLogCdfStd,
} from '../family-core/tail-math.js';
import {
  defineContinuousFamily,
  requireFinite,
  requirePositive,
  shapeFromRawMoments,
} from '../parametric-families/family-helper.js';
import { generalizedParetoDist } from '../parametric-families/extreme-value-families.js';
import { reflectedLaw } from './reflected-law.js';

const EULER_GAMMA = 0.5772156649015329;
const LN_SQRT_2PI = 0.9189385332046728;

/** `ln erf(z)` for `z > 0`, accurate for a small `z`. */
const logErf = (z: f64): f64 => logGammaincScalar(0.5, z * z);

/** Beta function of positive arguments. */
const beta = (a: f64, b: f64): f64 => Math.exp(_lgamma(a) + _lgamma(b) - _lgamma(a + b));

/**
 * Levy distribution: `mu + sigma / Z^2` for a standard normal `Z`, on `[mu, Infinity)`.
 *
 * SciPy: `levy(loc=mu, scale=sigma)`; Wolfram: `LevyDistribution[mu, sigma]`. The mean and the
 * variance are infinite.
 *
 * @param mu - Lower end of the support (default 0)
 * @param sigma - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * levyDist().cdf(1); // 0.31731...
 * ```
 */
export function levyDist(mu: number = 0, sigma: number = 1): Distribution {
  const fn = 'levyDist';
  _noIgnoredOptions(fn, arguments, 2);
  mu = _numberArg(fn, 'mu', mu);
  sigma = _numberArg(fn, 'sigma', sigma);
  requireFinite(fn, 'mu', mu);
  requirePositive(fn, 'sigma', sigma);
  const logcdf = (x: f64): f64 => Math.LN2 + normalLogCdfStd(-1 / Math.sqrt(x));
  const logsf = (x: f64): f64 => logErf(Math.SQRT1_2 / Math.sqrt(x));
  const fromZ = (z: f64): f64 => 1 / (z * z);
  return defineContinuousFamily(
    {
      support: [0, Infinity],
      logpdf: (x) => (x === 0 ? -Infinity : -LN_SQRT_2PI - 1.5 * Math.log(x) - 0.5 / x),
      cdf: (x) => Math.exp(logcdf(x)),
      sf: (x) => Math.exp(logsf(x)),
      logcdf,
      logsf,
      quantile: (p) => fromZ(normalIlogcdfStd(Math.log(p) - Math.LN2)),
      isf: (q) => fromZ(Math.SQRT2 * erfinv(q)),
      mean: Infinity,
      variance: Infinity,
      skewness: NaN,
      kurtosis: NaN,
      mode: 1 / 3,
      entropy: () => (1 + 3 * EULER_GAMMA + Math.log(16 * Math.PI)) / 2,
      rawMoment: () => Infinity,
      draw: (rng) => fromZ(normalSampleRng(rng)),
    },
    mu,
    sigma
  );
}

/**
 * Left-skewed Levy distribution: the law of `mu - sigma / Z^2` for a standard normal `Z`, on
 * `(-Infinity, mu]`. SciPy: `levy_l(loc=mu, scale=sigma)`.
 *
 * @param mu - Upper end of the support (default 0)
 * @param sigma - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * leftSkewedLevyDist().sf(-1); // 0.31731...
 * ```
 */
export function leftSkewedLevyDist(mu: number = 0, sigma: number = 1): Distribution {
  const fn = 'leftSkewedLevyDist';
  _noIgnoredOptions(fn, arguments, 2);
  mu = _numberArg(fn, 'mu', mu);
  sigma = _numberArg(fn, 'sigma', sigma);
  requireFinite(fn, 'mu', mu);
  requirePositive(fn, 'sigma', sigma);
  return reflectedLaw(levyDist()).withLocScale(mu, sigma);
}

/**
 * Lomax (Pareto type II) distribution with the survival function `(1 + x / scale)^-c` on
 * `[0, Infinity)`.
 *
 * SciPy: `lomax(c, scale=scale)`; Wolfram: `ParetoDistribution[scale, c, 0]`. It is the
 * generalized Pareto law with the shape `1 / c` and the scale `scale / c`.
 *
 * @param c - Shape > 0
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * lomaxDist(2).sf(1); // 0.25
 * ```
 */
export function lomaxDist(c: number, scale: number = 1): Distribution {
  const fn = 'lomaxDist';
  _noIgnoredOptions(fn, arguments, 2);
  c = _numberArg(fn, 'c', c);
  scale = _numberArg(fn, 'scale', scale);
  requirePositive(fn, 'c', c);
  requirePositive(fn, 'scale', scale);
  return generalizedParetoDist(1 / c, 0, scale / c);
}

/**
 * Log-Laplace distribution: `scale * exp(L)` for a Laplace variable `L` of the rate `c`. The
 * density is `c/2 x^(c-1)` below 1 and `c/2 x^(-c-1)` above 1 (for the scale 1).
 * SciPy: `loglaplace(c, scale=scale)`.
 *
 * @param c - Shape > 0; moments of the order `n < c` exist
 * @param scale - Scale > 0, the median (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * logLaplaceDist(2).cdf(1); // 0.5
 * ```
 */
export function logLaplaceDist(c: number, scale: number = 1): Distribution {
  const fn = 'logLaplaceDist';
  _noIgnoredOptions(fn, arguments, 2);
  c = _numberArg(fn, 'c', c);
  scale = _numberArg(fn, 'scale', scale);
  requirePositive(fn, 'c', c);
  requirePositive(fn, 'scale', scale);
  const raw = (n: number): f64 => (n < c ? (c * c) / ((c - n) * (c + n)) : Infinity);
  const logHalf = -Math.LN2;
  /** `ln` of the tail on the far side of the median, at the distance `u = |ln x|`. */
  const farTail = (u: f64): f64 => logHalf - c * u;
  const logcdf = (x: f64): f64 => {
    const u = Math.log(x);
    return u <= 0 ? farTail(-u) : Math.log1p(-0.5 * Math.exp(-c * u));
  };
  const logsf = (x: f64): f64 => {
    const u = Math.log(x);
    return u >= 0 ? farTail(u) : Math.log1p(-0.5 * Math.exp(c * u));
  };
  return defineContinuousFamily(
    {
      support: [0, Infinity],
      logpdf: (x) =>
        Math.log(c / 2) + (x < 1 ? c - 1 : -c - 1) * (c === 1 && x < 1 ? 0 : Math.log(x)),
      cdf: (x) => Math.exp(logcdf(x)),
      sf: (x) => Math.exp(logsf(x)),
      logcdf,
      logsf,
      quantile: (p) => (p <= 0.5 ? Math.pow(2 * p, 1 / c) : Math.pow(2 * (1 - p), -1 / c)),
      isf: (q) => (q <= 0.5 ? Math.pow(2 * q, -1 / c) : Math.pow(2 * (1 - q), 1 / c)),
      ...shapeFromRawMoments(raw),
      mean: raw(1),
      variance: c > 2 ? (c * c * (2 * c * c + 1)) / ((c * c - 4) * (c * c - 1) ** 2) : Infinity,
      mode: c > 1 ? 1 : 0,
      entropy: () => Math.log(2 / c) + 1,
      rawMoment: raw,
    },
    0,
    scale
  );
}

/**
 * Log-gamma distribution of Wolfram, `LogGammaDistribution[alpha, beta, mu]`: the law of
 * `mu + exp(G) - 1` for a gamma variable `G` with the shape `alpha` and the scale `beta`, on
 * `[mu, Infinity)`.
 *
 * SciPy `loggamma(c)` is a different law, that of `ln(G)` for a gamma variable `G` of the shape
 * `c`; see {@link logOfGammaDist}.
 *
 * @param alpha - Shape > 0
 * @param beta - Scale > 0 of the gamma variable; moments of the order `n < 1 / beta` exist
 * @param mu - Lower end of the support (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * logGammaDist(1, 0.25).sf(1); // 2^-4 = 0.0625
 * ```
 */
export function logGammaDist(alpha: number, beta: number, mu: number = 0): Distribution {
  const fn = 'logGammaDist';
  _noIgnoredOptions(fn, arguments, 3);
  alpha = _numberArg(fn, 'alpha', alpha);
  beta = _numberArg(fn, 'beta', beta);
  mu = _numberArg(fn, 'mu', mu);
  requirePositive(fn, 'alpha', alpha);
  requirePositive(fn, 'beta', beta);
  requireFinite(fn, 'mu', mu);
  const base = gammaDist(alpha, { scale: beta });
  const aboutMinusOne = (n: number): f64 =>
    n * beta < 1 ? Math.exp(-alpha * Math.log1p(-n * beta)) : Infinity;
  const { mean, variance, skewness, kurtosis } = shapeFromRawMoments(aboutMinusOne);
  return defineContinuousFamily(
    {
      support: [0, Infinity],
      logpdf: (x) => base.logpdf(Math.log1p(x)) - Math.log1p(x),
      cdf: (x) => base.cdf(Math.log1p(x)),
      sf: (x) => base.sf(Math.log1p(x)),
      logcdf: (x) => logGammaincScalar(alpha, Math.log1p(x) / beta),
      logsf: (x) => logGammaincpScalar(alpha, Math.log1p(x) / beta),
      quantile: (p) => Math.expm1(base.quantile(p)),
      isf: (q) => Math.expm1(base.isf(q)),
      mean: mean - 1,
      variance: 2 * beta < 1 ? variance : Infinity,
      skewness,
      kurtosis,
      mode: alpha > 1 ? Math.expm1((alpha - 1) / (1 + 1 / beta)) : 0,
      entropy: () => base.entropy() + alpha * beta,
      draw: (rng) => Math.expm1(beta * gammaSampleRng(alpha, rng)),
    },
    mu
  );
}

/**
 * Law of the logarithm of a gamma variable, SciPy `loggamma(c, loc, scale)`: the density is
 * `exp(c x - e^x) / Gamma(c)` on the real line, and the law is skewed to the left.
 *
 * @param c - Shape > 0 of the gamma variable
 * @param loc - Location (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * logOfGammaDist(1).sf(0); // exp(-1)
 * ```
 */
export function logOfGammaDist(c: number, loc: number = 0, scale: number = 1): Distribution {
  const fn = 'logOfGammaDist';
  _noIgnoredOptions(fn, arguments, 3);
  c = _numberArg(fn, 'c', c);
  loc = _numberArg(fn, 'loc', loc);
  scale = _numberArg(fn, 'scale', scale);
  requirePositive(fn, 'c', c);
  requireFinite(fn, 'loc', loc);
  requirePositive(fn, 'scale', scale);
  const logGammaC = _lgamma(c);
  // P(c, y) is y^c / Gamma(c + 1) times a factor that is 1 to double precision for a tiny y.
  const logcdf = (x: f64): f64 =>
    x < -40 - Math.log1p(c) ? c * x - _lgamma(c + 1) : logGammaincScalar(c, Math.exp(x));
  const logsf = (x: f64): f64 => (x > 700 ? -Infinity : logGammaincpScalar(c, Math.exp(x)));
  const [k1, k2, k3, k4] = [0, 1, 2, 3].map((order) => polygammaAt(order, c));
  return defineContinuousFamily(
    {
      support: [-Infinity, Infinity],
      logpdf: (x) => c * x - Math.exp(x) - logGammaC,
      cdf: (x) => Math.exp(logcdf(x)),
      sf: (x) => Math.exp(logsf(x)),
      logcdf,
      logsf,
      bracket: [k1 - Math.sqrt(k2), k1 + Math.sqrt(k2)],
      mean: k1,
      variance: k2,
      skewness: k3 / k2 ** 1.5,
      kurtosis: k4 / (k2 * k2),
      mode: Math.log(c),
      entropy: () => logGammaC - c * k1 + c,
      // The boost `Gamma(c) = Gamma(c + 1) U^(1/c)`, in logs, has no underflow for a small c.
      draw: (rng) =>
        c < 1
          ? Math.log(gammaSampleRng(c + 1, rng)) + Math.log1p(-rng()) / c
          : Math.log(gammaSampleRng(c, rng)),
    },
    loc,
    scale
  );
}

/** Polygamma function of the order `n` (0 to 3) at `x > 0`: recurrence, then the asymptotic series. */
export function polygammaAt(n: number, x: f64): f64 {
  // B_2k for k = 1..8.
  const bernoulli = [1 / 6, -1 / 30, 1 / 42, -1 / 30, 5 / 66, -691 / 2730, 7 / 6, -3617 / 510];
  const sign = n % 2 === 0 ? -1 : 1;
  const factorial = [1, 1, 2, 6][n];
  let shift = 0;
  let y = x;
  while (y < 16) {
    shift += n === 0 ? 1 / y : factorial / y ** (n + 1);
    y += 1;
  }
  let series = 0;
  // Term k is B_2k (2k + n - 1)! / ((2k)! y^(2k + n)).
  for (let k = bernoulli.length; k >= 1; k--) {
    let ratio = 1;
    if (n === 0) ratio = 1 / (2 * k);
    else for (let j = 1; j < n; j++) ratio *= 2 * k + j;
    series += (bernoulli[k - 1] * ratio) / y ** (2 * k + n);
  }
  if (n === 0) return Math.log(y) - 0.5 / y - series - shift;
  const lead = [0, 1, 1, 2][n] / y ** n + factorial / (2 * y ** (n + 1));
  return sign * (lead + series + shift);
}

/**
 * Mielke beta-kappa distribution with the distribution function `x^k / (1 + x^s)^(k/s)` on
 * `[0, Infinity)`. SciPy: `mielke(k, s, scale=scale)`. It is the Dagum (Burr type III) law with
 * the shapes `p = k / s` and `a = s`.
 *
 * @param k - Shape > 0 at the lower end
 * @param s - Shape > 0 of the upper tail; moments of the order `n < s` exist
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * mielkeDist(2, 2).cdf(1); // 0.5
 * ```
 */
export function mielkeDist(k: number, s: number, scale: number = 1): Distribution {
  const fn = 'mielkeDist';
  _noIgnoredOptions(fn, arguments, 3);
  k = _numberArg(fn, 'k', k);
  s = _numberArg(fn, 's', s);
  scale = _numberArg(fn, 'scale', scale);
  requirePositive(fn, 'k', k);
  requirePositive(fn, 's', s);
  requirePositive(fn, 'scale', scale);
  const ratio = k / s;
  const logcdf = (x: f64): f64 => -ratio * log1pExp(-s * Math.log(x));
  const raw = (n: number): f64 => (n < s ? ratio * beta((k + n) / s, 1 - n / s) : Infinity);
  /** `x` where the log distribution function is `logp`. */
  const invert = (logp: f64): f64 => Math.exp(-logExpm1(-logp / ratio) / s);
  return defineContinuousFamily(
    {
      support: [0, Infinity],
      logpdf: (x) =>
        Math.log(k) +
        (k === 1 ? 0 : (k - 1) * Math.log(x)) -
        (1 + ratio) * log1pExp(s * Math.log(x)),
      cdf: (x) => Math.exp(logcdf(x)),
      sf: (x) => -Math.expm1(logcdf(x)),
      logcdf,
      logsf: (x) => log1mexp(-logcdf(x)),
      quantile: (p) => invert(Math.log(p)),
      isf: (q) => invert(Math.log1p(-q)),
      ...shapeFromRawMoments(raw),
      mean: raw(1),
      variance: s > 2 ? raw(2) - raw(1) ** 2 : Infinity,
      mode: k > 1 ? Math.pow((k - 1) / (s + 1), 1 / s) : 0,
      entropy: () => {
        // x^s / (1 + x^s) has a Beta(ratio, 1) law; w is -E ln(1 - B).
        const w = digammaScalar(ratio + 1) + EULER_GAMMA;
        return (1 + ratio) * w - Math.log(k) - ((k - 1) / s) * (w - 1 / ratio);
      },
      rawMoment: raw,
    },
    0,
    scale
  );
}

/** `ln(1 + e^u)`. */
export const log1pExp = (u: f64): f64 =>
  u > 0 ? u + Math.log1p(Math.exp(-u)) : Math.log1p(Math.exp(u));

/** `ln(e^u - 1)` for `u > 0`. */
export const logExpm1 = (u: f64): f64 =>
  u > 1 ? u + Math.log1p(-Math.exp(-u)) : Math.log(Math.expm1(u));

/**
 * Three-parameter kappa distribution with the distribution function `x / (a + x^a)^(1/a)` on
 * `[0, Infinity)`. SciPy: `kappa3(a, scale=scale)`.
 *
 * @param a - Shape > 0; moments of the order `n < a` exist
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * kappa3Dist(1).cdf(1); // 0.5
 * ```
 */
export function kappa3Dist(a: number, scale: number = 1): Distribution {
  const fn = 'kappa3Dist';
  _noIgnoredOptions(fn, arguments, 2);
  a = _numberArg(fn, 'a', a);
  scale = _numberArg(fn, 'scale', scale);
  requirePositive(fn, 'a', a);
  requirePositive(fn, 'scale', scale);
  const logA = Math.log(a);
  const logcdf = (x: f64): f64 => -log1pExp(logA - a * Math.log(x)) / a;
  const raw = (n: number): f64 =>
    n < a ? Math.pow(a, n / a - 1) * beta((n + 1) / a, 1 - n / a) : Infinity;
  const invert = (logp: f64): f64 => Math.exp((logA - logExpm1(-a * logp)) / a);
  return defineContinuousFamily(
    {
      support: [0, Infinity],
      logpdf: (x) => -logA / a - (1 + 1 / a) * log1pExp(a * Math.log(x) - logA),
      cdf: (x) => Math.exp(logcdf(x)),
      sf: (x) => -Math.expm1(logcdf(x)),
      logcdf,
      logsf: (x) => log1mexp(-logcdf(x)),
      quantile: (p) => invert(Math.log(p)),
      isf: (q) => invert(Math.log1p(-q)),
      ...shapeFromRawMoments(raw),
      mean: raw(1),
      variance: a > 2 ? raw(2) - raw(1) ** 2 : Infinity,
      mode: 0,
      rawMoment: raw,
    },
    0,
    scale
  );
}

/**
 * Skewed Cauchy distribution with the density `1 / (pi (x^2 / (1 + a sign(x))^2 + 1))`.
 * SciPy: `skewcauchy(a, loc, scale)`; `a = 0` is the Cauchy law. No moment exists.
 *
 * @param a - Skewness parameter in `(-1, 1)`
 * @param loc - Mode (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * skewCauchyDist(0.5).cdf(0); // 0.25
 * ```
 */
export function skewCauchyDist(a: number, loc: number = 0, scale: number = 1): Distribution {
  const fn = 'skewCauchyDist';
  _noIgnoredOptions(fn, arguments, 3);
  a = _numberArg(fn, 'a', a);
  loc = _numberArg(fn, 'loc', loc);
  scale = _numberArg(fn, 'scale', scale);
  requireFinite(fn, 'a', a);
  if (!(Math.abs(a) < 1)) throw new RangeError(`${fn}: a must be in (-1, 1)`);
  requireFinite(fn, 'loc', loc);
  requirePositive(fn, 'scale', scale);
  const left = 1 - a;
  const right = 1 + a;
  // Each half is a Cauchy half of the width 1 -+ a, with the mass (1 -+ a) / 2.
  const lowerTail = (x: f64): f64 => (left / Math.PI) * Math.atan2(left, -x);
  const upperTail = (x: f64): f64 => (right / Math.PI) * Math.atan2(right, x);
  const cot = (u: f64): f64 => 1 / Math.tan(u);
  const lowerPoint = (p: f64): f64 => -left * cot((Math.PI * p) / left);
  const upperPoint = (q: f64): f64 => right * cot((Math.PI * q) / right);
  return defineContinuousFamily(
    {
      support: [-Infinity, Infinity],
      logpdf: (x) => {
        const u = x / (x < 0 ? left : right);
        return -Math.log(Math.PI) - 2 * Math.log(Math.hypot(1, u));
      },
      cdf: (x) => (x <= 0 ? lowerTail(x) : 1 - upperTail(x)),
      sf: (x) => (x >= 0 ? upperTail(x) : 1 - lowerTail(x)),
      quantile: (p) => (p <= left / 2 ? lowerPoint(p) : upperPoint(1 - p)),
      isf: (q) => (q <= right / 2 ? upperPoint(q) : lowerPoint(1 - q)),
      mean: NaN,
      variance: NaN,
      skewness: NaN,
      kurtosis: NaN,
      mode: 0,
      entropy: () => Math.log(4 * Math.PI),
      rawMoment: () => NaN,
    },
    loc,
    scale
  );
}
