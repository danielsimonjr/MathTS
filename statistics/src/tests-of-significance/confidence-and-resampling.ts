import { mathTyped, mulberry32 as _makeMulberry32 } from '@danielsimonjr/mathts-core';
import {
  betaQuantile,
  studentTQuantile,
  normalQuantile,
} from '../distribution-functions/cdf-quantile.js';
import { wilsonInterval } from '../statistical-inference/proportion-intervals.js';
import {
  BootstrapMethod,
  PermutationMethod,
  type BootstrapIntervalType,
  type PermutationType,
} from '../distribution-api/resampling-methods.js';
export type { PermutationType };
import {
  numberVector,
  vectorCoordinates,
  type ScientificVector,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  type f64,
  type TestAlternative,
  _shuffle,
  _mean,
  _variance,
  _normalCDF,
  _assertAllowedOptionKeys,
  _assertAlternative,
} from './shared.js';

// =============================================================================
// Wave G + #1686 — confidence intervals & resampling (statistics parity)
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

/** Proportion confidence interval method: `'wald'` (default), `'exact'` (Clopper-Pearson), or `'wilson'`. */
export type ProportionCIMethod = 'wald' | 'exact' | 'wilson';

/**
 * Confidence interval for a binomial proportion.
 * - `'wald'` (default): normal approximation `p ± z * sqrt(p(1-p)/n)`.
 * - `'exact'`: Clopper-Pearson exact Beta interval (`scipy.stats.binomtest(...).proportion_ci(method='exact')`).
 * - `'wilson'`: Wilson score interval (`scipy.stats.binomtest(...).proportion_ci(method='wilson')`).
 *
 * `confidence` defaults to `0.95`.
 */
export function proportionCI(
  successes: number,
  n: number,
  confidence = 0.95,
  method: ProportionCIMethod = 'wald'
): ConfidenceInterval {
  if (n <= 0 || successes < 0 || successes > n) {
    throw new Error('proportionCI: require 0 <= successes <= n, n > 0');
  }
  if (!(confidence > 0 && confidence < 1)) {
    throw new RangeError('proportionCI: confidence must be in (0, 1)');
  }
  if (method !== 'wald' && method !== 'exact' && method !== 'wilson') {
    throw new TypeError(
      `proportionCI: method must be 'wald', 'exact', or 'wilson' (got ${JSON.stringify(method)})`
    );
  }
  const p = successes / n;
  if (method === 'wilson') {
    const { lower, upper } = wilsonInterval(successes, n, confidence);
    return { estimate: p, lower, upper, confidence };
  }
  if (method === 'exact') {
    if (!Number.isInteger(successes) || !Number.isInteger(n)) {
      throw new RangeError('proportionCI: exact method requires integer successes and n');
    }
    const alpha = 1 - confidence;
    const lower = successes === 0 ? 0 : betaQuantile(alpha / 2, successes, n - successes + 1);
    const upper = successes === n ? 1 : betaQuantile(1 - alpha / 2, successes + 1, n - successes);
    return { estimate: p, lower, upper, confidence };
  }
  const z = normalQuantile((1 + confidence) / 2);
  const half = z * Math.sqrt((p * (1 - p)) / n);
  return { estimate: p, lower: p - half, upper: p + half, confidence };
}

/** Bootstrap interval construction method. */
export type BootstrapCIMethod = BootstrapIntervalType;

/** Options for `bootstrapCI`. */
export interface BootstrapCIOptions {
  confidence?: number;
  resamples?: number;
  seed?: number;
  /** Interval method: `'percentile'` (default), `'basic'`, `'BCa'`, or a {@link BootstrapMethod}. */
  method?: BootstrapIntervalType | BootstrapMethod;
  /** Resample observations jointly across samples in multi-sample mode (default `false`). */
  paired?: boolean;
}

const BOOTSTRAP_ALLOWED_KEYS = new Set(['confidence', 'resamples', 'seed', 'method', 'paired']);

/** True when `input` is a plain JS array whose elements are sample vectors (multi-sample bootstrap). */
function _isMultiSampleInput(input: unknown): input is readonly ScientificVector[] {
  if (!Array.isArray(input) || input.length === 0) return false;
  const first = input[0];
  return Array.isArray(first) || ArrayBuffer.isView(first);
}

