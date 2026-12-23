import { _lgamma, digammaScalar } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions } from '../arguments.js';
import { gammaDist } from '../gamma.js';
import { weibullDist } from '../weibull.js';
import { normalDist } from '../normal.js';
import { quadGK } from '../family-core/quadrature.js';
import {
  logSumExp2,
  normalLogCdfStd,
  normalLogSfStd,
  normalSfStd,
} from '../family-core/tail-math.js';
import {
  defineContinuousFamily,
  numericMode,
  openUniform,
  type ContinuousFamilySpec,
} from '../parametric-families/family-helper.js';
import { logUnimodalIntegral } from '../shape-families/unimodal-integral.js';
import { normalSampleRng } from '../../probability-laws/gamma-sample.js';
import { erfcx } from '../../probability-laws/erfinv-erfcx-dawson.js';
import {
  densityTimesMills,
  drawFromLaw,
  EULER_MASCHERONI,
  finiteArg,
  LOG_ROOT_TWO_PI,
  logBetaFunction,
  logOnePlusExp,
  normalBetween,
  momentsFromRaw,
  openIntervalArg,
  polygammaPositive,
  positiveArg,
  powerTerm,
  shapeFromCumulants,
  symmetricFromHalf,
} from './law-helpers.js';
import { betaPrimeDist, halfGeneralizedNormalDist } from './positive-laws.js';

const REAL_LINE = [-Infinity, Infinity] as const;
/** Apery's constant `zeta(3)`. */
const ZETA_3 = 1.2020569031595942;

/**
 * Create a Crystal Ball distribution: a standard normal density above `-beta` that continues below
 * it as a power law with the exponent `-m`.
 *
 * SciPy: `crystalball(beta, m, loc, scale)`. The moment of order `n` exists for `m > n + 1`.
 *
 * @param beta - Distance > 0 of the transition point below the peak
 * @param m - Tail exponent > 1
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * crystalBallDist(2, 3).cdf(-2); // 0.0397872755...
 * ```
 */
