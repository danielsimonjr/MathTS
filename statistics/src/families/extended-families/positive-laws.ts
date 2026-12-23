import { _lgamma, digammaScalar } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions } from '../arguments.js';
import { fDist } from '../fisher-f.js';
import { gammaDist } from '../gamma.js';
import { logNormalDist } from '../log-normal.js';
import { withLocScale } from '../family-core/distribution-builder.js';
import { normalIsfStd, normalLogCdfStd, normalSfStd } from '../family-core/tail-math.js';
import { defineContinuousFamily, openUniform } from '../parametric-families/family-helper.js';
import { gammaSampleRng, normalSampleRng } from '../../probability-laws/gamma-sample.js';
import {
  averageOverUniform,
  EULER_MASCHERONI,
  finiteArg,
  LOG_ROOT_TWO_PI,
  logBetaFunction,
  logOnePlusExp,
  momentsFromRaw,
  normalBetween,
  positiveArg,
  powerTerm,
  throughBase,
  type TailSpec,
} from './law-helpers.js';

/** `E log(1 + V)` for a standard exponential `V`, that is `e E_1(1)`. */
const GOMPERTZ_CONSTANT = 0.5963473623231941;
/** `E log log(1 + V)` for a standard exponential `V`. */
const LOG_LOG_MEAN = -0.8973099939981583;

const POSITIVE = [0, Infinity] as const;

/**
 * Create an alpha distribution: the law of `1/Z` for a normal `Z` with the mean `a` and the
 * standard deviation 1, conditioned on `Z > 0`. Its mean and variance are infinite.
 *
 * SciPy: `alpha(a, loc, scale)`.
 *
 * @param a - Shape > 0
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * alphaDist(2).quantile(0.5); // 0.4929709912...
 * ```
 */
