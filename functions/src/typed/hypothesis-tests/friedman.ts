import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { hasNaN } from '@danielsimonjr/mathts-matrix/internal';
import { type f64, _chiSquaredPValue } from './shared.js';

/**
 * Friedman test - non-parametric repeated-measures ANOVA across k related
 * groups of the same n blocks. chi-square with k-1 df. scipy.stats.friedmanchisquare.
 */
export function friedmanTest(groupsInput: NativeMatrixInput<f64[][]>): {
  statistic: f64;
  pValue: f64;
  degreesOfFreedom: number;
} {
  const groups: f64[][] = nativeMatrixRows(groupsInput);
  const k = groups.length;
  if (k < 3) throw new Error('friedmanTest: need at least 3 related groups');
  const n = groups[0].length;
  for (const g of groups)
    if (g.length !== n) throw new Error('friedmanTest: all groups must be the same length');
  const rankSums = new Array<number>(k).fill(0);
  let tieCorrection = 0;
  if (groups.some(hasNaN)) {
    return { statistic: NaN, pValue: NaN, degreesOfFreedom: k - 1 };
  }
  for (let block = 0; block < n; block++) {
    const row = groups.map((g) => g[block]);
    const order = row.map((_, i) => i).sort((i, j) => row[i] - row[j]);
    const ranks = new Array<number>(k);
    for (let i = 0; i < k;) {
      let j = i + 1;
      while (j < k && row[order[j]] === row[order[i]]) j++;
      const avg = (i + 1 + j) / 2;
      const t = j - i;
      if (t > 1) tieCorrection += t * t * t - t;
      for (let m = i; m < j; m++) ranks[order[m]] = avg;
      i = j;
    }
    for (let g = 0; g < k; g++) rankSums[g] += ranks[g];
  }
  let stat =
    (12 / (n * k * (k + 1))) * rankSums.reduce((acc, rr) => acc + rr * rr, 0) - 3 * n * (k + 1);
  const c = 1 - tieCorrection / (n * k * (k * k - 1));
  if (c !== 0) stat /= c;
  const df = k - 1;
  return { statistic: stat, pValue: _chiSquaredPValue(stat, df), degreesOfFreedom: df };
}