/** Empirical quantile of a sorted Float64Array (linear interpolation matching numpy/scipy). */
function _sortedQuantile(sorted: Float64Array, q: number): f64 {
  const n = sorted.length;
  if (n === 0) return NaN;
  const clamped = Math.max(0, Math.min(1, q));
  const pos = clamped * (n - 1);
  const lo = Math.floor(pos);
  const hi = Math.min(n - 1, lo + 1);
  const frac = pos - lo;
  return sorted[lo] + frac * (sorted[hi] - sorted[lo]);
}

/**
 * Compute jackknife acceleration `a` for BCa intervals (single-sample or multi-sample,
 * paired or independent — matching `scipy.stats._resampling._bca_interval`).
 */
function _jackknifeAcceleration(
  samples: f64[][],
  statistic: (...args: f64[][]) => f64,
  paired: boolean
): f64 {
  const k = samples.length;
  if (k === 1 || paired) {
    const n = samples[0].length;
    const jack = new Float64Array(n);
    let meanJack = 0;
    for (let i = 0; i < n; i++) {
      const reduced = samples.map((s) => s.filter((_, idx) => idx !== i));
      const val = statistic(...reduced);
      jack[i] = val;
      meanJack += val;
    }
    meanJack /= n;
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      const d = meanJack - jack[i];
      num += d * d * d;
      den += d * d;
    }
    if (den === 0) return 0;
    return num / (6 * Math.pow(den, 1.5));
  }
  // Independent multi-sample jackknife (Efron & Tibshirani / SciPy _jackknife_resample):
  // compute sample-wise empirical influence values and aggregate.
  let num = 0;
  let den = 0;
  for (let sIdx = 0; sIdx < k; sIdx++) {
    const s = samples[sIdx];
    const ns = s.length;
    const jack = new Float64Array(ns);
    let meanJack = 0;
    for (let i = 0; i < ns; i++) {
      const reduced = samples.map((arr, j) =>
        j === sIdx ? arr.filter((_, idx) => idx !== i) : arr
      );
      const val = statistic(...reduced);
      jack[i] = val;
      meanJack += val;
    }
    meanJack /= ns;
    let sNum = 0;
    let sDen = 0;
    for (let i = 0; i < ns; i++) {
      const d = meanJack - jack[i];
      sNum += d * d * d;
      sDen += d * d;
    }
    // Scaling by (n_s - 1) matches SciPy's U_i = (n_s - 1)*(theta_bar - theta_{-i}) formula.
    const w = ns - 1;
    num += (w * w * w * sNum) / (ns * ns * ns);
    den += (w * w * sDen) / (ns * ns);
  }
  if (den === 0) return 0;
  return num / (6 * Math.pow(den, 1.5));
}

/**
 * Bootstrap confidence interval for an arbitrary statistic of one or more samples
 * (`scipy.stats.bootstrap`). Supports `'percentile'` (default), `'basic'`, and `'BCa'`
 * (bias-corrected and accelerated via jackknife) methods, passing a {@link BootstrapMethod}
 * instance, and multi-sample or `paired` resampling. Deterministic when `seed` is given.
 */
export const bootstrapCI = /* @__PURE__ */ mathTyped('bootstrapCI', {
  'any, function': bootstrapCIValue,
  'any, function, any': bootstrapCIValue,
}) as typeof bootstrapCIValue;