export function crystalBallDist(
  beta: number,
  m: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'crystalBallDist';
  _noIgnoredOptions(fn, arguments, 4);
  beta = positiveArg(fn, 'beta', beta);
  m = openIntervalArg(fn, 'm', m, 1, Infinity);
  // In the tail y = r + (-beta - x) runs from r up, and the density is N exp(-beta^2/2) (y/r)^-m.
  const r = m / beta;
  const edge = Math.exp(-0.5 * beta * beta);
  const tailMass = (edge * r) / (m - 1);
  const coreMass = Math.sqrt(2 * Math.PI) * normalSfStd(-beta);
  const norm = 1 / (tailMass + coreMass);
  const logNorm = Math.log(norm);
  /** `log(y / r)` in the tail. */
  const stretch = (x: f64): f64 => Math.log1p((-beta - x) / r);
  const base = normalDist(0, 1);
  const pTail = norm * tailMass;
  const pCore = norm * Math.sqrt(2 * Math.PI);
  const cdf = (x: f64): f64 => {
    if (x <= -beta) return pTail * Math.exp((1 - m) * stretch(x));
    return x < 0 ? pTail + pCore * normalBetween(x, x + beta) : 1 - pCore * normalSfStd(x);
  };
  const sf = (x: f64): f64 => (x < 0 ? 1 - cdf(x) : pCore * normalSfStd(x));
  const quantile = (p: f64): f64 => {
    if (p <= pTail) return -beta - r * Math.expm1(Math.log(p / pTail) / (1 - m));
    if (p > 0.5) return base.isf((1 - p) / pCore);
    return base.quantile(normalSfStd(beta) + (p - pTail) / pCore);
  };
  const opts = { absTol: 0, relTol: 1e-14, maxSubdivisions: 100 };
  // E[g(X)] with the tail integrated in log y, where it decays exponentially.
  const expect = (g: (x: f64) => f64, order: number): f64 => {
    const core = (x: f64): f64 => g(x) * Math.exp(-0.5 * x * x);
    const tail = (u: f64): f64 => g(-beta - r * Math.expm1(u)) * edge * r * Math.exp((1 - m) * u);
    const reach = 45 / (m - 1 - order);
    const split = Math.min(1, reach / 4);
    return (
      norm *
      (quadGK(core, -beta, 0, opts) +
        quadGK(core, 0, 40, opts) +
        quadGK(tail, 0, split, opts) +
        quadGK(tail, split, reach, opts))
    );
  };
  const mean = m > 2 ? expect((x) => x, 1) : -Infinity;
  const variance = m > 3 ? expect((x) => (x - mean) ** 2, 2) : Infinity;
  const std = Math.sqrt(variance);
  return defineContinuousFamily(
    {
      support: REAL_LINE,
      logpdf: (x) =>
        x > -beta ? logNorm - 0.5 * x * x : logNorm - 0.5 * beta * beta - m * stretch(x),
      cdf,
      sf,
      logcdf: (x) => {
        if (x <= -beta) return Math.log(pTail) + (1 - m) * stretch(x);
        return x < 0 ? Math.log(cdf(x)) : Math.log1p(-sf(x));
      },
      logsf: (x) => (x > 0 ? logNorm + LOG_ROOT_TWO_PI + normalLogSfStd(x) : Math.log1p(-cdf(x))),
      quantile,
      isf: (q) => (q < Math.min(0.5, 1 - pTail) ? base.isf(q / pCore) : quantile(1 - q)),
      mean,
      variance,
      skewness: m > 4 ? expect((x) => ((x - mean) / std) ** 3, 3) : NaN,
      kurtosis: m > 5 ? expect((x) => ((x - mean) / std) ** 4, 4) - 3 : NaN,
      mode: 0,
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create a double gamma distribution: the law of `+-G` for a gamma variate `G` with the shape `a`
 * and an equally likely sign. For `a > 1` the density has the two modes `+-(a - 1)`; `mode` is the
 * positive one.
 *
 * SciPy: `dgamma(a, loc, scale)`.
 *
 * @param a - Shape > 0
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * doubleGammaDist(1).cdf(-1); // 0.1839397205... (the Laplace law)
 * ```
 */
export function doubleGammaDist(a: number, loc: number = 0, scale: number = 1): Distribution {
  const fn = 'doubleGammaDist';
  _noIgnoredOptions(fn, arguments, 3);
  a = positiveArg(fn, 'a', a);
  const logNorm = -Math.LN2 - _lgamma(a);
  return defineContinuousFamily(
    {
      support: REAL_LINE,
      logpdf: (x) => logNorm + powerTerm(a - 1, Math.log(Math.abs(x))) - Math.abs(x),
      ...symmetricFromHalf(gammaDist(a, 1)),
      mean: 0,
      variance: a * (a + 1),
      skewness: 0,
      kurtosis: ((a + 2) * (a + 3)) / (a * (a + 1)) - 3,
      mode: Math.max(0, a - 1),
      entropy: () => a - logNorm + (1 - a) * digammaScalar(a),
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create a double Weibull distribution: the law of `+-W` for a Weibull variate `W` with the shape
 * `c` and an equally likely sign. For `c > 1` the density has two modes; `mode` is the positive one.
 *
 * SciPy: `dweibull(c, loc, scale)`.
 *
 * @param c - Shape > 0
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * doubleWeibullDist(2).variance; // 1
 * ```
 */
export function doubleWeibullDist(c: number, loc: number = 0, scale: number = 1): Distribution {
  const fn = 'doubleWeibullDist';
  _noIgnoredOptions(fn, arguments, 3);
  c = positiveArg(fn, 'c', c);
  const g2 = _lgamma(1 + 2 / c);
  return defineContinuousFamily(
    {
      support: REAL_LINE,
      logpdf: (x) => Math.log(c / 2) + powerTerm(c - 1, Math.log(Math.abs(x))) - Math.abs(x) ** c,
      ...symmetricFromHalf(weibullDist(c, 1)),
      mean: 0,
      variance: Math.exp(g2),
      skewness: 0,
      kurtosis: Math.exp(_lgamma(1 + 4 / c) - 2 * g2) - 3,
      mode: c > 1 ? ((c - 1) / c) ** (1 / c) : 0,
      entropy: () => 1 + EULER_MASCHERONI * (1 - 1 / c) - Math.log(c / 2),
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Density and tails of `ln G` for a large shape, by quadrature around the peak `ln kappa`: the
 * incomplete gamma function loses digits there.
 */
function largeShapeExpGamma(
  kappa: f64
): Pick<ContinuousFamilySpec, 'logpdf' | 'cdf' | 'sf' | 'logcdf' | 'logsf'> {
  const centre = Math.log(kappa);
  const g = (d: f64): f64 => (d < 700 ? kappa * (d - Math.expm1(d)) : -Infinity);
  const integral = (lo: f64, hi: f64): f64 =>
    logUnimodalIntegral(g, lo, hi, 0, 1 / Math.sqrt(kappa));
  const logTotal = integral(-Infinity, Infinity);
  const lower = (z: f64): f64 => integral(-Infinity, z - centre) - logTotal;
  const upper = (z: f64): f64 => integral(z - centre, Infinity) - logTotal;
  return {
    logpdf: (z) => g(z - centre) - logTotal,
    cdf: (z) => Math.exp(lower(z)),
    sf: (z) => Math.exp(upper(z)),
    logcdf: (z) => (z < centre ? lower(z) : Math.log1p(-Math.exp(upper(z)))),
    logsf: (z) => (z < centre ? Math.log1p(-Math.exp(lower(z))) : upper(z)),
  };
}

/**
 * Create an exp-gamma distribution: the law of `mu + theta ln G` for a gamma variate `G` with the
 * shape `kappa` and the scale 1.
 *
 * Wolfram: `ExpGammaDistribution[kappa, theta, mu]`. SciPy `loggamma(c, loc, scale)` is the same
 * law with `c = kappa`, `scale = theta`, `loc = mu`.
 *
 * @param kappa - Shape > 0
 * @param theta - Scale > 0 (default 1)
 * @param mu - Location (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * expGammaDist(1).mean; // -0.5772156649...
 * ```
 */
export function expGammaDist(kappa: number, theta: number = 1, mu: number = 0): Distribution {
  const fn = 'expGammaDist';
  _noIgnoredOptions(fn, arguments, 3);
  kappa = positiveArg(fn, 'kappa', kappa);
  const lg = _lgamma(kappa);
  const base = gammaDist(kappa, 1);
  const upperShape = gammaDist(kappa + 1, 1);
  // Below exp(-37) the gamma CDF is its first term g^kappa / Gamma(kappa + 1).
  const logStep = _lgamma(kappa + 1);
  const fromLogP = (lp: f64): f64 => (lp + logStep) / kappa;
  const logcdf = (z: f64): f64 => (z < -37 ? kappa * z - logStep : base.logcdf(Math.exp(z)));
  return defineContinuousFamily(
    {
      support: REAL_LINE,
      logpdf: (z) => kappa * z - Math.exp(z) - lg,
      cdf: (z) => (z < -37 ? Math.exp(logcdf(z)) : base.cdf(Math.exp(z))),
      sf: (z) => (z < -37 ? -Math.expm1(logcdf(z)) : base.sf(Math.exp(z))),
      logcdf,
      logsf: (z) => (z < -37 ? Math.log(-Math.expm1(logcdf(z))) : base.logsf(Math.exp(z))),
      ...(kappa > 100 ? largeShapeExpGamma(kappa) : {}),
      quantile: (p) => {
        const far = fromLogP(Math.log(p));
        return far < -37 ? far : Math.log(base.quantile(p));
      },
      isf: (q) => {
        const far = fromLogP(Math.log1p(-q));
        return far < -37 ? far : Math.log(base.isf(q));
      },
      mean: digammaScalar(kappa),
      ...shapeFromCumulants(
        polygammaPositive(1, kappa),
        polygammaPositive(2, kappa),
        polygammaPositive(3, kappa)
      ),
      mode: Math.log(kappa),
      mgf: (t) => (kappa + t > 0 ? Math.exp(_lgamma(kappa + t) - lg) : Infinity),
      entropy: () => lg + kappa - kappa * digammaScalar(kappa),
      // G(kappa) = G(kappa + 1) U^(1/kappa), which does not underflow for a small shape.
      draw: (rng) => {
        const g = drawFromLaw(upperShape, rng);
        return Math.log(g) + Math.log(openUniform(rng)) / kappa;
      },
    },
    finiteArg(fn, 'mu', mu),
    positiveArg(fn, 'theta', theta)
  );
}

/**
 * Create a generalized normal distribution (Subbotin): the density is proportional to
 * `exp(-|x|^beta)`.
 *
 * SciPy: `gennorm(beta, loc, scale)`. For `beta = 2` it is the normal law with the standard
 * deviation `scale / sqrt(2)`; {@link exponentialPowerDist} is the form that has `scale` itself.
 *
 * @param beta - Shape > 0
 * @param loc - Location (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * generalizedNormalDist(1).cdf(-1); // 0.1839397205... (the Laplace law)
 * ```
 */
export function generalizedNormalDist(
  beta: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'generalizedNormalDist';
  _noIgnoredOptions(fn, arguments, 3);
  beta = positiveArg(fn, 'beta', beta);
  const lg = _lgamma(1 / beta);
  const lg3 = _lgamma(3 / beta);
  const logNorm = Math.log(beta / 2) - lg;
  return defineContinuousFamily(
    {
      support: REAL_LINE,
      logpdf: (x) => logNorm - Math.abs(x) ** beta,
      ...symmetricFromHalf(halfGeneralizedNormalDist(beta)),
      mean: 0,
      variance: Math.exp(lg3 - lg),
      skewness: 0,
      kurtosis: Math.exp(_lgamma(5 / beta) + lg - 2 * lg3) - 3,
      mode: 0,
      entropy: () => 1 / beta - logNorm,
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create an exponential power distribution: the density is proportional to
 * `exp(-(|x - mu|/sigma)^kappa / kappa)`. `kappa = 2` is the normal law with the mean `mu` and the
 * standard deviation `sigma`, and `kappa = 1` is the Laplace law with the scale `sigma`.
 *
 * Wolfram: `ExponentialPowerDistribution[kappa, mu, sigma]`. The SciPy form of the same law is
 * {@link generalizedNormalDist}. SciPy `exponpow` is a different law, `smithBainDist`.
 *
 * @param kappa - Shape > 0
 * @param mu - Location (default 0)
 * @param sigma - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * exponentialPowerDist(2, 0, 3).std; // about 3
 * ```
 */
export function exponentialPowerDist(
  kappa: number,
  mu: number = 0,
  sigma: number = 1
): Distribution {
  const fn = 'exponentialPowerDist';
  _noIgnoredOptions(fn, arguments, 3);
  kappa = positiveArg(fn, 'kappa', kappa);
  mu = finiteArg(fn, 'mu', mu);
  return generalizedNormalDist(kappa, mu, positiveArg(fn, 'sigma', sigma) * kappa ** (1 / kappa));
}

/**
 * Create an exponentially modified normal distribution: the law of `Z + K E` for a standard normal
 * `Z` and an independent standard exponential `E`.
 *
 * SciPy: `exponnorm(K, loc, scale)`. For the parameters `mu`, `sigma` and the rate `lambda`, use
 * `exGaussianDist(1/(sigma lambda), mu, sigma)`.
 *
 * @param K - Shape > 0: the exponential mean in units of the normal standard deviation
 * @param loc - Mean of the normal part (default 0)
 * @param scale - Standard deviation of the normal part (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * exGaussianDist(1.5).mean; // 1.5
 * ```
 */
export function exGaussianDist(K: number, loc: number = 0, scale: number = 1): Distribution {
  const fn = 'exGaussianDist';
  _noIgnoredOptions(fn, arguments, 3);
  K = positiveArg(fn, 'K', K);
  const rate = 1 / K;
  const gap = (x: f64): f64 => rate * (0.5 * rate - x);
  /** `K` times the density. */
  const lift = (x: f64): f64 => densityTimesMills(x, rate - x, gap(x));
  const logLift = (x: f64): f64 =>
    rate - x < 30
      ? gap(x) + normalLogSfStd(rate - x)
      : Math.log(erfcx((rate - x) / Math.SQRT2) / 2) - 0.5 * x * x;
  /** `P(Z + K E <= x)` for `x < 0`, averaged over `E`: every term is positive. */
  const lowerTail = (x: f64): f64 => {
    const c = 1 + K * -x;
    const reach = 90 / (c + Math.sqrt(c * c + 90 * K * K));
    return quadGK((s) => Math.exp(-s) * normalSfStd(K * s - x), 0, reach, {
      absTol: 0,
      relTol: 1e-14,
      maxSubdivisions: 60,
    });
  };
  // Mode: f + K f' = phi, so f' = 0 where the Mills ratio at t = 1/K - x is K.
  let lo = -(2 + Math.sqrt(2 * Math.log1p(K)));
  let hi = rate;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (mid === lo || mid === hi) break;
    if (Math.sqrt(Math.PI / 2) * erfcx(mid / Math.SQRT2) > K) lo = mid;
    else hi = mid;
  }
  const variance = 1 + K * K;
  return defineContinuousFamily(
    {
      support: REAL_LINE,
      logpdf: (x) => logLift(x) - Math.log(K),
      pdf: (x) => lift(x) / K,
      cdf: (x) => (x < 0 ? lowerTail(x) : normalSfStd(-x) - lift(x)),
      sf: (x) => normalSfStd(x) + lift(x),
      logsf: (x) => (x < 0 ? Math.log1p(-lowerTail(x)) : logSumExp2(normalLogSfStd(x), logLift(x))),
      mean: K,
      variance,
      skewness: 2 * (K / Math.sqrt(variance)) ** 3,
      kurtosis: 6 * ((K * K) / variance) ** 2,
      mode: rate - lo,
      draw: (rng) => normalSampleRng(rng) - K * Math.log(openUniform(rng)),
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create a Fisher z distribution: the law of `ln(F) / 2` for an F variate with `n` and `m` degrees
 * of freedom.
 *
 * Wolfram: `FisherZDistribution[n, m]`.
 *
 * @param n - Numerator degrees of freedom > 0
 * @param m - Denominator degrees of freedom > 0
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * fisherZDist(5, 5).cdf(0); // about 0.5
 * ```
 */
export function fisherZDist(n: number, m: number): Distribution {
  const fn = 'fisherZDist';
  _noIgnoredOptions(fn, arguments, 2);
  n = positiveArg(fn, 'n', n);
  m = positiveArg(fn, 'm', m);
  const base = betaPrimeDist(n / 2, m / 2);
  const shift = Math.log(n / m);
  const logNorm = Math.LN2 - logBetaFunction(n / 2, m / 2);
  /** Log of the lower tail of the law with these degrees of freedom, far below its centre. */
  const farTail = (a: f64, b: f64, logRatio: f64): f64 =>
    (a / 2) * logRatio - Math.log(a / 2) - logBetaFunction(a / 2, b / 2);
  const logRatio = (z: f64): f64 => 2 * z + shift;
  const FAR = 40;
  const lower = (z: f64): f64 =>
    logRatio(z) < -FAR ? farTail(n, m, logRatio(z)) : base.logcdf(Math.exp(logRatio(z)));
  const upper = (z: f64): f64 =>
    logRatio(z) > FAR ? farTail(m, n, -logRatio(z)) : base.logsf(Math.exp(logRatio(z)));
  /** The tail `main`, from its complement where that is small. */
  const tail = (main: f64, other: f64): f64 => (other < -1.4 ? Math.log1p(-Math.exp(other)) : main);
  const logcdf = (z: f64): f64 => tail(lower(z), upper(z));
  const logsf = (z: f64): f64 => tail(upper(z), lower(z));
  const cumulant = (r: number): f64 =>
    (polygammaPositive(r - 1, n / 2) + (r % 2 === 0 ? 1 : -1) * polygammaPositive(r - 1, m / 2)) /
    2 ** r;
  return defineContinuousFamily({
    support: REAL_LINE,
    logpdf: (z) => {
      const w = logRatio(z);
      // w n/2 - (n+m)/2 log(1 + e^w), arranged so that neither tail cancels.
      return logNorm - (n / 2) * logOnePlusExp(-w) - (m / 2) * logOnePlusExp(w);
    },
    cdf: (z) => Math.exp(logcdf(z)),
    sf: (z) => Math.exp(logsf(z)),
    logcdf,
    logsf,
    mean: cumulant(1) - shift / 2,
    ...shapeFromCumulants(cumulant(2), cumulant(3), cumulant(4)),
    mode: 0,
    draw: (rng) => 0.5 * (Math.log(drawFromLaw(base, rng)) - shift),
  });
}

/**
 * Create a generalized logistic distribution (type I): `F(x) = (1 + exp(-x))^(-c)`.
 *
 * SciPy: `genlogistic(c, loc, scale)`.
 *
 * @param c - Shape > 0
 * @param loc - Location (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * generalizedLogisticDist(2).cdf(0); // 0.25
 * ```
 */
export function generalizedLogisticDist(
  c: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'generalizedLogisticDist';
  _noIgnoredOptions(fn, arguments, 3);
  c = positiveArg(fn, 'c', c);
  const logcdf = (x: f64): f64 => -c * logOnePlusExp(-x);
  /** Quantile from `y = -log F`: `-log(exp(y/c) - 1)`. */
  const fromLog = (y: f64): f64 => {
    const s = y / c;
    return s > 1 ? -s - Math.log1p(-Math.exp(-s)) : -Math.log(Math.expm1(s));
  };
  return defineContinuousFamily(
    {
      support: REAL_LINE,
      logpdf: (x) => Math.log(c) - (c + 1) * logOnePlusExp(-x) - x,
      cdf: (x) => Math.exp(logcdf(x)),
      sf: (x) => -Math.expm1(logcdf(x)),
      logcdf,
      logsf: (x) => (x > 700 ? Math.log(c) - x : Math.log(-Math.expm1(logcdf(x)))),
      quantile: (p) => fromLog(-Math.log(p)),
      isf: (q) => fromLog(-Math.log1p(-q)),
      mean: EULER_MASCHERONI + digammaScalar(c),
      ...shapeFromCumulants(
        Math.PI ** 2 / 6 + polygammaPositive(1, c),
        2 * ZETA_3 + polygammaPositive(2, c),
        Math.PI ** 4 / 15 + polygammaPositive(3, c)
      ),
      mode: Math.log(c),
      entropy: () => -Math.log(c) + digammaScalar(c + 1) + EULER_MASCHERONI + 1,
      draw: (rng) => fromLog(-Math.log(openUniform(rng))),
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create a double Pareto-lognormal distribution: the law of `exp(u + s Z + E1/a - E2/b)` for a
 * standard normal `Z` and independent standard exponentials `E1`, `E2`. The upper tail falls like
 * `x^(-a-1)`, and near 0 the density behaves like `x^(b-1)`.
 *
 * SciPy: `dpareto_lognorm(u, s, a, b, loc, scale)`.
 *
 * @param u - Log location
 * @param s - Log standard deviation > 0
 * @param a - Upper tail exponent > 0
 * @param b - Lower tail exponent > 0
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * doubleParetoLogNormalDist(0, 1, 3, 2).mean; // 1.6487212707001282
 * ```
 */
export function doubleParetoLogNormalDist(
  u: number,
  s: number,
  a: number,
  b: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'doubleParetoLogNormalDist';
  _noIgnoredOptions(fn, arguments, 6);
  u = finiteArg(fn, 'u', u);
  s = positiveArg(fn, 's', s);
  a = positiveArg(fn, 'a', a);
  b = positiveArg(fn, 'b', b);
  loc = finiteArg(fn, 'loc', loc);
  scale = positiveArg(fn, 'scale', scale);
  const [wa, wb] = [a / (a + b), b / (a + b)];
  /** `log(phi(z) M(t))` with `t = c s -+ z` and `gap = (t^2 - z^2)/2`; `M` is the Mills ratio. */
  const logMills = (z: f64, t: f64, gap: f64): f64 =>
    t < 30 ? gap + normalLogSfStd(t) : Math.log(erfcx(t / Math.SQRT2) / 2) - 0.5 * z * z;
  const upper = (z: f64): f64 => logMills(z, a * s - z, a * s * (0.5 * a * s - z));
  const lower = (z: f64): f64 => logMills(z, b * s + z, b * s * (0.5 * b * s + z));
  const logpdf = (x: f64): f64 => {
    const lx = Math.log(x);
    const z = lx / s;
    return Math.log(a * wb) - lx + logSumExp2(upper(z), lower(z));
  };
  /** Log of `Phi(z) - w1 T1 + w2 T2`, whose first two terms never cancel much. */
  const combine = (first: f64, w1: f64, t1: f64, w2: f64, t2: f64): f64 => {
    const top = Math.max(first, Math.log(w2) + t2);
    return (
      top + Math.log(Math.exp(first - top) - w1 * Math.exp(t1 - top) + w2 * Math.exp(t2 - top))
    );
  };
  const tails = (x: f64): readonly [f64, f64] => {
    const z = Math.log(x) / s;
    if (z < 0) {
      const lower_ = combine(normalLogCdfStd(z), wb, upper(z), wa, lower(z));
      return [lower_, Math.log1p(-Math.exp(lower_))];
    }
    const upper_ = combine(normalLogSfStd(z), wa, lower(z), wb, upper(z));
    return [Math.log1p(-Math.exp(upper_)), upper_];
  };
  const raw = (k: number): f64 =>
    k < a ? ((a * b) / ((a - k) * (b + k))) * Math.exp(0.5 * (k * s) ** 2) : Infinity;
  const reach = 10 * (s + 1 / a + 1 / b);
  const mode = b < 1 ? 0 : Math.exp(numericMode((y) => logpdf(Math.exp(y)), -reach, reach, 512));
  const grow = Math.exp(u);
  return defineContinuousFamily(
    {
      support: [0, Infinity],
      logpdf: (x) => (x === 0 ? edgeAtZero(b, a, s) : logpdf(x)),
      cdf: (x) => Math.exp(tails(x)[0]),
      sf: (x) => Math.exp(tails(x)[1]),
      logcdf: (x) => tails(x)[0],
      logsf: (x) => tails(x)[1],
      bracket: [Math.exp(-s), Math.exp(s)],
      ...momentsFromRaw(raw),
      rawMoment: raw,
      mode,
      draw: (rng) =>
        Math.exp(
          s * normalSampleRng(rng) - Math.log(openUniform(rng)) / a + Math.log(openUniform(rng)) / b
        ),
    },
    loc,
    scale * grow
  );
}

/** Log density of the double Pareto-lognormal law at 0. */
function edgeAtZero(b: f64, a: f64, s: f64): f64 {
  if (b > 1) return -Infinity;
  if (b < 1) return Infinity;
  return Math.log(a / (a + 1)) + 0.5 * s * s;
}
