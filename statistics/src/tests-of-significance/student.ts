import { mathTyped, divideByScale, scaleForVariance } from '@danielsimonjr/mathts-core';
import { numberVector, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { matrixVector } from '@danielsimonjr/mathts-geometry/internal';
import { type f64, _mean, _variance, _tPValue, type TTestResult } from './shared.js';

// =============================================================================
// studentTTest
// =============================================================================

/**
 * Student's t-test.
 *
 * One-sample: test whether the sample mean differs from a hypothesized mean (`popmean`).
 * Omit the second argument or pass `null` to test against μ = 0; pass a finite number for
 * SciPy `ttest_1samp(x, popmean)`.
 * Two-sample: Welch's t-test (unequal variances) when the second argument is a sample array.
 *
 * @param sample1 - First sample as an array, typed array or matrix vector
 * @param sample2 - Second sample array (two-sample Welch), or hypothesized mean `popmean` (one-sample)
 * @returns Test result with statistic, pValue, degreesOfFreedom
 *
 * @example
 * studentTTest([1, 2, 3, 4, 5]) // one-sample vs 0
 * studentTTest([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5.5) // one-sample vs 5.5
 * studentTTest([1, 2, 3], [4, 5, 6]) // two-sample Welch
 */
export const studentTTest = /* @__PURE__ */ mathTyped('studentTTest', {
  any: studentTTestValue,
  'any, any': studentTTestValue,
}) as typeof studentTTestValue;

function studentTTestValue(
  first: ScientificVector | Float64Array,
  sample2?: ScientificVector | Float64Array | number | null
): TTestResult {
  const sample1 = numberVector('studentTTest', first);
  if (sample1.length < 2) throw new Error('studentTTest: sample1 must have at least 2 elements');

  if (sample2 === undefined || sample2 === null) {
    return _oneSampleTTest(sample1, 0);
  }

  if (typeof sample2 === 'number') {
    if (!Number.isFinite(sample2)) {
      throw new TypeError(
        'studentTTest: popmean (second argument) must be a finite number for a one-sample test'
      );
    }
    return _oneSampleTTest(sample1, sample2);
  }

  if (!Array.isArray(sample2) && !ArrayBuffer.isView(sample2) && !matrixVector(sample2)) {
    throw new TypeError(
      'studentTTest: second argument must be a sample vector (two-sample) or a finite number (popmean)'
    );
  }
  const second = numberVector('studentTTest', sample2);
  if (second.length < 2) throw new Error('studentTTest: sample2 must have at least 2 elements');

  // Welch's two-sample t-test
  const n1 = sample1.length;
  const n2 = second.length;
  let a = sample1;
  let b = second;
  let v1 = _variance(a);
  let v2 = _variance(b);
  // The statistic squares the variances. For a variance outside [2^-400, 2^400] both samples are
  // divided by one exact power of 2 (the statistic and the degrees of freedom do not change).
  // The scale is exact, so data of order 1 keeps its plain path (#1280).
  const scale = scaleForVariance(Math.max(v1, v2), a, b);
  if (scale !== 1) {
    a = divideByScale(a, scale);
    b = divideByScale(b, scale);
    v1 = _variance(a);
    v2 = _variance(b);
  }
  const m1 = _mean(a);
  const m2 = _mean(b);
  const se = Math.sqrt(v1 / n1 + v2 / n2);
  const t = (m1 - m2) / se;

  // Welch-Satterthwaite degrees of freedom
  const num = (v1 / n1 + v2 / n2) ** 2;
  const den = (v1 / n1) ** 2 / (n1 - 1) + (v2 / n2) ** 2 / (n2 - 1);
  const df = num / den;

  return { statistic: t, pValue: _tPValue(t, df), degreesOfFreedom: df };
}

/** One-sample Student's t against hypothesized mean `mu` (SciPy `ttest_1samp`, two-sided). */
function _oneSampleTTest(sample: f64[], mu: f64): TTestResult {
  const n = sample.length;
  let data = sample;
  let popmean = mu;
  let v = _variance(data);
  // The statistic does not change when the sample and `mu` are divided by one exact power of 2.
  // A variance outside [2^-400, 2^400] gets that scale (#1280).
  const scale = scaleForVariance(v, data);
  if (scale !== 1) {
    data = divideByScale(data, scale);
    popmean = mu / scale;
    v = _variance(data);
  }
  const m = _mean(data);
  const s = Math.sqrt(v);
  const t = (m - popmean) / (s / Math.sqrt(n));
  const df = n - 1;
  return { statistic: t, pValue: _tPValue(t, df), degreesOfFreedom: df };
}
