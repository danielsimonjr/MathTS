import { _lgamma, besselIeScalar, digammaScalar } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type MultivariateDistribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { betaDist } from '../beta.js';
import { logNormalDist } from '../log-normal.js';
import { multivariateNormal } from '../multivariate-normal.js';
import { normalDist } from '../normal.js';
import { tDist } from '../student-t.js';
import { withLocScale } from '../family-core/distribution-builder.js';
import { dirichletLogDensity } from '../multivariate-families/dirichlet.js';
import { vectorSampler } from '../multivariate-families/vector-sampler.js';
import { finiteSample } from '../parametric-families/data-families.js';
import {
  openUniform,
  requireFinite,
  requirePositive,
} from '../parametric-families/family-helper.js';
import { inverseGammaDist } from '../parametric-families/lifetime-families.js';
import { gammaSampleRng, normalSampleRng } from '../../probability-laws/gamma-sample.js';
import { isDistribution } from '../../named-distributions/is-distribution.js';
import { marginalMethod, readPoint, type JointDistribution } from './joint-distribution.js';
import { jointFromDensity } from './numeric-joint.js';

const sumOf = (x: readonly number[]): number => x.reduce((s, v) => s + v, 0);
const dot = (a: readonly number[], b: readonly number[]): number =>
  a.reduce((s, v, i) => s + v * b[i], 0);

/**
 * Log-multinormal distribution: the law of `exp(Z)`, component by component, for a multivariate
 * normal `Z`. Wolfram: `LogMultinormalDistribution[mu, Sigma]`.
 *
 * @param mu - Mean of the logarithm
 * @param sigma - Covariance matrix of the logarithm, symmetric and positive definite
 * @returns A {@link JointDistribution} on the positive orthant
 *
 * @example
 * ```ts
 * logMultinormalDist([0, 0], [[1, 0], [0, 1]]).pdf([1, 1]); // 1 / (2 pi)
 * ```
 */
export function logMultinormalDist(mu: number[], sigma: number[][]): JointDistribution {
  const fn = 'logMultinormalDist';
  _noIgnoredOptions(fn, arguments, 2);
  const normal = multivariateNormal(mu, sigma);
  const { mean: m, cov: s } = normal;
  const logpdf = (point: number[]): f64 => {
    const x = readPoint(fn, point, m.length);
    if (x.some(Number.isNaN)) return NaN;
    if (!x.every((v) => v > 0 && v < Infinity)) return -Infinity;
    const y = x.map(Math.log);
    return normal.logpdf(y) - sumOf(y);
  };
  const mean = m.map((v, i) => Math.exp(v + s[i][i] / 2));
  return {
    dimension: m.length,
    discrete: false,
    logpdf,
    pdf: (x) => Math.exp(logpdf(x)),
    mean,
    cov: s.map((row, i) => row.map((v, j) => mean[i] * mean[j] * Math.expm1(v))),
    entropy: () => normal.entropy() + sumOf(m),
    marginal: marginalMethod(
      fn,
      m.length,
      (i) => logNormalDist(m[i], Math.sqrt(s[i][i])),
      (indices) =>
        logMultinormalDist(
          indices.map((i) => m[i]),
          indices.map((i) => indices.map((j) => s[i][j]))
        )
    ),
    sampleWith: vectorSampler((rng) => (normal.sampleWith?.(rng) ?? []).map(Math.exp)),
  };
}

/** A law, or a law with the number of independent copies of it. */
export type ProductFactor = Distribution | readonly [Distribution, number];

/**
 * Joint distribution of independent components. Wolfram: `ProductDistribution[dist1, dist2, ...]`,
 * where `[dist, n]` stands for `n` independent copies.
 *
 * @param factors - The laws of the components, all continuous or all discrete
 * @returns A {@link JointDistribution}
 *
 * @example
 * ```ts
 * productDist([normalDist(0, 1), 2]).pdf([0, 0]); // 1 / (2 pi)
 * ```
 */