export function alphaDist(a: number, loc: number = 0, scale: number = 1): Distribution {
  const fn = 'alphaDist';
  _noIgnoredOptions(fn, arguments, 3);
  a = positiveArg(fn, 'a', a);
  const mass = normalSfStd(-a);
  const logMass = normalLogCdfStd(a);
  /** `P(a - t < Z < a) / P(Z < a)`, the probability above `x = 1 / t`. */
  const above = (t: f64): f64 => normalBetween(a, t) / mass;
  const isf = (q: f64): f64 => {
    if (q > 0.5) return 1 / (a + normalIsfStd((1 - q) * mass));
    // Newton's method for above(t) = q, from the tangent at t = 0 or from the inverse normal law.
    const slope = (t: f64): f64 => Math.exp(-0.5 * (a - t) ** 2 - LOG_ROOT_TWO_PI) / mass;
    let t = a + normalIsfStd((1 - q) * mass);
    if (t < 0.01) t = q / slope(0);
    for (let i = 0; i < 20; i++) {
      const next = t - (above(t) - q) / slope(t);
      if (!(next > 0)) break;
      const change = Math.abs(next - t);
      t = next;
      if (change <= 1e-15 * t) break;
    }
    return 1 / t;
  };
  return defineContinuousFamily(
    {
      support: POSITIVE,
      logpdf: (x) =>
        x === 0 ? -Infinity : -2 * Math.log(x) - 0.5 * (a - 1 / x) ** 2 - LOG_ROOT_TWO_PI - logMass,
      cdf: (x) => normalSfStd(1 / x - a) / mass,
      sf: (x) => above(1 / x),
      logcdf: (x) => normalLogCdfStd(a - 1 / x) - logMass,
      quantile: (p) => 1 / (a + normalIsfStd(p * mass)),
      isf,
      mean: Infinity,
      variance: Infinity,
      skewness: NaN,
      kurtosis: NaN,
      mode: 2 / (a + Math.sqrt(a * a + 8)),
      draw: (rng) => 1 / (a + normalIsfStd(openUniform(rng) * mass)),
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create a chi distribution: the length of a vector of `df` independent standard normal numbers.
 *
 * SciPy: `chi(df, loc, scale)`; Wolfram: `ChiDistribution[df]`.
 *
 * @param df - Degrees of freedom > 0 (need not be an integer)
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * chiDist(3).mean; // 1.5957691216...
 * ```
 */
export function chiDist(df: number, loc: number = 0, scale: number = 1): Distribution {
  const fn = 'chiDist';
  _noIgnoredOptions(fn, arguments, 3);
  df = positiveArg(fn, 'df', df);
  const h = df / 2;
  const lg = _lgamma(h);
  const logNorm = (1 - h) * Math.LN2 - lg;
  const rawMoment = (n: number): f64 => Math.exp((n / 2) * Math.LN2 + _lgamma(h + n / 2) - lg);
  return defineContinuousFamily(
    {
      support: POSITIVE,
      logpdf: (x) => logNorm + powerTerm(df - 1, Math.log(x)) - 0.5 * x * x,
      ...throughBase(
        gammaDist(h, 1),
        (x) => 0.5 * x * x,
        (g) => Math.sqrt(2 * g)
      ),
      ...momentsFromRaw(rawMoment),
      rawMoment,
      mode: Math.sqrt(Math.max(0, df - 1)),
      entropy: () => lg + 0.5 * (df - Math.LN2 - (df - 1) * digammaScalar(h)),
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create a beta prime distribution (beta distribution of the second kind): the law of
 * `scale * (B / (1 - B))^(1/power)` for a beta variate `B`.
 *
 * The density is proportional to `(x/scale)^(power a - 1) (1 + (x/scale)^power)^(-a-b)`. SciPy
 * `betaprime(a, b, scale)` has `power = 1`. Wolfram writes `BetaPrimeDistribution[p, q]`,
 * `[p, q, beta]` with the scale `beta`, and `[p, q, alpha, beta]` with the power `alpha`.
 *
 * @param a - First shape > 0
 * @param b - Second shape > 0
 * @param scale - Scale > 0 (default 1)
 * @param power - Power > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * betaPrimeDist(2, 4).mean; // 0.66666666666...
 * ```
 */
export function betaPrimeDist(
  a: number,
  b: number,
  scale: number = 1,
  power: number = 1
): Distribution {
  const fn = 'betaPrimeDist';
  _noIgnoredOptions(fn, arguments, 4);
  a = positiveArg(fn, 'a', a);
  b = positiveArg(fn, 'b', b);
  power = positiveArg(fn, 'power', power);
  const logB = logBetaFunction(a, b);
  // Values above 1 are below 1 for the reciprocal, which has the same law with a and b exchanged.
  const throughF = (p: f64, q: f64): TailSpec =>
    throughBase(
      fDist(2 * p, 2 * q),
      (y) => (q / p) * y,
      (f) => (p / q) * f
    );
  const [lower, upper] = [throughF(a, b), throughF(b, a)];
  // Near 0 the upper tail of `fDist` loses digits, and the lower tail does not.
  const farQuantile = (law: TailSpec, q: f64): f64 => (q < 0.01 ? law.isf(q) : law.quantile(1 - q));
  const rawMoment = (n: number): f64 => {
    const s = n / power;
    return b > s ? Math.exp(logBetaFunction(a + s, b - s) - logB) : Infinity;
  };
  return defineContinuousFamily(
    {
      support: POSITIVE,
      logpdf: (x) => {
        const lx = Math.log(x);
        return (
          Math.log(power) +
          powerTerm(power * a - 1, lx) -
          (a + b) * logOnePlusExp(power * lx) -
          logB
        );
      },
      cdf: (x) => {
        const y = x ** power;
        return y <= 1 ? lower.cdf(y) : upper.sf(1 / y);
      },
      sf: (x) => {
        const y = x ** power;
        return y <= 1 ? lower.sf(y) : upper.cdf(1 / y);
      },
      logcdf: (x) => {
        const y = x ** power;
        return y <= 1 ? lower.logcdf(y) : upper.logsf(1 / y);
      },
      logsf: (x) => {
        const y = x ** power;
        return y <= 1 ? lower.logsf(y) : upper.logcdf(1 / y);
      },
      quantile: (p) =>
        p <= lower.cdf(1)
          ? lower.quantile(p) ** (1 / power)
          : farQuantile(upper, p) ** (-1 / power),
      isf: (q) =>
        q <= upper.cdf(1)
          ? upper.quantile(q) ** (-1 / power)
          : farQuantile(lower, q) ** (1 / power),
      draw: (rng) => (gammaSampleRng(a, rng) / gammaSampleRng(b, rng)) ** (1 / power),
      ...momentsFromRaw(rawMoment),
      rawMoment,
      mode: power * a > 1 ? ((power * a - 1) / (power * b + 1)) ** (1 / power) : 0,
      entropy: () => {
        const [da, db] = [digammaScalar(a), digammaScalar(b)];
        const base = logB - (a - 1) * (da - db) + (a + b) * (digammaScalar(a + b) - db);
        return base - Math.log(power) + (1 / power - 1) * (da - db);
      },
    },
    0,
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create a Dagum distribution (Burr type III): `F(x) = (1 + (x/b)^(-a))^(-p)`.
 *
 * Wolfram: `DagumDistribution[p, a, b]`. SciPy `burr(c, d, scale)` is the same law with `a = c`,
 * `p = d` and `b = scale`. (`burrDist` is the type XII law, SciPy `burr12`.)
 *
 * @param p - First shape > 0
 * @param a - Second shape > 0, the tail exponent
 * @param b - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * dagumDist(2, 3, 1).cdf(1); // 0.25
 * ```
 */
export function dagumDist(p: number, a: number, b: number = 1): Distribution {
  const fn = 'dagumDist';
  _noIgnoredOptions(fn, arguments, 3);
  p = positiveArg(fn, 'p', p);
  a = positiveArg(fn, 'a', a);
  const logcdf = (x: f64): f64 => -p * logOnePlusExp(-a * Math.log(x));
  // The argument is -log F.
  const fromLog = (y: f64): f64 => Math.expm1(y / p) ** (-1 / a);
  const rawMoment = (n: number): f64 =>
    a > n ? Math.exp(_lgamma(p + n / a) + _lgamma(1 - n / a) - _lgamma(p)) : Infinity;
  return defineContinuousFamily(
    {
      support: POSITIVE,
      logpdf: (x) => {
        const lx = Math.log(x);
        return Math.log(a * p) + powerTerm(a * p - 1, lx) - (p + 1) * logOnePlusExp(a * lx);
      },
      cdf: (x) => Math.exp(logcdf(x)),
      sf: (x) => -Math.expm1(logcdf(x)),
      logcdf,
      quantile: (u) => fromLog(-Math.log(u)),
      isf: (q) => fromLog(-Math.log1p(-q)),
      ...momentsFromRaw(rawMoment),
      rawMoment,
      mode: a * p > 1 ? ((a * p - 1) / (a + 1)) ** (1 / a) : 0,
      entropy: () => {
        // F^(1/p) = G is a beta variate: E log G = -1/p and E log(1 - G) = -H_p.
        const harmonic = digammaScalar(p + 1) + EULER_MASCHERONI;
        return (1 + 1 / a) * (harmonic - 1 / p) + (p + 1) / p - Math.log(a * p);
      },
    },
    0,
    positiveArg(fn, 'b', b)
  );
}

/**
 * Create a Frechet distribution (extreme value type II): `F(x) = exp(-((x - mu)/beta)^(-alpha))`.
 *
 * Wolfram: `FrechetDistribution[alpha, beta, mu]`. SciPy `invweibull(c, loc, scale)` has
 * `c = alpha`.
 *
 * @param alpha - Shape > 0, the tail exponent
 * @param beta - Scale > 0 (default 1)
 * @param mu - Location, the lower end of the support (default 0)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * frechetDist(2, 1).cdf(1); // 0.36787944117144233
 * ```
 */
export function frechetDist(alpha: number, beta: number = 1, mu: number = 0): Distribution {
  const fn = 'frechetDist';
  _noIgnoredOptions(fn, arguments, 3);
  alpha = positiveArg(fn, 'alpha', alpha);
  const rawMoment = (n: number): f64 => (alpha > n ? Math.exp(_lgamma(1 - n / alpha)) : Infinity);
  return defineContinuousFamily(
    {
      support: POSITIVE,
      logpdf: (x) =>
        x === 0 ? -Infinity : Math.log(alpha) - (1 + alpha) * Math.log(x) - x ** -alpha,
      cdf: (x) => Math.exp(-(x ** -alpha)),
      sf: (x) => -Math.expm1(-(x ** -alpha)),
      logcdf: (x) => -(x ** -alpha),
      quantile: (p) => (-Math.log(p)) ** (-1 / alpha),
      isf: (q) => (-Math.log1p(-q)) ** (-1 / alpha),
      ...momentsFromRaw(rawMoment),
      rawMoment,
      mode: (alpha / (1 + alpha)) ** (1 / alpha),
      entropy: () => 1 + EULER_MASCHERONI / alpha + EULER_MASCHERONI - Math.log(alpha),
      draw: (rng) => (-Math.log(openUniform(rng))) ** (-1 / alpha),
    },
    finiteArg(fn, 'mu', mu),
    positiveArg(fn, 'beta', beta)
  );
}

/**
 * Create a folded Cauchy distribution: the law of `|C + c|` for a standard Cauchy variate `C`. Its
 * mean and variance are infinite.
 *
 * SciPy: `foldcauchy(c, loc, scale)`.
 *
 * @param c - Shape >= 0, the location before the fold
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * foldedCauchyDist(1).quantile(0.5); // 1.4142135623730951
 * ```
 */
export function foldedCauchyDist(c: number, loc: number = 0, scale: number = 1): Distribution {
  const fn = 'foldedCauchyDist';
  _noIgnoredOptions(fn, arguments, 3);
  c = finiteArg(fn, 'c', c);
  if (c < 0) throw new RangeError(`${fn}: c must be non-negative`);
  const r2 = 1 + c * c;
  const pdf = (x: f64): f64 => (1 / (1 + (x - c) ** 2) + 1 / (1 + (x + c) ** 2)) / Math.PI;
  // F and S are the angle atan(x - c) + atan(x + c) and its supplement; the quantile is the
  // positive root of T x^2 +- 2 x - T r2 = 0 with T the tangent of the angle.
  const near = (angle: f64): f64 => {
    const t = Math.tan(angle);
    return (t * r2) / (1 + Math.sqrt(1 + t * t * r2));
  };
  const far = (angle: f64): f64 => {
    const cot = 1 / Math.tan(angle);
    return cot + Math.sqrt(cot * cot + r2);
  };
  const quantile = (p: f64): f64 => (p < 0.25 ? near(Math.PI * p) : far(Math.PI * (1 - p)));
  const isf = (q: f64): f64 => (q > 0.75 ? near(Math.PI * (1 - q)) : far(Math.PI * q));
  return defineContinuousFamily(
    {
      support: POSITIVE,
      pdf,
      logpdf: (x) => Math.log(pdf(x)),
      cdf: (x) => Math.atan2(2 * x, r2 - x * x) / Math.PI,
      sf: (x) => Math.atan2(2 * x, x * x - r2) / Math.PI,
      quantile,
      isf,
      mean: Infinity,
      variance: Infinity,
      skewness: NaN,
      kurtosis: NaN,
      mode: 3 * c * c > 1 ? Math.sqrt(2 * c * Math.sqrt(r2) - r2) : 0,
      draw: (rng) => quantile(openUniform(rng)),
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create a half-Cauchy distribution: the law of `|C|` for a standard Cauchy variate `C`.
 *
 * SciPy: `halfcauchy(loc, scale)`.
 *
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1); it is the median for `loc = 0`
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * halfCauchyDist().cdf(1); // 0.5
 * ```
 */
export function halfCauchyDist(loc: number = 0, scale: number = 1): Distribution {
  const fn = 'halfCauchyDist';
  _noIgnoredOptions(fn, arguments, 2);
  return foldedCauchyDist(0, finiteArg(fn, 'loc', loc), positiveArg(fn, 'scale', scale));
}

/** Mode of the folded normal density: the positive root of `x = c tanh(c x)`, or 0 for `c <= 1`. */
function foldedNormalMode(c: f64): f64 {
  if (c <= 1) return 0;
  let lo = 0;
  let hi = c;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2;
    if (mid === lo || mid === hi) break;
    if (c * Math.tanh(c * mid) > mid) lo = mid;
    else hi = mid;
  }
  return hi;
}

/**
 * Create a folded normal distribution: the law of `|Z + c|` for a standard normal `Z`.
 *
 * SciPy: `foldnorm(c, loc, scale)`. The law of `|N(mu, sigma)|` is
 * `foldedNormalDist(|mu|/sigma, 0, sigma)`.
 *
 * @param c - Shape >= 0, the location before the fold
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * foldedNormalDist(0).mean; // 0.7978845608...
 * ```
 */
export function foldedNormalDist(c: number, loc: number = 0, scale: number = 1): Distribution {
  const fn = 'foldedNormalDist';
  _noIgnoredOptions(fn, arguments, 3);
  c = finiteArg(fn, 'c', c);
  if (c < 0) throw new RangeError(`${fn}: c must be non-negative`);
  return defineContinuousFamily(
    {
      support: POSITIVE,
      logpdf: (x) => -LOG_ROOT_TWO_PI - 0.5 * (x - c) ** 2 + Math.log1p(Math.exp(-2 * c * x)),
      cdf: (x) => normalBetween(c + x, 2 * x),
      sf: (x) => normalSfStd(x - c) + normalSfStd(x + c),
      mode: foldedNormalMode(c),
      draw: (rng) => Math.abs(normalSampleRng(rng) + c),
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create a Gibrat distribution: the log-normal law with the log mean 0 and the log standard
 * deviation 1.
 *
 * SciPy: `gibrat(loc, scale)`.
 *
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1); it is the median for `loc = 0`
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * gibratDist().mean; // 1.6487212707001282
 * ```
 */
export function gibratDist(loc: number = 0, scale: number = 1): Distribution {
  const fn = 'gibratDist';
  _noIgnoredOptions(fn, arguments, 2);
  return withLocScale(
    logNormalDist(0, 1),
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create an exponentiated Weibull distribution: `F(x) = (1 - exp(-x^c))^a`.
 *
 * SciPy: `exponweib(a, c, loc, scale)`.
 *
 * @param a - Exponentiation shape > 0
 * @param c - Weibull shape > 0
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * exponentiatedWeibullDist(1, 1).cdf(1); // 0.6321205588285577
 * ```
 */
export function exponentiatedWeibullDist(
  a: number,
  c: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'exponentiatedWeibullDist';
  _noIgnoredOptions(fn, arguments, 4);
  a = positiveArg(fn, 'a', a);
  c = positiveArg(fn, 'c', c);
  /** `log(1 - exp(-y))`. */
  const logWeibull = (y: f64): f64 =>
    y > Math.LN2 ? Math.log1p(-Math.exp(-y)) : Math.log(-Math.expm1(-y));
  // `log(1 - exp(-x^c))`, also where x^c underflows.
  const logBase = (x: f64): f64 => {
    const ly = c * Math.log(x);
    return ly < -37 ? ly : logWeibull(x ** c);
  };
  // From log F: y = -log(1 - F^(1/a)).
  const fromLog = (lp: f64): f64 => {
    const lr = lp / a;
    if (lr < -37) return Math.exp(lr / c);
    return (lr < -Math.LN2 ? -Math.log1p(-Math.exp(lr)) : -Math.log(-Math.expm1(lr))) ** (1 / c);
  };
  const quantile = (p: f64): f64 => fromLog(Math.log(p));
  return defineContinuousFamily(
    {
      support: POSITIVE,
      logpdf: (x) => {
        const y = x ** c;
        const lx = Math.log(x);
        if (x === 0) return Math.log(a * c) + powerTerm(a * c - 1, lx);
        return Math.log(a * c) + powerTerm(a - 1, logBase(x)) + powerTerm(c - 1, lx) - y;
      },
      cdf: (x) => Math.exp(a * logBase(x)),
      sf: (x) => -Math.expm1(a * logBase(x)),
      logcdf: (x) => a * logBase(x),
      logsf: (x) => {
        const y = x ** c;
        return y > 40 ? Math.log(a) - y : Math.log(-Math.expm1(a * logBase(x)));
      },
      quantile,
      isf: (q) => fromLog(Math.log1p(-q)),
      mode: exponentiatedWeibullMode(a, c),
      entropy: () => {
        // Y = X^c has E Y = H_a, and 1 - exp(-Y) = U^(1/a).
        const mean = digammaScalar(a + 1) + EULER_MASCHERONI;
        const logY = averageOverUniform(
          (p) => Math.log(-Math.log1p(-(p ** (1 / a)))),
          (q) => Math.log(-Math.log(-Math.expm1(Math.log1p(-q) / a)))
        );
        return (a - 1) / a - ((c - 1) / c) * logY + mean - Math.log(a * c);
      },
      draw: (rng) => quantile(openUniform(rng)),
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/** Mode of the exponentiated Weibull density, from the zero of its slope in `y = x^c`. */
function exponentiatedWeibullMode(a: f64, c: f64): f64 {
  if (a * c <= 1) return 0;
  // d log f / d log x = c (a - 1) y / (exp(y) - 1) + (c - 1) - c y.
  const slope = (y: f64): f64 => (c * (a - 1) * y) / Math.expm1(y) + c - 1 - c * y;
  let lo = 0;
  let hi = 1;
  while (slope(hi) > 0 && hi < 1e6) hi *= 2;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (mid === lo || mid === hi) break;
    if (slope(mid) > 0) lo = mid;
    else hi = mid;
  }
  return hi ** (1 / c);
}

/**
 * Create a Smith-Bain exponential power distribution of lifetimes: `S(x) = exp(1 - exp(x^b))`.
 *
 * SciPy: `exponpow(b, loc, scale)`. It is not the symmetric exponential power law of Subbotin,
 * which is `exponentialPowerDist` (Wolfram) and `generalizedNormalDist` (SciPy `gennorm`).
 *
 * @param b - Shape > 0
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * smithBainDist(1).sf(1); // 0.1793740787...
 * ```
 */
export function smithBainDist(b: number, loc: number = 0, scale: number = 1): Distribution {
  const fn = 'smithBainDist';
  _noIgnoredOptions(fn, arguments, 3);
  b = positiveArg(fn, 'b', b);
  const fromHazard = (h: f64): f64 => Math.log1p(h) ** (1 / b);
  const slope = (y: f64): f64 => b - 1 + b * y - b * y * Math.exp(y);
  let mode = 0;
  if (b > 1) {
    let hi = 1;
    while (slope(hi) > 0 && hi < 1e6) hi *= 2;
    for (let i = 0; i < 100; i++) {
      const mid = (mode + hi) / 2;
      if (mid === mode || mid === hi) break;
      if (slope(mid) > 0) mode = mid;
      else hi = mid;
    }
  }
  return defineContinuousFamily(
    {
      support: POSITIVE,
      logpdf: (x) => {
        const y = x ** b;
        const h = Math.expm1(y);
        return h === Infinity ? -Infinity : Math.log(b) + powerTerm(b - 1, Math.log(x)) + y - h;
      },
      cdf: (x) => -Math.expm1(-Math.expm1(x ** b)),
      sf: (x) => Math.exp(-Math.expm1(x ** b)),
      logsf: (x) => -Math.expm1(x ** b),
      quantile: (p) => fromHazard(-Math.log1p(-p)),
      isf: (q) => fromHazard(-Math.log(q)),
      mode: mode ** (1 / b),
      entropy: () => ((1 - b) / b) * LOG_LOG_MEAN + 1 - GOMPERTZ_CONSTANT - Math.log(b),
      draw: (rng) => fromHazard(-Math.log(openUniform(rng))),
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create a generalized gamma distribution: the law of `G^(1/c)` for a gamma variate `G` with the
 * shape `a`. A negative `c` gives the inverse laws (`c = -1` is the inverse gamma law).
 *
 * SciPy: `gengamma(a, c, loc, scale)`.
 *
 * @param a - Shape > 0
 * @param c - Power, not 0
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * generalizedGammaDist(1, 2).cdf(1); // 0.6321205588... (a Weibull law)
 * ```
 */
export function generalizedGammaDist(
  a: number,
  c: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'generalizedGammaDist';
  _noIgnoredOptions(fn, arguments, 4);
  a = positiveArg(fn, 'a', a);
  c = finiteArg(fn, 'c', c);
  if (c === 0) throw new RangeError(`${fn}: c must not be 0`);
  const lg = _lgamma(a);
  const logC = Math.log(Math.abs(c));
  const rawMoment = (n: number): f64 =>
    a + n / c > 0 ? Math.exp(_lgamma(a + n / c) - lg) : Infinity;
  return defineContinuousFamily(
    {
      support: POSITIVE,
      logpdf: (x) => {
        if (x === 0 && c < 0) return -Infinity;
        return logC + powerTerm(a * c - 1, Math.log(x)) - x ** c - lg;
      },
      ...throughBase(
        gammaDist(a, 1),
        (x) => x ** c,
        (g) => g ** (1 / c),
        c < 0
      ),
      ...momentsFromRaw(rawMoment),
      rawMoment,
      mode: a * c > 1 || c < 0 ? (a - 1 / c) ** (1 / c) : 0,
      entropy: () => lg - logC + a + (1 / c - a) * digammaScalar(a),
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create the upper half of a generalized normal distribution: the density is proportional to
 * `exp(-x^beta)` for `x >= 0`.
 *
 * SciPy: `halfgennorm(beta, loc, scale)`.
 *
 * @param beta - Shape > 0
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * halfGeneralizedNormalDist(1).cdf(1); // 0.6321205588... (the exponential law)
 * ```
 */
export function halfGeneralizedNormalDist(
  beta: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'halfGeneralizedNormalDist';
  _noIgnoredOptions(fn, arguments, 3);
  beta = positiveArg(fn, 'beta', beta);
  const lg = _lgamma(1 / beta);
  const logNorm = Math.log(beta) - lg;
  const rawMoment = (n: number): f64 => Math.exp(_lgamma((n + 1) / beta) - lg);
  return defineContinuousFamily(
    {
      support: POSITIVE,
      logpdf: (x) => logNorm - x ** beta,
      ...throughBase(
        gammaDist(1 / beta, 1),
        (x) => x ** beta,
        (g) => g ** (1 / beta)
      ),
      ...momentsFromRaw(rawMoment),
      rawMoment,
      mode: 0,
      entropy: () => 1 / beta - logNorm,
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create a half-logistic distribution: the law of `|L|` for a standard logistic variate `L`.
 *
 * SciPy: `halflogistic(loc, scale)`.
 *
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * halfLogisticDist().mean; // 1.3862943611198906
 * ```
 */
export function halfLogisticDist(loc: number = 0, scale: number = 1): Distribution {
  const fn = 'halfLogisticDist';
  _noIgnoredOptions(fn, arguments, 2);
  const mean = 2 * Math.LN2;
  const quantile = (p: f64): f64 => 2 * Math.atanh(p);
  const isf = (q: f64): f64 => Math.log((2 - q) / q);
  return defineContinuousFamily(
    {
      support: POSITIVE,
      logpdf: (x) => Math.LN2 - x - 2 * Math.log1p(Math.exp(-x)),
      cdf: (x) => Math.tanh(x / 2),
      sf: (x) => (2 * Math.exp(-x)) / (1 + Math.exp(-x)),
      logsf: (x) => Math.LN2 - logOnePlusExp(x),
      quantile: (p) => (p < 0.5 ? quantile(p) : isf(1 - p)),
      isf,
      mean,
      variance: Math.PI ** 2 / 3 - mean * mean,
      mode: 0,
      entropy: () => 2 - Math.LN2,
      draw: (rng) => isf(openUniform(rng)),
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}
