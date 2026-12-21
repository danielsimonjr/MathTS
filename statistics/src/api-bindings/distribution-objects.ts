/**
 * Distribution Objects
 *
 * Each factory function returns an object with .pdf(x), .cdf(x),
 * .quantile(p), .mean, .variance, .sample() and .sampleN(n, opts?) methods.
 *
 * Supported distributions:
 * - normalDist, betaDist, binomialDist, chiSquaredDist
 * - exponentialDist, fDist, gammaDist, logNormalDist
 * - poissonDist, tDist, uniformDist, weibullDist
 *
 * Worker dispatch (Slice 5.12):
 * - `.sampleN(n, opts?)` routes to workers via `sampleChunk` kernel when
 *   `n >= DIST_WORKER_THRESHOLD` (100 000).
 * - Supports five distributions with worker paths: normalDist, gammaDist,
 *   betaDist, tDist, exponentialDist.
 * - Below threshold (or for distributions without a worker kernel), falls back
 *   to a synchronous JS loop.
 * - Seed splitting: chunk k uses seed `(baseSeed ^ (k * 0x9E3779B9)) >>> 0`
 *   (SplitMix64-style Fibonacci hashing — gives uncorrelated chunk streams
 *   even when baseSeed is 0 or small).
 *
 * @packageDocumentation
 */

// Preserve dependency evaluation order before loading the split modules.
import '@danielsimonjr/mathts-core/internal';
import '@danielsimonjr/mathts-core/factory-substrate';
import '@danielsimonjr/mathts-geometry/internal';
import '@danielsimonjr/mathts-core';
import '@danielsimonjr/mathts-parallel';
import '@danielsimonjr/mathts-core/special';
import '../probability-laws/error-beta-gamma.js';
import '../worker-support/limits.js';
import '../probability-laws/gamma-sample.js';
export {
  DIST_WORKER_THRESHOLD,
  type SampleNOptions,
  type Distribution,
  type MultivariateDistribution,
} from '../families/types.js';
export { normalDist } from '../families/normal.js';
export { betaDist } from '../families/beta.js';
export { binomialDist } from '../families/binomial.js';
export { chiSquaredDist } from '../families/chi-squared.js';
export { exponentialDist } from '../families/exponential.js';
export { fDist } from '../families/fisher-f.js';
export { type GammaDistOptions, type GammaDistNamedOptions, gammaDist } from '../families/gamma.js';
export { logNormalDist } from '../families/log-normal.js';
export { poissonDist } from '../families/poisson.js';
export { tDist } from '../families/student-t.js';
export { uniformDist } from '../families/uniform.js';
export { weibullDist } from '../families/weibull.js';
export { hypergeometricDist, negativeBinomialDist } from '../families/counting.js';
export { gumbelDist } from '../families/gumbel.js';
export { paretoDist } from '../families/pareto.js';
export { rayleighDist } from '../families/rayleigh.js';
export { triangularDist } from '../families/triangular.js';
export { discreteUniformDist } from '../families/discrete-uniform.js';
export { invGaussDist } from '../families/inverse-gaussian.js';
export { multivariateNormal } from '../families/multivariate-normal.js';
