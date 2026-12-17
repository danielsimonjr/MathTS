import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { mulberry32 as _makeMulberry32 } from '@danielsimonjr/mathts-core';
import { computePool } from '@danielsimonjr/mathts-parallel';
import { assertLoopOrder } from '../../shared/limits.js';
import {
  assertNumberScalar,
  collectionSize,
  numberVector,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { matrixVector } from '../../shared/vector-transform.js';
import {
  type f64,
  type NoBootstrap,
  HYPOTHESIS_THRESHOLD,
  CHI_BOOTSTRAP_MAX_DRAWS,
  _bootstrapSummary,
  _bootstrapCount,
  _chiSquaredPValue,
  type ChiSquareResult,
  type BootstrapOptions,
  type ChiSquareBootstrapResult,
} from './shared.js';

// =============================================================================
// chiSquareTest
// =============================================================================

/**
 * Chi-square goodness-of-fit test (1D) or independence test (2D contingency table).
 *
 * 1D form: tests whether observed frequencies match expected frequencies.
 *   chi2 = sum((O_i - E_i)^2 / E_i), df = length - 1.
 *
 * 2D form: when called with a single 2D `observed` array (rows x cols),
 *   tests independence of two categorical variables. Expected cell counts
 *   are auto-computed from row totals * col totals / grand total.
 *   chi2 = sum_{i,j} ((O_ij - E_ij)^2 / E_ij), df = (rows-1) * (cols-1).
 *
 * Worker dispatch (Slice 3.10): For the 1D form with ≥ 4096 categories the
 * element-wise reduction `(o-e)²/e` is computed via `applyKernel2` + `sum`
 * on the worker pool. The 2D form stays on the main thread (reduction over a
 * 2D grid — marshal cost dominates).
 *
 * Bootstrap (Slice 5.11): When `opts.bootstrap > 0`, the observed counts are
 * resampled with replacement from a multinomial distribution (preserving the
 * total count), the statistic is re-computed for each resample, and the
 * empirical p-value is the fraction of resampled statistics ≥ the base.
 *
 * Complementary to (NOT a duplicate of) `chi2Contingency`
 * (`statistics/inference/contingency-and-multiple-testing.js`): this function's 2D form is a plain
 * independence test, while `chi2Contingency` is the
 * `scipy.stats.chi2_contingency`-parity contingency test, adding the Yates
 * continuity correction (2x2 tables), an expected-frequency table, and
 * Cramér's V effect size.
 *
 * @param observed - 1D observed counts, OR 2D contingency table (rows x cols)
 * @param expected - 1D expected counts (required for 1D form; omit for 2D)
 * @param opts     - Optional bootstrap settings
 * @returns Chi-square test result (or bootstrap result when `opts.bootstrap > 0`)
 *
 * @example
 * chiSquareTest([10, 20, 30], [20, 20, 20])     // 1D goodness-of-fit
 * chiSquareTest([[10, 20], [30, 40]])           // 2D independence test
 * chiSquareTest([10, 20, 30], [20, 20, 20], { bootstrap: 500 }) // bootstrap
 */
export async function chiSquareTest(
  observed: NativeMatrixInput<f64[] | f64[][]>,
  expected?: f64[] | VectorMatrix,
  opts?: NoBootstrap
): Promise<ChiSquareResult>;
export async function chiSquareTest(
  observed: NativeMatrixInput<f64[] | f64[][]>,
  expected?: f64[] | VectorMatrix,
  opts?: BootstrapOptions
): Promise<ChiSquareResult | ChiSquareBootstrapResult>;
/** Implementation signature of the overloads above; the documented contract is on the first overload. */
export async function chiSquareTest(
  input: NativeMatrixInput<f64[] | f64[][]>,
  expectedInput?: f64[] | VectorMatrix,
  opts?: BootstrapOptions
): Promise<ChiSquareResult | ChiSquareBootstrapResult> {
  // A single two-dimensional operand is the contingency table. With expected
  // counts, a matrix row or column is the observed frequency vector.
  const observed = matrixVector(input)
    ? expectedInput !== undefined || collectionSize(input).length === 1
      ? numberVector('chiSquareTest', input)
      : nativeMatrixRows<f64[][]>(input)
    : input;
  const expected = matrixVector(expectedInput)
    ? numberVector('chiSquareTest', expectedInput)
    : expectedInput;
  const B = _bootstrapCount('chiSquareTest', opts);
  // 2D contingency table form — stays on main thread
  if (Array.isArray(observed[0])) {
    const obs2d = observed as f64[][];
    const rows = obs2d.length;
    if (rows < 2) throw new Error('chiSquareTest: contingency table needs >= 2 rows');
    const cols = obs2d[0].length;
    if (cols < 2) throw new Error('chiSquareTest: contingency table needs >= 2 cols');
    for (let i = 0; i < rows; i++) {
      if (obs2d[i].length !== cols) {
        throw new Error('chiSquareTest: contingency table must be rectangular');
      }
    }

    const rowTotals = new Array<f64>(rows).fill(0);
    const colTotals = new Array<f64>(cols).fill(0);
    let grand = 0;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const v = obs2d[i][j];
        assertNumberScalar('chiSquareTest', v);
        rowTotals[i] += v;
        colTotals[j] += v;
        grand += v;
      }
    }
    if (grand <= 0) throw new Error('chiSquareTest: contingency table sum must be positive');

    let statistic = 0;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const e = (rowTotals[i] * colTotals[j]) / grand;
        if (e <= 0) continue; // skip zero-expected cells
        const o = obs2d[i][j];
        statistic += ((o - e) * (o - e)) / e;
      }
    }
    const df = (rows - 1) * (cols - 1);
    return { statistic, pValue: _chiSquaredPValue(statistic, df), degreesOfFreedom: df };
  }

  // 1D goodness-of-fit form
  const obs1d = observed as f64[];
  if (!expected) {
    throw new Error('chiSquareTest: 1D form requires expected array');
  }
  if (obs1d.length !== expected.length) {
    throw new Error('chiSquareTest: observed and expected must have the same length');
  }
  if (obs1d.length < 2) {
    throw new Error('chiSquareTest: need at least 2 categories');
  }

  // Validate expected values upfront (cannot be deferred to workers)
  for (let i = 0; i < expected.length; i++) {
    assertNumberScalar('chiSquareTest', obs1d[i]);
    assertNumberScalar('chiSquareTest', expected[i]);
    if (expected[i] <= 0) throw new Error('chiSquareTest: expected values must be positive');
  }

  const df = obs1d.length - 1;
  const n = obs1d.length;
  // `expected` is narrowed to f64[] by the guard above; capture it in a const so
  // the narrowing is visible inside the nested bootstrap closure below.
  const expectedSafe = expected;

  // --- Worker-dispatch path: element-wise (o-e)²/e reduction via pool --------
  let baseStatistic: f64;
  if (n >= HYPOTHESIS_THRESHOLD && computePool.shouldParallelize(n, 'chiSquareTest')) {
    const obsF64 = new Float64Array(obs1d);
    const expF64 = new Float64Array(expected);
    const perElem = await computePool.applyKernel2(
      obsF64,
      expF64,
      '(o, e) => (o - e) * (o - e) / e'
    );
    const sumResult = await computePool.sum(perElem.result);
    baseStatistic = sumResult.result;
  } else {
    // --- Sequential fallback -------------------------------------------------
    baseStatistic = 0;
    for (let i = 0; i < n; i++) {
      baseStatistic += (obs1d[i] - expected[i]) ** 2 / expected[i];
    }
  }

  const baseResult: ChiSquareResult = {
    statistic: baseStatistic,
    pValue: _chiSquaredPValue(baseStatistic, df),
    degreesOfFreedom: df,
  };

  // --- Bootstrap path (Slice 5.11) ------------------------------------------
  if (B === 0) return baseResult;
  // A NaN statistic compares false with every resample, so the draws would give a p-value of 0.
  if (Number.isNaN(baseStatistic)) {
    return {
      statistic: baseStatistic,
      pValueEmpirical: NaN,
      bootstrapStatistics: new Float64Array(B).fill(NaN),
      bootstrapMean: NaN,
      bootstrapStd: NaN,
    } satisfies ChiSquareBootstrapResult;
  }

  // Build cumulative expected probability distribution for multinomial sampling.
  let totalExpected = 0;
  for (let i = 0; i < n; i++) totalExpected += expected[i];
  const cumProbs = new Float64Array(n);
  let cum = 0;
  for (let i = 0; i < n; i++) {
    cum += expected[i] / totalExpected;
    cumProbs[i] = cum;
  }

  // Total observed count — resample this many draws.
  let totalObs = 0;
  for (let i = 0; i < n; i++) totalObs += obs1d[i];
  // Each resample draws `totalObs` values, so the work is B * totalObs draws (#1154).
  assertLoopOrder(
    'chiSquareTest',
    'bootstrap * total count',
    B * totalObs,
    CHI_BOOTSTRAP_MAX_DRAWS
  );

  const rng = opts?.bootstrapSeed !== undefined ? _makeMulberry32(opts.bootstrapSeed) : Math.random;

  /**
   * Draw one multinomial resample: draw `totalObs` times from the expected
   * distribution, compute the chi² statistic against `expected`.
   */
  function _chiSquareBootstrapOnce(): f64 {
    const resampled = new Float64Array(n);
    for (let d = 0; d < totalObs; d++) {
      const u = rng();
      // Binary search in cumProbs
      let lo = 0;
      let hi = n - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cumProbs[mid] < u) lo = mid + 1;
        else hi = mid;
      }
      resampled[lo]++;
    }
    let stat = 0;
    for (let i = 0; i < n; i++) {
      stat += (resampled[i] - expectedSafe[i]) ** 2 / expectedSafe[i];
    }
    return stat;
  }

  // A plain loop: each resample is synchronous, so B promises and closures only held memory
  // (350 bytes each: 1e6 resamples of `kolmogorovSmirnovTest` took 3 s and 350 MB, 5e6 took
  // over 250 s) and gave the same order of rng draws and the same statistics.
  const bootstrapStats = new Float64Array(B);
  for (let idx = 0; idx < B; idx++) bootstrapStats[idx] = _chiSquareBootstrapOnce();

  let countGe = 0;
  for (let i = 0; i < B; i++) {
    if (bootstrapStats[i] >= baseStatistic) countGe++;
  }
  const pValueEmpirical = countGe / B;
  const { bootstrapMean, bootstrapStd } = _bootstrapSummary(bootstrapStats);

  return {
    statistic: baseStatistic,
    pValueEmpirical,
    bootstrapStatistics: bootstrapStats,
    bootstrapMean,
    bootstrapStd,
  } satisfies ChiSquareBootstrapResult;
}