function bootstrapCIValue(
  sample: ScientificVector | readonly ScientificVector[],
  statistic: (...samples: f64[][]) => f64,
  opts: BootstrapCIOptions | BootstrapMethod = {}
): ConfidenceInterval {
  let confidence: number;
  let B: number;
  let seed: number | undefined;
  let method: BootstrapIntervalType = 'percentile';
  let paired = false;

  if (opts instanceof BootstrapMethod) {
    confidence = 0.95;
    B = opts.nResamples;
    seed = opts.seed;
    method = opts.method;
  } else {
    _assertAllowedOptionKeys('bootstrapCI', opts, BOOTSTRAP_ALLOWED_KEYS);
    confidence = opts.confidence ?? 0.95;
    if (typeof confidence !== 'number' || !(confidence > 0 && confidence < 1)) {
      throw new RangeError('bootstrapCI: confidence must be in (0, 1)');
    }
    if (opts.method instanceof BootstrapMethod) {
      B = opts.resamples ?? opts.method.nResamples;
      seed = opts.seed ?? opts.method.seed;
      method = opts.method.method;
    } else {
      B = opts.resamples ?? 2000;
      seed = opts.seed;
      const methodRaw: unknown = opts.method;
      if (methodRaw !== undefined) {
        if (methodRaw !== 'percentile' && methodRaw !== 'basic' && methodRaw !== 'BCa') {
          throw new TypeError(
            `bootstrapCI: method must be 'percentile', 'basic', or 'BCa' (got ${JSON.stringify(methodRaw)})`
          );
        }
        method = methodRaw;
      }
    }
    const pairedRaw: unknown = opts.paired;
    if (pairedRaw !== undefined) {
      if (typeof pairedRaw !== 'boolean') {
        throw new TypeError(`bootstrapCI: paired must be a boolean (got ${typeof pairedRaw})`);
      }
      paired = pairedRaw;
    }
  }
  if (typeof B !== 'number' || !Number.isInteger(B) || B < 1) {
    throw new RangeError('bootstrapCI: resamples must be a positive integer');
  }

  const rng = seed !== undefined ? _makeMulberry32(seed) : Math.random;
  const isMulti = _isMultiSampleInput(sample);

  let samples: f64[][];
  if (isMulti) {
    samples = sample.map((s) => vectorCoordinates('bootstrapCI', s));
    for (const s of samples) {
      if (s.length < 2) throw new Error('bootstrapCI: each sample needs at least 2 observations');
    }
    if (paired) {
      const len0 = samples[0].length;
      if (samples.some((s) => s.length !== len0)) {
        throw new RangeError('bootstrapCI: paired samples must have equal length');
      }
    }
  } else {
    const data = vectorCoordinates('bootstrapCI', sample);
    if (data.length < 2) throw new Error('bootstrapCI: need at least 2 observations');
    samples = [data];
  }

  const stats = new Float64Array(B);
  if (!isMulti) {
    // Preserve exact single-sample RNG sequence for backwards compatibility.
    const data = samples[0];
    const n = data.length;
    const resample = new Array<f64>(n);
    for (let b = 0; b < B; b++) {
      for (let i = 0; i < n; i++) resample[i] = data[Math.floor(rng() * n)];
      stats[b] = statistic(resample);
    }
  } else if (paired) {
    const n = samples[0].length;
    const k = samples.length;
    const resamples = samples.map(() => new Array<f64>(n));
    for (let b = 0; b < B; b++) {
      for (let i = 0; i < n; i++) {
        const idx = Math.floor(rng() * n);
        for (let j = 0; j < k; j++) resamples[j][i] = samples[j][idx];
      }
      stats[b] = statistic(...resamples);
    }
  } else {
    const k = samples.length;
    const resamples = samples.map((s) => new Array<f64>(s.length));
    for (let b = 0; b < B; b++) {
      for (let j = 0; j < k; j++) {
        const s = samples[j];
        const nj = s.length;
        const r = resamples[j];
        for (let i = 0; i < nj; i++) r[i] = s[Math.floor(rng() * nj)];
      }
      stats[b] = statistic(...resamples);
    }
  }

  const estimate = statistic(...samples);
  stats.sort();
  const alpha = 1 - confidence;

  if (method === 'percentile') {
    const loIdx = Math.floor((alpha / 2) * B);
    const hiIdx = Math.min(B - 1, Math.ceil((1 - alpha / 2) * B) - 1);
    return { estimate, lower: stats[loIdx], upper: stats[hiIdx], confidence };
  }

  if (method === 'basic') {
    const qLo = _sortedQuantile(stats, alpha / 2);
    const qHi = _sortedQuantile(stats, 1 - alpha / 2);
    return { estimate, lower: 2 * estimate - qHi, upper: 2 * estimate - qLo, confidence };
  }

  // BCa (Bias-Corrected and Accelerated) interval
  let lessCount = 0;
  for (let b = 0; b < B; b++) {
    if (stats[b] < estimate) lessCount++;
  }
  const propLess = lessCount / B;
  const z0 =
    propLess <= 0
      ? normalQuantile(0.5 / B)
      : propLess >= 1
        ? normalQuantile(1 - 0.5 / B)
        : normalQuantile(propLess);
  const a = _jackknifeAcceleration(samples, statistic, paired);
  const zLo = normalQuantile(alpha / 2);
  const zHi = normalQuantile(1 - alpha / 2);
  const denomLo = 1 - a * (z0 + zLo);
  const denomHi = 1 - a * (z0 + zHi);
  const a1 = denomLo === 0 ? alpha / 2 : _normalCDF(z0 + (z0 + zLo) / denomLo);
  const a2 = denomHi === 0 ? 1 - alpha / 2 : _normalCDF(z0 + (z0 + zHi) / denomHi);
  return {
    estimate,
    lower: _sortedQuantile(stats, a1),
    upper: _sortedQuantile(stats, a2),
    confidence,
  };
}