export function productDist(...factors: ProductFactor[]): JointDistribution {
  const fn = 'productDist';
  const laws = factors.flatMap((f): Distribution[] => {
    const [law, copies]: readonly unknown[] = Array.isArray(f) ? f : [f, 1];
    if (!isDistribution(law)) throw new TypeError(`${fn}: every factor must be a distribution`);
    if (typeof copies !== 'number' || !Number.isInteger(copies) || copies < 1) {
      throw new RangeError(`${fn}: the number of copies must be a positive integer`);
    }
    return new Array<Distribution>(copies).fill(law);
  });
  if (laws.length === 0) throw new RangeError(`${fn}: at least one factor is necessary`);
  const discrete = laws[0].kind === 'discrete';
  if (laws.some((d) => (d.kind === 'discrete') !== discrete)) {
    throw new TypeError(`${fn}: the factors must be all continuous or all discrete`);
  }
  const logpdf = (point: number[]): f64 => {
    const terms = readPoint(fn, point, laws.length).map((v, i) => laws[i].logpdf(v));
    // -Infinity wins over a pole of another factor; NaN stays NaN.
    if (terms.some(Number.isNaN)) return NaN;
    return terms.includes(-Infinity) ? -Infinity : sumOf(terms);
  };
  return {
    dimension: laws.length,
    discrete,
    logpdf,
    pdf: (x) => Math.exp(logpdf(x)),
    mean: laws.map((d) => d.mean),
    cov: laws.map((d, i) => laws.map((_, j) => (i === j ? d.variance : 0))),
    entropy: () => sumOf(laws.map((d) => d.entropy())),
    marginal: marginalMethod(
      fn,
      laws.length,
      (i) => laws[i],
      (indices) => productDist(...indices.map((i) => laws[i]))
    ),
    sampleWith: vectorSampler((rng) =>
      laws.map((d) => d.sampleWith?.(rng) ?? d.quantile(openUniform(rng)))
    ),
  };
}

/** A normal-inverse-gamma distribution of `[x, s2]`. */
export interface NormalInverseGammaDistribution extends JointDistribution {
  /** Variances of `x` and of `s2`. */
  readonly variance: [number, number];
}

/**
 * Normal-inverse-gamma distribution of a pair `[x, s2]`: `s2` has an inverse gamma law with the
 * shape `a` and the scale `b`, and `x` given `s2` is normal with the mean `mu` and the variance
 * `s2 / lambda`. It is the conjugate prior of a normal law with both parameters unknown.
 * SciPy: `normal_inverse_gamma(mu, lmbda, a, b)`.
 *
 * @param mu - Location of `x` (default 0)
 * @param lambda - Precision factor > 0 (default 1)
 * @param a - Shape > 0 (default 1)
 * @param b - Scale > 0 (default 1)
 * @returns A {@link NormalInverseGammaDistribution}
 *
 * @example
 * ```ts
 * normalInverseGammaDist(1, 2, 3, 4).mean; // [1, 2]
 * ```
 */
export function normalInverseGammaDist(
  mu: number = 0,
  lambda: number = 1,
  a: number = 1,
  b: number = 1
): NormalInverseGammaDistribution {
  const fn = 'normalInverseGammaDist';
  _noIgnoredOptions(fn, arguments, 4);
  mu = _numberArg(fn, 'mu', mu);
  lambda = _numberArg(fn, 'lambda', lambda);
  a = _numberArg(fn, 'a', a);
  b = _numberArg(fn, 'b', b);
  requireFinite(fn, 'mu', mu);
  requirePositive(fn, 'lambda', lambda);
  requirePositive(fn, 'a', a);
  requirePositive(fn, 'b', b);
  const logNorm = 0.5 * Math.log(lambda / (2 * Math.PI)) + a * Math.log(b) - _lgamma(a);
  const logpdf = (point: number[]): f64 => {
    const [x, s2] = readPoint(fn, point, 2);
    if (Number.isNaN(x) || Number.isNaN(s2)) return NaN;
    if (!(s2 > 0) || !Number.isFinite(x) || s2 === Infinity) return -Infinity;
    return logNorm - (a + 1.5) * Math.log(s2) - (b + (lambda * (x - mu) ** 2) / 2) / s2;
  };
  const scaleLaw = inverseGammaDist(a, b);
  const variance: [f64, f64] = [
    a > 1 ? b / (lambda * (a - 1)) : a > 0.5 ? Infinity : NaN,
    scaleLaw.variance,
  ];
  const mean = [a > 0.5 ? mu : NaN, scaleLaw.mean];
  const one = (i: number): Distribution =>
    i === 0 ? withLocScale(tDist(2 * a), mu, Math.sqrt(b / (a * lambda))) : scaleLaw;
  const law: NormalInverseGammaDistribution = {
    dimension: 2,
    discrete: false,
    logpdf,
    pdf: (x) => Math.exp(logpdf(x)),
    mean,
    variance,
    cov: [
      [variance[0], a > 1 ? 0 : NaN],
      [a > 1 ? 0 : NaN, variance[1]],
    ],
    // E[ln s2] = ln b - digamma(a), E[1 / s2] = a / b and E[(x - mu)^2 / s2] = 1 / lambda.
    entropy: () => -logNorm + (a + 1.5) * (Math.log(b) - digammaScalar(a)) + a + 0.5,
    marginal: marginalMethod(fn, 2, one, (indices) => {
      if (indices.length === 1) return productDist(one(indices[0]));
      return indices[0] === 0 ? law : swapPair(law, one);
    }),
    sampleWith: vectorSampler((rng) => {
      const s2 = b / gammaSampleRng(a, rng);
      return [mu + Math.sqrt(s2 / lambda) * normalSampleRng(rng), s2];
    }),
  };
  return law;
}

