import { digammaScalar } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions } from '../arguments.js';
import { betaDist } from '../beta.js';
import { quadGK } from '../family-core/quadrature.js';
import { logGammaincScalar } from '../family-core/tail-math.js';
import {
  defineContinuousFamily,
  openUniform,
  shapeFromRawMoments,
} from '../parametric-families/family-helper.js';
import { gammaSampleRng } from '../../probability-laws/gamma-sample.js';
import { drawFromLaw, finiteArg, positiveArg, powerTerm, xMinusSin } from './law-helpers.js';

const PI = Math.PI;

/**
 * Create an anglit distribution: the density `cos(2x)` on `[-pi/4, pi/4]`.
 *
 * SciPy: `anglit(loc, scale)`.
 *
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * anglitDist().cdf(0); // about 0.5
 * ```
 */
export function anglitDist(loc: number = 0, scale: number = 1): Distribution {
  const fn = 'anglitDist';
  _noIgnoredOptions(fn, arguments, 2);
  const end = PI / 4;
  return defineContinuousFamily(
    {
      support: [-end, end],
      logpdf: (x) => Math.log(Math.sin(2 * (end - Math.abs(x)))),
      pdf: (x) => Math.sin(2 * (end - Math.abs(x))),
      cdf: (x) => Math.sin(x + end) ** 2,
      sf: (x) => Math.sin(end - x) ** 2,
      quantile: (p) => Math.asin(Math.sqrt(p)) - end,
      isf: (q) => end - Math.asin(Math.sqrt(q)),
      mean: 0,
      variance: PI ** 2 / 16 - 0.5,
      skewness: 0,
      kurtosis: (-2 * (PI ** 4 - 96)) / (PI ** 2 - 8) ** 2,
      mode: 0,
      entropy: () => 1 - Math.LN2,
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create an arcsine distribution on `[a, b]`: `F(x) = (2/pi) asin(sqrt((x - a)/(b - a)))`.
 *
 * SciPy `arcsine(loc, scale)` has `a = loc` and `b = loc + scale`; Wolfram writes
 * `ArcSinDistribution[{a, b}]`, whose default interval is `[-1, 1]`, not `[0, 1]`.
 *
 * @param a - Lower end (default 0)
 * @param b - Upper end > a (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * arcsineDist().cdf(0.25); // 0.33333333333...
 * ```
 */
export function arcsineDist(a: number = 0, b: number = 1): Distribution {
  const fn = 'arcsineDist';
  _noIgnoredOptions(fn, arguments, 2);
  a = finiteArg(fn, 'a', a);
  b = finiteArg(fn, 'b', b);
  if (!(b > a)) throw new RangeError(`${fn}: b must be above a`);
  const width = b - a;
  // Both functions take the distance to an end, so points near b keep their digits.
  const share = (t: f64): f64 => (2 / PI) * Math.asin(Math.sqrt(t / width));
  const fromShare = (p: f64): f64 => width * Math.sin((PI / 2) * p) ** 2;
  const quantile = (p: f64): f64 => (p <= 0.5 ? a + fromShare(p) : b - fromShare(1 - p));
  return defineContinuousFamily({
    support: [a, b],
    logpdf: (x) => -Math.log(PI) - 0.5 * (Math.log(x - a) + Math.log(b - x)),
    pdf: (x) => 1 / (PI * Math.sqrt(x - a) * Math.sqrt(b - x)),
    cdf: (x) => (x - a < width / 2 ? share(x - a) : 1 - share(b - x)),
    sf: (x) => (x - a < width / 2 ? 1 - share(x - a) : share(b - x)),
    quantile,
    isf: (q) => (q <= 0.5 ? b - fromShare(q) : a + fromShare(1 - q)),
    mean: a + width / 2,
    variance: width ** 2 / 8,
    skewness: 0,
    kurtosis: -1.5,
    mode: a,
    entropy: () => Math.log((PI / 4) * width),
    draw: (rng) => quantile(rng()),
  });
}

/**
 * Create an ARGUS distribution on `[0, 1]`: the density is proportional to
 * `x sqrt(1 - x^2) exp(-chi^2 (1 - x^2) / 2)`.
 *
 * SciPy: `argus(chi, loc, scale)`.
 *
 * @param chi - Shape > 0
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * argusDist(1).mean; // 0.6187026683...
 * ```
 */
export function argusDist(chi: number, loc: number = 0, scale: number = 1): Distribution {
  const fn = 'argusDist';
  _noIgnoredOptions(fn, arguments, 3);
  chi = positiveArg(fn, 'chi', chi);
  const c2 = chi * chi;
  const top = c2 / 2;
  // Y = chi^2 (1 - X^2) / 2 is a gamma(3/2) variate below `top`.
  const logMass = logGammaincScalar(1.5, top);
  const logNorm = 3 * Math.log(chi) - 0.5 * Math.log(PI / 2) - logMass;
  const logpdf = (x: f64): f64 => {
    const w = (1 - x) * (1 + x);
    return logNorm + Math.log(x) + 0.5 * Math.log(w) - 0.5 * c2 * w;
  };
  const sf = (x: f64): f64 => Math.exp(logGammaincScalar(1.5, top * (1 - x) * (1 + x)) - logMass);
  const cdf = (x: f64): f64 => {
    const upper = sf(x);
    if (upper < 0.5) return 1 - upper;
    return quadGK((t) => Math.exp(logpdf(t)), 0, x, { absTol: 0, relTol: 1e-14 });
  };
  const root = Math.hypot(c2, 2);
  const modeSquared = c2 < 2 ? 2 / (2 - c2 + root) : (c2 - 2 + root) / (2 * c2);
  const draw = (rng: () => number): f64 => {
    let y: f64;
    if (top > 1) {
      do y = gammaSampleRng(1.5, rng);
      while (y > top);
    } else {
      do y = top * openUniform(rng) ** (2 / 3);
      while (rng() > Math.exp(-y));
    }
    return Math.sqrt(1 - y / top);
  };
  return defineContinuousFamily(
    {
      support: [0, 1],
      logpdf,
      cdf,
      sf,
      mode: Math.sqrt(modeSquared),
      draw,
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create a Bradford distribution on `[0, 1]`: the density is proportional to `1 / (1 + c x)`.
 *
 * SciPy: `bradford(c, loc, scale)`.
 *
 * @param c - Shape > 0
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * bradfordDist(3).cdf(1 / 3); // 0.5
 * ```
 */
export function bradfordDist(c: number, loc: number = 0, scale: number = 1): Distribution {
  const fn = 'bradfordDist';
  _noIgnoredOptions(fn, arguments, 3);
  c = positiveArg(fn, 'c', c);
  const k = Math.log1p(c);
  return defineContinuousFamily(
    {
      support: [0, 1],
      logpdf: (x) => Math.log(c / k) - Math.log1p(c * x),
      pdf: (x) => c / (k * (1 + c * x)),
      cdf: (x) => Math.log1p(c * x) / k,
      sf: (x) => Math.log1p((c * (1 - x)) / (1 + c * x)) / k,
      quantile: (p) => Math.expm1(p * k) / c,
      isf: (q) => 1 + ((1 + c) * Math.expm1(-q * k)) / c,
      mode: 0,
      entropy: () => k / 2 - Math.log(c / k),
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create a cosine distribution: the density `(1 + cos x) / (2 pi)` on `[-pi, pi]`.
 *
 * SciPy: `cosine(loc, scale)`.
 *
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * cosineDist().variance; // 1.2898681336964528
 * ```
 */
export function cosineDist(loc: number = 0, scale: number = 1): Distribution {
  const fn = 'cosineDist';
  _noIgnoredOptions(fn, arguments, 2);
  const cdf = (x: f64): f64 => xMinusSin(x + PI) / (2 * PI);
  const pdf = (x: f64): f64 => Math.cos(x / 2) ** 2 / PI;
  const base = betaDist(1.5, 1.5);
  return defineContinuousFamily(
    {
      support: [-PI, PI],
      logpdf: (x) => Math.log(pdf(x)),
      pdf,
      cdf,
      sf: (x) => cdf(-x),
      mean: 0,
      variance: PI ** 2 / 3 - 2,
      skewness: 0,
      kurtosis: (-6 * (PI ** 4 - 90)) / (5 * (PI ** 2 - 6) ** 2),
      mode: 0,
      entropy: () => Math.log(4 * PI) - 1,
      // sin^2((X + pi)/4) is a beta(3/2, 3/2) variate.
      draw: (rng) => 4 * Math.asin(Math.sqrt(drawFromLaw(base, rng))) - PI,
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}

/**
 * Create a generalized half-logistic distribution on `[0, 1/c]`:
 * `F(x) = (1 - w)/(1 + w)` with `w = (1 - c x)^(1/c)`.
 *
 * SciPy: `genhalflogistic(c, loc, scale)`.
 *
 * @param c - Shape > 0
 * @param loc - Location shift (default 0)
 * @param scale - Scale > 0 (default 1)
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * generalizedHalfLogisticDist(1).cdf(0.5); // 0.3333333333333333
 * ```
 */
export function generalizedHalfLogisticDist(
  c: number,
  loc: number = 0,
  scale: number = 1
): Distribution {
  const fn = 'generalizedHalfLogisticDist';
  _noIgnoredOptions(fn, arguments, 3);
  c = positiveArg(fn, 'c', c);
  const logW = (x: f64): f64 => Math.log1p(-c * x) / c;
  const fromLogW = (lw: f64): f64 => -Math.expm1(c * lw) / c;
  /** `E[W^s]` for `W = (1 - c X)^(1/c)`, which has the density `2 / (1 + w)^2` on [0, 1]. */
  const power = (s: f64): f64 => s * (digammaScalar((s + 1) / 2) - digammaScalar(s / 2)) - 1;
  // For c < 1 the density is bounded, and quadrature avoids the cancellation in 1 - W^c.
  const closed = c < 1 ? undefined : shapeFromRawMoments((k) => power(k * c));
  return defineContinuousFamily(
    {
      support: [0, 1 / c],
      logpdf: (x) => {
        const lw = logW(x);
        return Math.LN2 + powerTerm(1 - c, lw) - 2 * Math.log1p(Math.exp(lw));
      },
      cdf: (x) => -Math.tanh(logW(x) / 2),
      sf: (x) => {
        const w = Math.exp(logW(x));
        return (2 * w) / (1 + w);
      },
      quantile: (p) => fromLogW(-2 * Math.atanh(p)),
      isf: (q) => fromLogW(Math.log(q / (2 - q))),
      ...(closed && {
        mean: (1 - closed.mean) / c,
        variance: closed.variance / (c * c),
        skewness: -closed.skewness,
        kurtosis: closed.kurtosis,
      }),
      mode: c < 1 ? fromLogW(Math.log1p(-c) - Math.log1p(c)) : 1 / c,
      entropy: () => 2 - (1 + 2 * c) * Math.LN2,
    },
    finiteArg(fn, 'loc', loc),
    positiveArg(fn, 'scale', scale)
  );
}