/** Options for `permutationTest`. */
export interface PermutationOptions {
  resamples?: number;
  seed?: number;
  /**
   * Permutation scheme matching `scipy.stats.permutation_test`:
   * - `'independent'` (default): pool observations across samples and re-partition.
   * - `'samples'`: paired/within-unit reassignment across samples (or sign flips for 1 sample).
   * - `'pairings'`: permute observations within each sample independently (e.g. correlation tests).
   */
  permutationType?: PermutationType;
  /** Optional {@link PermutationMethod} configuration object. */
  method?: PermutationMethod;
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
}

const PERM_ALLOWED_KEYS = new Set([
  'resamples',
  'seed',
  'permutationType',
  'alternative',
  'method',
]);

/**
 * Permutation hypothesis test for an arbitrary statistic (`scipy.stats.permutation_test`).
 *
 * Supports both the 2-sample signature `permutationTest(a, b, statFn, opts?)` and the
 * general multi-sample signature `permutationTest([s1, s2, ...], statFn, opts?)`, with
 * `permutationType` (`'independent'`, `'samples'`, `'pairings'`), {@link PermutationMethod},
 * and `alternative` (`'two-sided'`, `'less'`, `'greater'`). Deterministic when `seed` is given.
 */
export const permutationTest = /* @__PURE__ */ mathTyped('permutationTest', {
  'any, function': permutationTestMultiValue,
  'any, function, any': permutationTestMultiValue,
  'any, any, function': permutationTestTwoValue,
  'any, any, function, any': permutationTestTwoValue,
}) as {
  (
    samples: readonly ScientificVector[],
    statistic: (...samples: f64[][]) => f64,
    opts?: PermutationOptions | PermutationMethod
  ): { statistic: f64; pValue: f64 };
  (
    sampleA: ScientificVector,
    sampleB: ScientificVector,
    statistic: (x: f64[], y: f64[]) => f64,
    opts?: PermutationOptions | PermutationMethod
  ): { statistic: f64; pValue: f64 };
};

function _parsePermutationOptions(opts: PermutationOptions | PermutationMethod | undefined): {
  B: number;
  rng: () => number;
  permutationType: PermutationType;
  alternative: TestAlternative;
} {
  let B: number;
  let seed: number | undefined;
  let ptRaw: unknown;
  let alternative: TestAlternative;
  if (opts instanceof PermutationMethod) {
    B = opts.nResamples;
    seed = opts.seed;
    ptRaw = opts.permutationType;
    alternative = 'two-sided';
  } else {
    _assertAllowedOptionKeys('permutationTest', opts, PERM_ALLOWED_KEYS);
    alternative = _assertAlternative('permutationTest', opts?.alternative);
    if (opts?.method instanceof PermutationMethod) {
      B = opts.resamples ?? opts.method.nResamples;
      seed = opts.seed ?? opts.method.seed;
      ptRaw = opts.permutationType ?? opts.method.permutationType;
    } else {
      B = opts?.resamples ?? 2000;
      seed = opts?.seed;
      ptRaw = opts?.permutationType;
    }
  }
  if (typeof B !== 'number' || !Number.isInteger(B) || B < 1) {
    throw new RangeError('permutationTest: resamples must be a positive integer');
  }
  let permutationType: PermutationType = 'independent';
  if (ptRaw !== undefined) {
    if (ptRaw !== 'independent' && ptRaw !== 'samples' && ptRaw !== 'pairings') {
      throw new TypeError(
        `permutationTest: permutationType must be 'independent', 'samples', or 'pairings' (got ${JSON.stringify(ptRaw)})`
      );
    }
    permutationType = ptRaw;
  }
  const rng = seed !== undefined ? _makeMulberry32(seed) : Math.random;
  return { B, rng, permutationType, alternative };
}