/** The same pair in the other order. */
function swapPair(law: JointDistribution, one: (i: number) => Distribution): JointDistribution {
  const swap = (x: number[]): number[] => [x[1], x[0]];
  const swapped: JointDistribution = {
    ...law,
    logpdf: (x) => law.logpdf(swap(x)),
    pdf: (x) => law.pdf(swap(x)),
    mean: swap(law.mean),
    cov: [
      [law.cov[1][1], law.cov[1][0]],
      [law.cov[0][1], law.cov[0][0]],
    ],
    marginal: marginalMethod(
      'marginal',
      2,
      (i) => one(1 - i),
      (indices) =>
        indices.length === 1 ? productDist(one(1 - indices[0])) : indices[0] === 0 ? swapped : law
    ),
    sampleWith: vectorSampler((rng) => swap(law.sampleWith(rng))),
  };
  return swapped;
}

/** A distribution on the unit sphere. */
export interface SphereDistribution extends MultivariateDistribution {
  /** Dimension of the space; the sphere has one dimension less. */
  readonly dimension: number;
  /** Synchronous sampling of unit vectors. */
  sampleWith: NonNullable<MultivariateDistribution['sampleWith']>;
}

/** A von Mises-Fisher distribution. */
export interface VonMisesFisherDistribution extends SphereDistribution {
  /** Mean direction. */
  readonly mu: number[];
  /** Concentration. */
  readonly kappa: number;
}

/** Validate a dimension. */
function sphereDimension(fn: string, dimension: number, min: number): number {
  dimension = _numberArg(fn, 'dimension', dimension);
  if (!Number.isInteger(dimension) || dimension < min || dimension > 1e6) {
    throw new RangeError(`${fn}: the dimension must be an integer of at least ${min}`);
  }
  return dimension;
}

/** A uniform unit vector. */
function randomDirection(dimension: number, rng: () => number): number[] {
  for (;;) {
    const z = Array.from({ length: dimension }, () => normalSampleRng(rng));
    const r = Math.hypot(...z);
    if (r > 0) return z.map((v) => v / r);
  }
}

/** Check that `x` is a unit vector. */
function readDirection(fn: string, point: ArrayLike<number>, dimension: number): number[] {
  const x = readPoint(fn, point, dimension);
  if (!x.some(Number.isNaN) && Math.abs(Math.hypot(...x) - 1) > 1e-8) {
    throw new RangeError(`${fn}: a point must be a unit vector`);
  }
  return x;
}

/** `ln` of the area of the unit sphere in `d` dimensions. */
const logSphereArea = (d: number): f64 => Math.LN2 + (d / 2) * Math.log(Math.PI) - _lgamma(d / 2);

/**
 * Uniform distribution on the unit sphere of `dimension` dimensions.
 * SciPy: `uniform_direction(dim)`.
 *
 * @param dimension - Dimension of the space, at least 1 (dimension 1 gives the points -1 and 1)
 * @returns A {@link SphereDistribution}; its density is with respect to the area of the sphere
 *
 * @example
 * ```ts
 * uniformDirectionDist(3).pdf([0, 0, 1]); // 1 / (4 pi)
 * ```
 */
export function uniformDirectionDist(dimension: number): SphereDistribution {
  const fn = 'uniformDirectionDist';
  _noIgnoredOptions(fn, arguments, 1);
  const d = sphereDimension(fn, dimension, 1);
  const level = -logSphereArea(d);
  const logpdf = (x: number[]): f64 => (readDirection(fn, x, d).some(Number.isNaN) ? NaN : level);
  return {
    dimension: d,
    logpdf,
    pdf: (x) => Math.exp(logpdf(x)),
    mean: new Array<number>(d).fill(0),
    cov: Array.from({ length: d }, (_, i) =>
      Array.from({ length: d }, (__, j) => (i === j ? 1 / d : 0))
    ),
    entropy: () => -level,
    sampleWith: vectorSampler((rng) => randomDirection(d, rng)),
  };
}

