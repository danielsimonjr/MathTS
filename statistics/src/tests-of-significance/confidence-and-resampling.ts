import { mathTyped, mulberry32 as _makeMulberry32 } from '@danielsimonjr/mathts-core';
import { studentTQuantile, normalQuantile } from '../distribution-functions/cdf-quantile.js';
import { normalSfStd } from '../families/family-core/tail-math.js';
import {
  BootstrapMethod,
  PermutationMethod,
  type BootstrapIntervalType,
  type PermutationType,
} from '../distribution-api/resampling-methods.js';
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
  /** Interval method: `'percentile'` (default), `'basic'`, `'BCa'`, or a {@link BootstrapMethod}. */
  method?: BootstrapIntervalType | BootstrapMethod;
}

function sortedQuantileAt(stats: Float64Array, p: f64): f64 {
  const B = stats.length;
  const idx = Math.max(0, Math.min(B - 1, Math.floor(p * B)));
  return stats[idx];
}

/**
 * Bootstrap confidence interval for an arbitrary statistic of a single sample
 * (`scipy.stats.bootstrap`). Supports `'percentile'` (default), `'basic'`, and `'BCa'`
 * (bias-corrected and accelerated), as well as passing a {@link BootstrapMethod} instance.
 * Resampling is deterministic when `seed` is given.
 */
export const bootstrapCI = /* @__PURE__ */ mathTyped('bootstrapCI', {
  'any, function': bootstrapCIValue,
  'any, function, any': bootstrapCIValue,
}) as typeof bootstrapCIValue;

function bootstrapCIValue(
  sample: ScientificVector,
  statistic: (sample: f64[]) => f64,
  opts: BootstrapCIOptions | BootstrapMethod = {}
): ConfidenceInterval {
  const data = vectorCoordinates('bootstrapCI', sample);
  const n = data.length;
  if (n < 2) throw new Error('bootstrapCI: need at least 2 observations');

  let confidence: number;
  let B: number;
  let seed: number | undefined;
  let methodName: BootstrapIntervalType;

  if (opts instanceof BootstrapMethod) {
    confidence = 0.95;
    B = opts.nResamples;
    seed = opts.seed;
    methodName = opts.method;
  } else if (opts.method instanceof BootstrapMethod) {
    confidence = opts.confidence ?? 0.95;
    B = opts.resamples ?? opts.method.nResamples;
    seed = opts.seed ?? opts.method.seed;
    methodName = opts.method.method;
  } else {
    confidence = opts.confidence ?? 0.95;
    B = opts.resamples ?? 2000;
    seed = opts.seed;
    methodName = opts.method ?? 'percentile';
  }

  const rng = seed !== undefined ? _makeMulberry32(seed) : Math.random;
  const stats = new Float64Array(B);
  const resample = new Array<f64>(n);
  for (let b = 0; b < B; b++) {
    for (let i = 0; i < n; i++) resample[i] = data[Math.floor(rng() * n)];
    stats[b] = statistic(resample);
  }
  stats.sort();
  const estimate = statistic(data);
  const alpha = (1 - confidence) / 2;

  if (methodName === 'basic') {
    const loIdx = Math.floor(alpha * B);
    const hiIdx = Math.min(B - 1, Math.ceil((1 - alpha) * B) - 1);
    return {
      estimate,
      lower: 2 * estimate - stats[hiIdx],
      upper: 2 * estimate - stats[loIdx],
      confidence,
    };
  }

  if (methodName === 'BCa') {
    let less = 0;
    for (let b = 0; b < B; b++) {
      if (stats[b] < estimate) less++;
    }
    const prop = less / B;
    if (prop > 0 && prop < 1) {
      const z0 = normalQuantile(prop);
      // Jackknife leave-one-out estimates for acceleration parameter a.
      const jack = new Float64Array(n);
      const loo = new Array<f64>(n - 1);
      let jackMean = 0;
      for (let i = 0; i < n; i++) {
        let p = 0;
        for (let j = 0; j < n; j++) {
          if (j !== i) loo[p++] = data[j];
        }
        jack[i] = statistic(loo);
        jackMean += jack[i];
      }
      jackMean /= n;
      let sum2 = 0;
      let sum3 = 0;
      for (let i = 0; i < n; i++) {
        const d = jackMean - jack[i];
        sum2 += d * d;
        sum3 += d * d * d;
      }
      const a = sum2 > 0 ? sum3 / (6 * Math.pow(sum2, 1.5)) : 0;
      const zLo = normalQuantile(alpha);
      const zHi = normalQuantile(1 - alpha);
      const adj = (zAlpha: f64): f64 => {
        const denom = 1 - a * (z0 + zAlpha);
        return Math.abs(denom) > 1e-12 ? normalSfStd(-(z0 + (z0 + zAlpha) / denom)) : alpha;
      };
      const a1 = adj(zLo);
      const a2 = adj(zHi);
      return {
        estimate,
        lower: sortedQuantileAt(stats, Math.min(a1, a2)),
        upper: sortedQuantileAt(stats, Math.max(a1, a2)),
        confidence,
      };
    }
  }

  const loIdx = Math.floor(alpha * B);
  const hiIdx = Math.min(B - 1, Math.ceil((1 - alpha) * B) - 1);
  return { estimate, lower: stats[loIdx], upper: stats[hiIdx], confidence };
}

