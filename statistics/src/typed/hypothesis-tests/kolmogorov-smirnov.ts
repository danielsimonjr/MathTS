import { mulberry32 as _makeMulberry32 } from '@danielsimonjr/mathts-core';
import { computePool } from '@danielsimonjr/mathts-parallel';
import { sortF64Dispatch } from '../../wasm/sort/wasm-bridge.js';
import { erfcSelfContained } from '../../wasm/special/scalars.js';
import { kernelSource } from '../fast-paths/parallel-map.js';
import { assertLoopOrder } from '../../shared/limits.js';
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import {
  type f64,
  type NoBootstrap,
  HYPOTHESIS_THRESHOLD,
  KS_BOOTSTRAP_MAX_WORK,
  KS_CUSTOM_BOOTSTRAP_MAX_WORK,
  _sortedResample,
  _bootstrapSummary,
  _bootstrapCount,
  _normalCDF,
  type KSTestResult,
  type BootstrapOptions,
  type KSBootstrapResult,
} from './shared.js';

// =============================================================================
// kolmogorovSmirnovTest
// =============================================================================

/**
 * Kolmogorov-Smirnov test for goodness of fit.
 *
 * One-sample test against the standard normal distribution (default),
 * or provide a custom CDF function.
 *
 * Worker dispatch (Slice 3.10): When no custom CDF is supplied and
 * `sample.length >= 4096`, the sort stays on the main thread but the
 * per-element normal-CDF evaluation is dispatched via `applyKernel`.
 * Max-reduction of |D+| and |D-| is done on the main thread from the
 * returned CDF values (O(n) but cheap vs. O(n log n) sort).
 * When a custom CDF closure is given, the parallel path is skipped
 * (closures cannot be serialised into worker threads).
 *
 * Bootstrap (Slice 5.11): When `opts.bootstrap > 0`, the sample is resampled
 * with replacement (parametric bootstrap from the empirical distribution),
 * and the D statistic is recomputed against the same CDF for each resample.
 * Empirical p-value = fraction of bootstrap D values ≥ base D.
 *
 * @param sample - Array of observations
 * @param cdfFn  - CDF function to test against (default: standard normal)
 * @param opts   - Optional bootstrap settings
 * @returns K-S test result
 *
 * @example
 * kolmogorovSmirnovTest([0.1, 0.5, 0.9], (x) => x) // test against uniform(0,1)
 * kolmogorovSmirnovTest(data, undefined, { bootstrap: 200, bootstrapSeed: 1 })
 */