/** `I_(nu+1)(x) / I_nu(x)` by the continued fraction, which has no overflow for any order. */
function besselRatio(nu: f64, x: f64): f64 {
  if (x === 0) return 0;
  // Modified Lentz for 1 / (2 (nu+1)/x + 1 / (2 (nu+2)/x + ...)).
  let f = 1e-300;
  let c = f;
  let d = 0;
  for (let k = 1; k < 100_000; k++) {
    const b = (2 * (nu + k)) / x;
    d = 1 / (b + d);
    c = b + 1 / c;
    const step = c * d;
    f *= step;
    if (Math.abs(step - 1) < 1e-16) break;
  }
  return f;
}

/** `ln(I_nu(x) e^-x)`, by the power series where the scaled value underflows. */
function logScaledBesselI(nu: f64, x: f64): f64 {
  const direct = besselIeScalar(nu, x);
  if (direct > 1e-280) return Math.log(direct);
  let term = 1;
  let total = 1;
  for (let k = 1; k < 100_000; k++) {
    term *= (x * x) / (4 * k * (nu + k));
    total += term;
    if (term < 1e-17 * total) break;
  }
  return nu * Math.log(x / 2) - _lgamma(nu + 1) + Math.log(total) - x;
}

/**
 * Von Mises-Fisher distribution on the unit sphere, with the density proportional to
 * `exp(kappa mu . x)`. SciPy: `vonmises_fisher(mu, kappa)`.
 *
 * @param mu - Mean direction, a unit vector with at least 2 components
 * @param kappa - Concentration > 0
 * @returns A {@link VonMisesFisherDistribution}
 *
 * @example
 * ```ts
 * vonMisesFisherDist([0, 0, 1], 2).pdf([0, 0, 1]); // 2 / (2 pi (1 - e^-4)) = 0.32424...
 * ```
 */
export function vonMisesFisherDist(
  mu: ArrayLike<number>,
  kappa: number
): VonMisesFisherDistribution {
  const fn = 'vonMisesFisherDist';
  _noIgnoredOptions(fn, arguments, 2);
  const center = finiteSample(fn, mu, 'mu');
  const d = sphereDimension(fn, center.length, 2);
  readDirection(fn, center, d);
  kappa = _numberArg(fn, 'kappa', kappa);
  requirePositive(fn, 'kappa', kappa);
  const nu = d / 2 - 1;
  // ln of the density at mu.
  const top = nu * Math.log(kappa) - (d / 2) * Math.log(2 * Math.PI) - logScaledBesselI(nu, kappa);
  const ratio = besselRatio(nu, kappa);
  const logpdf = (point: number[]): f64 => {
    const x = readDirection(fn, point, d);
    // mu . x - 1 = -|x - mu|^2 / 2 has no cancellation near mu.
    return top - (kappa * sumOf(x.map((v, i) => (v - center[i]) ** 2))) / 2;
  };
  const along = 1 - ratio * ratio - ((d - 1) * ratio) / kappa;
  const across = ratio / kappa;
  return {
    mu: center,
    kappa,
    dimension: d,
    logpdf,
    pdf: (x) => Math.exp(logpdf(x)),
    mean: center.map((v) => ratio * v),
    cov: center.map((a, i) =>
      center.map((b, j) => (along - across) * a * b + (i === j ? across : 0))
    ),
    entropy: () => -top + kappa * (1 - ratio),
    sampleWith: vectorSampler((rng) => {
      // Wood (1994): the component along mu by rejection, the rest uniform.
      const b = (d - 1) / (2 * kappa + Math.sqrt(4 * kappa * kappa + (d - 1) ** 2));
      const x0 = (1 - b) / (1 + b);
      const c = kappa * x0 + (d - 1) * Math.log1p(-x0 * x0);
      let w = 0;
      for (;;) {
        const g = gammaSampleRng((d - 1) / 2, rng);
        const z = g / (g + gammaSampleRng((d - 1) / 2, rng));
        w = (1 - (1 + b) * z) / (1 - (1 - b) * z);
        if (kappa * w + (d - 1) * Math.log1p(-x0 * w) - c >= Math.log(openUniform(rng))) break;
      }
      for (;;) {
        const v = randomDirection(d, rng);
        const t = dot(v, center);
        const u = v.map((e, i) => e - t * center[i]);
        const r = Math.hypot(...u);
        if (r > 1e-8) return u.map((e, i) => w * center[i] + Math.sqrt(1 - w * w) * (e / r));
      }
    }),
  };
}

/** Entropy of a normal law with the variance `v`: the largest one that the variance allows. */
const normalEntropy = (v: f64): f64 => 0.5 * (1 + Math.log(2 * Math.PI * v));

