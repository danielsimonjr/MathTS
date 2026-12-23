import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { chiSquaredDist } from '../families/chi-squared.js';
import { normalIsfStd, normalSfStd } from '../families/family-core/tail-math.js';
import { assertOptions } from '../families/parametric-families/data-families.js';
import {
  readAlpha,
  readTail,
  type TestDecision,
  type TestTail,
} from '../matlab-procedures/location-scale-tests.js';

type Sample = ArrayLike<number> | VectorMatrix;

/** Options of {@link ztest} and {@link vartest}. */
export interface OneSampleTestOptions {
  /** Significance level in `(0, 1)` (default 0.05). */
  alpha?: number;
  /** Alternative: `'both'` (default), `'right'` (greater) or `'left'` (less). */
  tail?: TestTail;
}

/** Result of {@link ztest}. */
export interface ZTestResult extends TestDecision {
  /** Confidence interval for the mean at `1 - alpha`. */
  confidenceInterval: [number, number];
  /** z statistic. */
  statistic: number;
}

/** Result of {@link vartest}. */
export interface VarTestResult extends TestDecision {
  /** Confidence interval for the variance at `1 - alpha`. */
  confidenceInterval: [number, number];
  /** Chi-square statistic `(n - 1) s^2 / v`. */
  statistic: number;
  /** Degrees of freedom, `n - 1`. */
  degreesOfFreedom: number;
}

/** The values that are not NaN. */
function present(fn: string, x: Sample, least: number): number[] {
  const v = Array.from(numberVector(fn, x)).filter((a) => !Number.isNaN(a));
  if (v.length < least) {
    throw new RangeError(`${fn}: x must have at least ${least} values that are not NaN`);
  }
  return v;
}

/**
 * z test of a mean with a known standard deviation (MATLAB `ztest`). NaN values are left out.
 *
 * @param x - Sample
 * @param m - Hypothesized mean
 * @param sigma - Known standard deviation, positive
 * @param options - `alpha` and `tail`
 *
 * @example
 * ```ts
 * ztest([1, 2, 3], 0, 1).statistic; // 3.4641016151377544
 * ```
 */
export function ztest(
  x: Sample,
  m: number,
  sigma: number,
  options: OneSampleTestOptions = {}
): ZTestResult {
  const fn = 'ztest';
  assertOptions(fn, options, ['alpha', 'tail']);
  const alpha = readAlpha(fn, options.alpha);
  const tail = readTail(fn, options.tail);
  if (typeof m !== 'number' || typeof sigma !== 'number') {
    throw new TypeError(`${fn}: m and sigma must be numbers`);
  }
  if (!Number.isFinite(m)) throw new RangeError(`${fn}: m must be finite`);
  if (!(sigma > 0) || sigma === Infinity) {
    throw new RangeError(`${fn}: sigma must be positive and finite`);
  }
  const v = present(fn, x, 1);
  const mean = v.reduce((a, b) => a + b, 0) / v.length;
  const se = sigma / Math.sqrt(v.length);
  const statistic = (mean - m) / se;
  const pValue =
    tail === 'both'
      ? 2 * normalSfStd(Math.abs(statistic))
      : normalSfStd(tail === 'right' ? statistic : -statistic);
  const half = se * normalIsfStd(tail === 'both' ? alpha / 2 : alpha);
  return {
    h: pValue <= alpha,
    pValue,
    confidenceInterval: [
      tail === 'left' ? -Infinity : mean - half,
      tail === 'right' ? Infinity : mean + half,
    ],
    statistic,
  };
}

/**
 * Chi-square test of a variance (MATLAB `vartest`). NaN values are left out. The two-sample form
 * is `fTest`.
 *
 * @param x - Sample
 * @param v - Hypothesized variance, positive
 * @param options - `alpha` and `tail`
 *
 * @example
 * ```ts
 * vartest([1, 2, 3, 4, 5], 2.5).statistic; // 4
 * ```
 */
export function vartest(x: Sample, v: number, options: OneSampleTestOptions = {}): VarTestResult {
  const fn = 'vartest';
  assertOptions(fn, options, ['alpha', 'tail']);
  const alpha = readAlpha(fn, options.alpha);
  const tail = readTail(fn, options.tail);
  if (typeof v !== 'number') throw new TypeError(`${fn}: v must be a number`);
  if (!(v > 0) || v === Infinity) throw new RangeError(`${fn}: v must be positive and finite`);
  const data = present(fn, x, 2);
  const mean = data.reduce((a, b) => a + b, 0) / data.length;
  const sum = data.reduce((a, b) => a + (b - mean) ** 2, 0);
  const df = data.length - 1;
  const law = chiSquaredDist(df);
  const statistic = sum / v;
  const [below, above] = [law.cdf(statistic), law.sf(statistic)];
  const pValue = tail === 'both' ? 2 * Math.min(below, above) : tail === 'right' ? above : below;
  const level = tail === 'both' ? alpha / 2 : alpha;
  return {
    h: pValue <= alpha,
    pValue,
    confidenceInterval: [
      tail === 'left' ? 0 : sum / law.isf(level),
      tail === 'right' ? Infinity : sum / law.quantile(level),
    ],
    statistic,
    degreesOfFreedom: df,
  };
}
