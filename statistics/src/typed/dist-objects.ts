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
import '../matrix-functions/acceleration/native-matrix-rows.js';
import '@danielsimonjr/mathts-core';
import '@danielsimonjr/mathts-parallel';
import '../wasm/special/scalars.js';
import './special/error-beta-gamma.js';
import '../shared/limits.js';
import '../probability/gamma-sample.js';
export {
  DIST_WORKER_THRESHOLD,
  type SampleNOptions,
  type Distribution,
  type MultivariateDistribution,
} from './dist-objects/types.js';
export { normalDist } from './dist-objects/normal.js';
export { betaDist } from './dist-objects/beta.js';
export { binomialDist } from './dist-objects/binomial.js';
export { chiSquaredDist } from './dist-objects/chi-squared.js';
export { exponentialDist } from './dist-objects/exponential.js';
export { fDist } from './dist-objects/fisher-f.js';
export {
  type GammaDistOptions,
  type GammaDistNamedOptions,
  gammaDist,
} from './dist-objects/gamma.js';
export { logNormalDist } from './dist-objects/log-normal.js';
export { poissonDist } from './dist-objects/poisson.js';
export { tDist } from './dist-objects/student-t.js';
export { uniformDist } from './dist-objects/uniform.js';
export { weibullDist } from './dist-objects/weibull.js';
export { hypergeometricDist, negativeBinomialDist } from './dist-objects/counting.js';
export { gumbelDist } from './dist-objects/gumbel.js';
export { paretoDist } from './dist-objects/pareto.js';
export { rayleighDist } from './dist-objects/rayleigh.js';
export { triangularDist } from './dist-objects/triangular.js';
export { discreteUniformDist } from './dist-objects/discrete-uniform.js';
export { invGaussDist } from './dist-objects/inverse-gaussian.js';
export { multivariateNormal } from './dist-objects/multivariate-normal.js';
