import { multipleTest } from '../statistical-inference/contingency-and-multiple-testing.js';
import { type f64 } from './shared.js';

/**
 * Multiple-comparison p-value correction: bonferroni, holm (step-down), or bh
 * (Benjamini-Hochberg FDR). Matches statsmodels multipletests.
 *
 * Same algorithm as {@link multipleTest} (`../../statistics/statistical-inference/contingency-and-multiple-testing.js`) —
 * an equivalent alias kept for backward-compatible naming; both names are
 * supported and always return identical results.
 */
export function multipleComparison(
  pValues: f64[],
  method: 'bonferroni' | 'holm' | 'bh' | 'by' = 'bh'
): f64[] {
  return multipleTest(pValues, method);
}
