import { digammaScalar, lgammaScalar } from '@danielsimonjr/mathts-core/special';
import { type Distribution, type MultivariateDistribution, type f64 } from '../types.js';
import { betaDist } from '../beta.js';
import { gammaSampleRng } from '../../probability-laws/gamma-sample.js';
import { finiteSample } from '../parametric-families/data-families.js';
import { vectorSampler } from './vector-sampler.js';

/** A Dirichlet distribution on the probability simplex. */
export interface DirichletDistribution extends MultivariateDistribution {
  /** Concentration parameters. */
  readonly alpha: number[];
  /** Variance of each component (the diagonal of `cov`). */
  readonly variance: number[];
  /** Mode, `(alpha_i - 1)/(sum(alpha) - k)`; `NaN` entries when some `alpha_i <= 1`. */
  readonly mode: number[];
  /** Marginal distribution of component `i`: Beta(`alpha_i`, `sum(alpha) - alpha_i`). */
  marginal: (i: number) => Distribution;
  /** Synchronous sampling. */
  sampleWith: NonNullable<MultivariateDistribution['sampleWith']>;
}

/**
 * Log density of a Dirichlet law at a point of the simplex. A boundary point gives `-Infinity`,
 * or `Infinity` where a concentration is below 1.
 */
export function dirichletLogDensity(fn: string, x: readonly f64[], alpha: readonly f64[]): f64 {
  if (x.length !== alpha.length) {
    throw new Error(`${fn}: x length ${x.length} must match alpha length ${alpha.length}`);
  }
  let sum = 0;
  for (const xi of x) {
    if (!(xi >= 0) || !(xi <= 1)) {
      throw new Error(`${fn}: x must lie on the simplex (each component in [0, 1])`);
    }
    sum += xi;
  }
  if (Math.abs(sum - 1) > 1e-8) throw new Error(`${fn}: x components must sum to 1`);
  // log B(alpha) = sum log Gamma(alpha_i) - log Gamma(sum alpha_i)
  let total = 0;
  let logB = 0;
  for (const a of alpha) {
    logB += lgammaScalar(a);
    total += a;
  }
  logB -= lgammaScalar(total);
  let logpdf = -logB;
  for (let i = 0; i < x.length; i++) {
    const power = alpha[i] - 1;
    // 0^0 is 1, so it adds 0; x_i = 0 with alpha_i > 1 gives the density 0.
    if (power !== 0) logpdf += power * Math.log(x[i]);
  }
  return logpdf;
}

/**
 * Create a Dirichlet distribution object: density, moments, entropy, marginals and sampling.
 *
 * SciPy: `scipy.stats.dirichlet(alpha)`; Wolfram: `DirichletDistribution[alpha]` (which drops the
 * last coordinate, here a point has all `k` coordinates and the sum 1).
 *
 * @param alpha - At least two concentration parameters > 0
 * @returns A {@link DirichletDistribution}
 *
 * @example
 * ```ts
 * dirichletDist([2, 3, 5]).mean; // [0.2, 0.3, 0.5]
 * ```
 */
export function dirichletDist(alpha: ArrayLike<number>): DirichletDistribution {
  const fn = 'dirichletDist';
  const a = finiteSample(fn, alpha, 'alpha');
  if (a.length < 2) throw new RangeError(`${fn}: alpha must have at least 2 entries`);
  if (a.some((v) => !(v > 0))) throw new RangeError(`${fn}: every alpha must be positive`);
  const k = a.length;
  const total = a.reduce((s, v) => s + v, 0);
  const mean = a.map((v) => v / total);
  const cov = a.map((ai, i) =>
    a.map((aj, j) => (i === j ? ai * (total - ai) : -ai * aj) / (total * total * (total + 1)))
  );
  const logpdf = (x: number[]): f64 => dirichletLogDensity(fn, x, a);
  return {
    alpha: a,
    mean,
    cov,
    variance: cov.map((row, i) => row[i]),
    mode: a.map((v) => (a.every((w) => w > 1) ? (v - 1) / (total - k) : NaN)),
    logpdf,
    pdf: (x) => Math.exp(logpdf(x)),
    entropy: () => {
      let h = -lgammaScalar(total) + (total - k) * digammaScalar(total);
      for (const v of a) h += lgammaScalar(v) - (v - 1) * digammaScalar(v);
      return h;
    },
    marginal: (i) => {
      if (!Number.isInteger(i) || i < 0 || i >= k) {
        throw new RangeError(`${fn}: marginal index must be an integer from 0 to ${k - 1}`);
      }
      return betaDist(a[i], total - a[i]);
    },
    sampleWith: vectorSampler((uniform) => {
      const g = a.map((v) => gammaSampleRng(v, uniform));
      const s = g.reduce((acc, v) => acc + v, 0);
      return g.map((v) => v / s);
    }),
  };
}