/** Options for `permutationTest`. */
export interface PermutationOptions {
  resamples?: number;
  seed?: number;
  /** Permutation scheme or {@link PermutationMethod} instance. */
  permutationType?: PermutationType;
  /** Optional {@link PermutationMethod} configuration object. */
  method?: PermutationMethod;
  /** Alternative hypothesis: `'two-sided'` (default), `'greater'`, or `'less'`. */
  alternative?: 'two-sided' | 'greater' | 'less';
}

/**
 * Two-sample permutation test for an arbitrary statistic `statistic(a, b)`
 * (`scipy.stats.permutation_test`). Supports `'independent'` (default), `'samples'`
 * (paired sign/swap), and `'pairings'` permutation schemes, as well as passing a
 * {@link PermutationMethod} instance. Deterministic with `seed`.
 */
export const permutationTest = /* @__PURE__ */ mathTyped('permutationTest', {
  'any, any, function': permutationTestValue,
  'any, any, function, any': permutationTestValue,
}) as typeof permutationTestValue;

function permutationTestValue(
  sampleA: ScientificVector,
  sampleB: ScientificVector,
  statistic: (x: f64[], y: f64[]) => f64,
  opts: PermutationOptions | PermutationMethod = {}
): { statistic: f64; pValue: f64 } {
  const a = vectorCoordinates('permutationTest', sampleA);
  const b = vectorCoordinates('permutationTest', sampleB);
  const na = a.length;
  const nb = b.length;

  let B: number;
  let seed: number | undefined;
  let permType: PermutationType;
  let alternative: 'two-sided' | 'greater' | 'less';

  if (opts instanceof PermutationMethod) {
    B = opts.nResamples;
    seed = opts.seed;
    permType = opts.permutationType;
    alternative = 'two-sided';
  } else if (opts.method instanceof PermutationMethod) {
    B = opts.resamples ?? opts.method.nResamples;
    seed = opts.seed ?? opts.method.seed;
    permType = opts.permutationType ?? opts.method.permutationType;
    alternative = opts.alternative ?? 'two-sided';
  } else {
    B = opts.resamples ?? 2000;
    seed = opts.seed;
    permType = opts.permutationType ?? 'independent';
    alternative = opts.alternative ?? 'two-sided';
  }

  if ((permType === 'samples' || permType === 'pairings') && na !== nb) {
    throw new RangeError(
      `permutationTest: permutationType "${permType}" requires equal sample sizes`
    );
  }

  const rng = seed !== undefined ? _makeMulberry32(seed) : Math.random;
  const observed = statistic(a, b);
  let extreme = 1; // +1 for the observed arrangement (scipy convention)

  const checkExtreme = (val: f64): boolean => {
    if (alternative === 'greater') return val >= observed - 1e-12;
    if (alternative === 'less') return val <= observed + 1e-12;
    return Math.abs(val) >= Math.abs(observed) - 1e-12;
  };

  if (permType === 'samples') {
    const x = new Array<f64>(na);
    const y = new Array<f64>(nb);
    for (let p = 0; p < B; p++) {
      for (let i = 0; i < na; i++) {
        if (rng() < 0.5) {
          x[i] = a[i];
          y[i] = b[i];
        } else {
          x[i] = b[i];
          y[i] = a[i];
        }
      }
      if (checkExtreme(statistic(x, y))) extreme++;
    }
    return { statistic: observed, pValue: extreme / (B + 1) };
  }

  if (permType === 'pairings') {
    const bPool = Float64Array.from(b);
    for (let p = 0; p < B; p++) {
      _shuffle(bPool, rng);
      if (checkExtreme(statistic(a, Array.from(bPool)))) extreme++;
    }
    return { statistic: observed, pValue: extreme / (B + 1) };
  }

  const pool = new Float64Array(na + nb);
  for (let i = 0; i < na; i++) pool[i] = a[i];
  for (let i = 0; i < nb; i++) pool[na + i] = b[i];
  for (let p = 0; p < B; p++) {
    _shuffle(pool, rng);
    const x = Array.from(pool.subarray(0, na));
    const y = Array.from(pool.subarray(na));
    if (checkExtreme(statistic(x, y))) extreme++;
  }
  return { statistic: observed, pValue: extreme / (B + 1) };
}
