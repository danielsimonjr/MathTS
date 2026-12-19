import { mathTyped, mulberry32 as _makeMulberry32 } from '@danielsimonjr/mathts-core';
import { studentTQuantile, normalQuantile } from '../../statistics/distributions/cdf-quantile.js';
import {
  numberVector,
  vectorCoordinates,
  type ScientificVector,
} from '@danielsimonjr/mathts-matrix/internal';
import { type f64, _shuffle, _mean, _variance } from './shared.js';

// =============================================================================
// Wave G — confidence intervals & resampling (statistics gap-closure)
// =============================================================================

/** A confidence interval with the point estimate it brackets. */
export interface ConfidenceInterval {
  estimate: f64;
  lower: f64;
  upper: f64;
  confidence: f64;
}

/**
 * Confidence interval for the population mean via the Student-t distribution
 * (`scipy.stats.t.interval`). `confidence` defaults to 0.95.
 */
export const meanCI = /* @__PURE__ */ mathTyped('meanCI', {
  any: meanCIValue,
  'any, number': meanCIValue,
  'any, undefined': meanCIValue,
}) as typeof meanCIValue;

function meanCIValue(sample: ScientificVector, confidence = 0.95): ConfidenceInterval {
  const data = numberVector('meanCI', sample);
  const n = data.length;
  if (n < 2) throw new Error('meanCI: need at least 2 observations');
  const m = _mean(data);
  const se = Math.sqrt(_variance(data, 1) / n);
  const tcrit = studentTQuantile((1 + confidence) / 2, n - 1);
  return { estimate: m, lower: m - tcrit * se, upper: m + tcrit * se, confidence };
}

/**
 * Wald confidence interval for a binomial proportion (normal approximation).
 * `confidence` defaults to 0.95.
 */
export function proportionCI(successes: number, n: number, confidence = 0.95): ConfidenceInterval {
  if (n <= 0 || successes < 0 || successes > n) {
    throw new Error('proportionCI: require 0 <= successes <= n, n > 0');
  }
  const p = successes / n;
  const z = normalQuantile((1 + confidence) / 2);
  const half = z * Math.sqrt((p * (1 - p)) / n);
  return { estimate: p, lower: p - half, upper: p + half, confidence };
}

/** Options for `bootstrapCI`. */
export interface BootstrapCIOptions {
  confidence?: number;
  resamples?: number;
  seed?: number;
}

/**
 * Percentile bootstrap confidence interval for an arbitrary statistic of a
 * single sample (`scipy.stats.bootstrap`, percentile method). Resampling is
 * deterministic when `seed` is given. Returns the CI plus the observed estimate.
 */
export const bootstrapCI = /* @__PURE__ */ mathTyped('bootstrapCI', {
  'any, function': bootstrapCIValue,
  'any, function, any': bootstrapCIValue,
}) as typeof bootstrapCIValue;

function bootstrapCIValue(
  sample: ScientificVector,
  statistic: (sample: f64[]) => f64,
  opts: BootstrapCIOptions = {}
): ConfidenceInterval {
  const data = vectorCoordinates('bootstrapCI', sample);
  const n = data.length;
  if (n < 2) throw new Error('bootstrapCI: need at least 2 observations');
  const confidence = opts.confidence ?? 0.95;
  const B = opts.resamples ?? 2000;
  const rng = opts.seed !== undefined ? _makeMulberry32(opts.seed) : Math.random;
  const stats = new Float64Array(B);
  const resample = new Array<f64>(n);
  for (let b = 0; b < B; b++) {
    for (let i = 0; i < n; i++) resample[i] = data[Math.floor(rng() * n)];
    stats[b] = statistic(resample);
  }
  stats.sort();
  const loIdx = Math.floor(((1 - confidence) / 2) * B);
  const hiIdx = Math.min(B - 1, Math.ceil((1 - (1 - confidence) / 2) * B) - 1);
  return { estimate: statistic(data), lower: stats[loIdx], upper: stats[hiIdx], confidence };
}

/** Options for `permutationTest`. */
export interface PermutationOptions {
  resamples?: number;
  seed?: number;
}

/**
 * Two-sample permutation test for an arbitrary statistic `statistic(a, b)`.
 * The combined pool is repeatedly shuffled and re-split; the two-tailed p-value
 * is the fraction of permuted statistics at least as extreme (in absolute value)
 * as the observed one (`scipy.stats.permutation_test`). Deterministic with `seed`.
 */
export const permutationTest = /* @__PURE__ */ mathTyped('permutationTest', {
  'any, any, function': permutationTestValue,
  'any, any, function, any': permutationTestValue,
}) as typeof permutationTestValue;

function permutationTestValue(
  sampleA: ScientificVector,
  sampleB: ScientificVector,
  statistic: (x: f64[], y: f64[]) => f64,
  opts: PermutationOptions = {}
): { statistic: f64; pValue: f64 } {
  const a = vectorCoordinates('permutationTest', sampleA);
  const b = vectorCoordinates('permutationTest', sampleB);
  const na = a.length;
  const nb = b.length;
  const B = opts.resamples ?? 2000;
  const rng = opts.seed !== undefined ? _makeMulberry32(opts.seed) : Math.random;
  const observed = statistic(a, b);
  const pool = new Float64Array(na + nb);
  for (let i = 0; i < na; i++) pool[i] = a[i];
  for (let i = 0; i < nb; i++) pool[na + i] = b[i];
  let extreme = 1; // +1 for the observed arrangement (scipy convention)
  for (let p = 0; p < B; p++) {
    _shuffle(pool, rng);
    const x = Array.from(pool.subarray(0, na));
    const y = Array.from(pool.subarray(na));
    if (Math.abs(statistic(x, y)) >= Math.abs(observed) - 1e-12) extreme++;
  }
  return { statistic: observed, pValue: extreme / (B + 1) };
}