/**
 * Marginal distribution of a joint distribution. Wolfram: `MarginalDistribution[dist, k]` and
 * `MarginalDistribution[dist, {k1, k2, ...}]`; the indices here start at 0.
 *
 * A law with its own `marginal` method gives an exact result. For any other density the remaining
 * components are integrated numerically, which is possible for up to 3 of them.
 *
 * @param dist - A joint distribution
 * @param which - An index gives a univariate {@link Distribution}, an array of indices a joint law
 *
 * @example
 * ```ts
 * marginalDist(multivariateNormal([1, 2], [[1, 0.5], [0.5, 4]]), 1).std; // 2
 * ```
 */
export function marginalDist(dist: MultivariateDistribution, which: number): Distribution;
export function marginalDist(
  dist: MultivariateDistribution,
  which: readonly number[]
): MultivariateDistribution;
export function marginalDist(
  dist: MultivariateDistribution,
  which: number | readonly number[]
): Distribution | MultivariateDistribution {
  const fn = 'marginalDist';
  _noIgnoredOptions(fn, arguments, 2);
  if (dist === null || typeof dist !== 'object' || typeof dist.logpdf !== 'function') {
    throw new TypeError(`${fn}: dist must be a multivariate distribution`);
  }
  const isJoint = (d: object): d is JointDistribution => 'dimension' in d && 'marginal' in d;
  if (isJoint(dist)) {
    return typeof which === 'number' ? dist.marginal(which) : dist.marginal(which);
  }
  const k = dist.mean.length;
  const several = typeof which === 'number' ? [which] : Array.from(which);
  if ('alpha' in dist && Array.isArray(dist.alpha)) return dirichletMarginal(fn, dist.alpha, which);
  if ('marginal' in dist && typeof dist.marginal === 'function') {
    const law = dist.marginal(several) as MultivariateDistribution;
    if (typeof which !== 'number') return law;
    // Only a normal law has the entropy bound of its variance.
    const [m, v] = [law.mean[0], law.cov[0][0]];
    if (Math.abs(law.entropy() - normalEntropy(v)) < 1e-12 * (1 + Math.abs(normalEntropy(v)))) {
      return normalDist(m, Math.sqrt(v));
    }
    return jointFromDensity(fn, law.pdf, [[-Infinity, Infinity]], law).marginal(0);
  }
  const everywhere = Array.from({ length: k }, (): [f64, f64] => [-Infinity, Infinity]);
  const joint = jointFromDensity(fn, dist.pdf, everywhere, dist);
  return typeof which === 'number' ? joint.marginal(which) : joint.marginal(which);
}

/** Marginals of a Dirichlet law: a beta law, or a Dirichlet law with the other parameters merged. */
function dirichletMarginal(
  fn: string,
  alpha: readonly number[],
  which: number | readonly number[]
): Distribution | JointDistribution {
  const total = sumOf(alpha);
  const build = (indices: readonly number[]): JointDistribution => {
    const a = indices.map((i) => alpha[i]);
    const rest = total - sumOf(a);
    const whole = indices.length === alpha.length;
    const parameters = whole ? a : [...a, rest];
    const logpdf = (point: number[]): f64 => {
      const x = readPoint(fn, point, a.length);
      if (x.some(Number.isNaN)) return NaN;
      const left = 1 - sumOf(x);
      if (x.some((v) => v < 0) || left < (whole ? -1e-8 : 0)) return -Infinity;
      return dirichletLogDensity(fn, whole ? x : [...x, left], parameters);
    };
    const mean = a.map((v) => v / total);
    return {
      dimension: a.length,
      discrete: false,
      logpdf,
      pdf: (x) => Math.exp(logpdf(x)),
      mean,
      cov: mean.map((m, i) => mean.map((v, j) => ((i === j ? m : 0) - m * v) / (total + 1))),
      entropy: () => {
        let h = -_lgamma(total) + (total - parameters.length) * digammaScalar(total);
        for (const v of parameters) h += _lgamma(v) - (v - 1) * digammaScalar(v);
        return h;
      },
      marginal: marginalMethod(
        fn,
        a.length,
        (i) => betaDist(a[i], total - a[i]),
        (inner) => build(inner.map((i) => indices[i]))
      ),
      sampleWith: vectorSampler((rng) => {
        const g = parameters.map((v) => gammaSampleRng(v, rng));
        const s = sumOf(g);
        return g.slice(0, a.length).map((v) => v / s);
      }),
    };
  };
  const pick = marginalMethod(fn, alpha.length, (i) => betaDist(alpha[i], total - alpha[i]), build);
  return typeof which === 'number' ? pick(which) : pick(which);
}