function _runPermutation(
  samples: f64[][],
  statistic: (...args: f64[][]) => f64,
  opts: PermutationOptions | undefined
): { statistic: f64; pValue: f64 } {
  const { B, rng, permutationType, alternative } = _parsePermutationOptions(opts);
  const k = samples.length;
  if (k < 1) throw new RangeError('permutationTest: need at least 1 sample');
  for (const s of samples) {
    if (s.length < 1) throw new RangeError('permutationTest: every sample must be non-empty');
  }
  if (permutationType === 'independent' && k < 2) {
    throw new RangeError(
      "permutationTest: permutationType='independent' requires at least 2 samples"
    );
  }
  if ((permutationType === 'samples' || permutationType === 'pairings') && k >= 2) {
    const len0 = samples[0].length;
    if (samples.some((s) => s.length !== len0)) {
      throw new RangeError(
        `permutationTest: permutationType='${permutationType}' requires all samples to have equal length`
      );
    }
  }

  const observed = statistic(...samples);
  const tol = 1e-12;

  // Preserve exact 2-sample independent two-sided RNG sequence & statistic rule.
  if (k === 2 && permutationType === 'independent' && alternative === 'two-sided') {
    const a = samples[0];
    const b = samples[1];
    const na = a.length;
    const nb = b.length;
    const pool = new Float64Array(na + nb);
    for (let i = 0; i < na; i++) pool[i] = a[i];
    for (let i = 0; i < nb; i++) pool[na + i] = b[i];
    let extreme = 1;
    for (let p = 0; p < B; p++) {
      _shuffle(pool, rng);
      const x = Array.from(pool.subarray(0, na));
      const y = Array.from(pool.subarray(na));
      if (Math.abs(statistic(x, y)) >= Math.abs(observed) - tol) extreme++;
    }
    return { statistic: observed, pValue: extreme / (B + 1) };
  }

  const sizes = samples.map((s) => s.length);
  const totalLen = sizes.reduce((acc, v) => acc + v, 0);
  const pool = new Float64Array(totalLen);
  if (permutationType === 'independent') {
    let off = 0;
    for (const s of samples) {
      for (let i = 0; i < s.length; i++) pool[off++] = s[i];
    }
  }

  let countGe = 1;
  let countLe = 1;
  const n = samples[0].length;

  for (let p = 0; p < B; p++) {
    let permuted: f64[][];
    if (permutationType === 'independent') {
      _shuffle(pool, rng);
      permuted = [];
      let off = 0;
      for (const sz of sizes) {
        permuted.push(Array.from(pool.subarray(off, off + sz)));
        off += sz;
      }
    } else if (permutationType === 'samples') {
      if (k === 1) {
        // One-sample sign-flip permutation (matching SciPy).
        const s0 = samples[0];
        const flipped = new Array<f64>(n);
        for (let i = 0; i < n; i++) flipped[i] = rng() < 0.5 ? s0[i] : -s0[i];
        permuted = [flipped];
      } else {
        permuted = Array.from({ length: k }, () => new Array<f64>(n));
        const rowBuf = new Float64Array(k);
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < k; j++) rowBuf[j] = samples[j][i];
          _shuffle(rowBuf, rng);
          for (let j = 0; j < k; j++) permuted[j][i] = rowBuf[j];
        }
      }
    } else {
      // 'pairings': fix sample 0, shuffle each remaining sample (or sample 0 if k === 1).
      permuted = samples.map((s, idx) => {
        if (k > 1 && idx === 0) return s.slice();
        const buf = Float64Array.from(s);
        _shuffle(buf, rng);
        return Array.from(buf);
      });
    }

    const val = statistic(...permuted);
    if (val >= observed - tol) countGe++;
    if (val <= observed + tol) countLe++;
  }

  let pValue: f64;
  if (alternative === 'greater') {
    pValue = countGe / (B + 1);
  } else if (alternative === 'less') {
    pValue = countLe / (B + 1);
  } else {
    pValue = Math.min(1, (2 * Math.min(countGe, countLe)) / (B + 1));
  }
  return { statistic: observed, pValue };
}

function permutationTestTwoValue(
  sampleA: ScientificVector,
  sampleB: ScientificVector,
  statistic: (x: f64[], y: f64[]) => f64,
  opts?: PermutationOptions | PermutationMethod
): { statistic: f64; pValue: f64 } {
  const a = vectorCoordinates('permutationTest', sampleA);
  const b = vectorCoordinates('permutationTest', sampleB);
  return _runPermutation([a, b], statistic, opts);
}

function permutationTestMultiValue(
  samplesInput: readonly ScientificVector[],
  statistic: (...samples: f64[][]) => f64,
  opts?: PermutationOptions | PermutationMethod
): { statistic: f64; pValue: f64 } {
  if (!Array.isArray(samplesInput) || samplesInput.length === 0) {
    throw new TypeError('permutationTest: samples must be a non-empty array of sample vectors');
  }
  const samples = samplesInput.map((s) => vectorCoordinates('permutationTest', s));
  return _runPermutation(samples, statistic, opts);
}