export async function kolmogorovSmirnovTest(
  sample: f64[],
  cdfFn?: ((x: f64) => f64) | string,
  opts?: NoBootstrap
): Promise<KSTestResult>;
export async function kolmogorovSmirnovTest(
  sample: f64[],
  cdfFn?: ((x: f64) => f64) | string,
  opts?: BootstrapOptions
): Promise<KSTestResult | KSBootstrapResult>;
/** Implementation signature of the overloads above; the documented contract is on the first overload. */
export async function kolmogorovSmirnovTest(
  sample: f64[],
  cdfFn?: ((x: f64) => f64) | string,
  opts?: BootstrapOptions
): Promise<KSTestResult | KSBootstrapResult> {
  const B = _bootstrapCount('kolmogorovSmirnovTest', opts);
  sample = numberVector('kolmogorovSmirnovTest', sample);
  if (sample.length < 1) throw new Error('kolmogorovSmirnovTest: sample must be non-empty');
  let resolvedCdf = cdfFn;
  if (typeof resolvedCdf === 'string') {
    const name = resolvedCdf.toLowerCase();
    if (name === 'norm' || name === 'normal') {
      resolvedCdf = undefined; // Same standard normal as the omitted argument.
    } else {
      throw new TypeError(
        `kolmogorovSmirnovTest: unknown distribution name "${resolvedCdf}". ` +
          `Use 'norm' / 'normal' or pass a CDF function, e.g. normalDist(0,1).cdf`
      );
    }
  } else if (
    resolvedCdf !== undefined &&
    resolvedCdf !== null &&
    typeof resolvedCdf !== 'function'
  ) {
    throw new TypeError(
      'kolmogorovSmirnovTest: cdfFn must be a CDF function (this is a one-sample test)'
    );
  }
  cdfFn = resolvedCdf;

  const n = sample.length;
  // Sort — sort_f64 AS only when wasmPolicyAllows('sort_f64', n) (n ≥ 1_048_576; policy.ts).
  const sorted = new Float64Array(n);
  for (let i = 0; i < n; i++) sorted[i] = sample[i];
  sortF64Dispatch(sorted);

  let cdfValues: Float64Array;

  // --- Worker-dispatch path: normal CDF only (no custom closure) -------------
  if (
    !cdfFn &&
    n >= HYPOTHESIS_THRESHOLD &&
    computePool.shouldParallelize(n, 'kolmogorovSmirnovTest')
  ) {
    const kernelSrc = kernelSource(
      [erfcSelfContained],
      '(x) => 0.5 * erfcSelfContained(-x / Math.SQRT2)'
    );
    const result = await computePool.applyKernel(sorted, kernelSrc);
    cdfValues = result.result;
  } else {
    // --- Sequential path (custom CDF or below threshold) ---------------------
    const cdf = cdfFn || _normalCDF;
    cdfValues = new Float64Array(n);
    for (let i = 0; i < n; i++) cdfValues[i] = cdf(sorted[i]);
  }

  // Max-reduction of D+ and D- — O(n), stays on main thread
  let dMax = 0;
  for (let i = 0; i < n; i++) {
    const cdfVal = cdfValues[i];
    const dPlus = Math.abs((i + 1) / n - cdfVal);
    const dMinus = Math.abs(cdfVal - i / n);
    dMax = Math.max(dMax, dPlus, dMinus);
  }

  // Approximate p-value using Kolmogorov distribution
  // P(D_n > d) ~ 2 * sum_{k=1}^{inf} (-1)^{k+1} * exp(-2k^2 * n * d^2)
  const sqrtN = Math.sqrt(n);
  const z = (sqrtN + 0.12 + 0.11 / sqrtN) * dMax;
  let pValue = 0;
  for (let k = 1; k <= 100; k++) {
    const term = 2 * (k % 2 === 1 ? 1 : -1) * Math.exp(-2 * k * k * z * z);
    pValue += term;
    if (Math.abs(term) < 1e-15) break;
  }
  pValue = Math.max(0, Math.min(1, pValue));

  const baseResult: KSTestResult = { statistic: dMax, pValue };

  // --- Bootstrap path (Slice 5.11) ------------------------------------------
  if (B === 0) return baseResult;

  // Each resample draws and scores n values. The built-in CDF is evaluated only once.
  const maxWork = cdfFn ? KS_CUSTOM_BOOTSTRAP_MAX_WORK : KS_BOOTSTRAP_MAX_WORK;
  assertLoopOrder('kolmogorovSmirnovTest', 'bootstrap * sample size', B * n, maxWork);

  const rng = opts?.bootstrapSeed !== undefined ? _makeMulberry32(opts.bootstrapSeed) : Math.random;
  const bootstrapStats = new Float64Array(B);
  if (cdfFn) {
    for (let draw = 0; draw < B; draw++) {
      const resample = _sortedResample(sorted, n, rng);
      let d = 0;
      for (let i = 0; i < n; i++) {
        const cv = cdfFn(resample[i]);
        d = Math.max(d, Math.abs((i + 1) / n - cv), Math.abs(cv - i / n));
      }
      bootstrapStats[draw] = d;
    }
  } else {
    const counts = new Uint32Array(n);
    for (let draw = 0; draw < B; draw++) {
      counts.fill(0);
      for (let i = 0; i < n; i++) counts[Math.floor(rng() * n)]++;
      let rank = 0;
      let d = 0;
      for (let i = 0; i < n; i++) {
        if (counts[i] === 0) continue;
        const end = rank + counts[i];
        const cv = cdfValues[i];
        // The extreme empirical CDF values for repeated samples are at the two ends of the run.
        d = Math.max(d, Math.abs(end / n - cv), Math.abs(cv - rank / n));
        rank = end;
      }
      bootstrapStats[draw] = d;
    }
  }

  let countGe = 0;
  for (let i = 0; i < B; i++) {
    if (bootstrapStats[i] >= dMax) countGe++;
  }
  const pValueEmpirical = countGe / B;
  const { bootstrapMean, bootstrapStd } = _bootstrapSummary(bootstrapStats);

  return {
    statistic: dMax,
    pValueEmpirical,
    bootstrapStatistics: bootstrapStats,
    bootstrapMean,
    bootstrapStd,
  } satisfies KSBootstrapResult;
}
