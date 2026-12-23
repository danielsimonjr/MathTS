import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { rankdata } from '../descriptive-measures/moments.js';
import { normalSfStd } from '../families/family-core/tail-math.js';
import { assertOptions } from '../families/parametric-families/data-families.js';
import {
  readAlpha,
  readTail,
  type TestDecision,
  type TestTail,
} from '../matlab-procedures/location-scale-tests.js';

type Sample = ArrayLike<number> | VectorMatrix;

/** Options of {@link ranksum}. */
export interface RanksumOptions {
  /** Significance level in `(0, 1)` (default 0.05). */
  alpha?: number;
  /** Alternative for the median of `x`: `'both'` (default), `'right'` (greater) or `'left'`. */
  tail?: TestTail;
  /**
   * `'exact'` or `'approximate'` (normal, with tie and continuity correction). The default is the
   * MATLAB rule: exact when the smaller sample has fewer than 10 values and both have fewer than 20.
   */
  method?: 'exact' | 'approximate';
}

/** Result of {@link ranksum}. */
export interface RanksumResult extends TestDecision {
  /** Sum of the ranks of `x` in the joint sample. */
  rankSum: number;
  /** z statistic of the normal approximation; absent for the exact method. */
  zValue?: number;
}

/** Largest number of steps of the exact count. */
const MAX_EXACT_WORK = 2e8;

/**
 * Exact tails `P(R <= r)` and `P(R >= r)` of the rank sum of `m` items drawn from the ranks. The
 * ranks can be tied (halves): the count runs over twice the rank.
 */
function exactTails(ranks: readonly number[], m: number, r: number): [number, number] {
  const doubled = ranks.map((v) => Math.round(2 * v));
  const largest = doubled
    .slice()
    .sort((a, b) => b - a)
    .slice(0, m)
    .reduce((s, v) => s + v, 0);
  if (ranks.length * m * largest > MAX_EXACT_WORK) {
    throw new RangeError("ranksum: the samples are too large for method 'exact'");
  }
  // ways[k][s]: share of the subsets of size k with the doubled rank sum s.
  const ways = Array.from({ length: m + 1 }, () => new Float64Array(largest + 1));
  ways[0][0] = 1;
  doubled.forEach((v, i) => {
    for (let k = Math.min(m, i + 1); k >= 1; k--) {
      const [to, from] = [ways[k], ways[k - 1]];
      for (let s = largest; s >= v; s--) to[s] += from[s - v];
    }
  });
  const target = Math.round(2 * r);
  let [below, above, total] = [0, 0, 0];
  ways[m].forEach((w, s) => {
    total += w;
    if (s <= target) below += w;
    if (s >= target) above += w;
  });
  return [below / total, above / total];
}

/**
 * Wilcoxon rank sum test (MATLAB `ranksum`), equivalent to the Mann-Whitney U test. The exact
 * method also handles ties: it counts the subsets of the tied ranks. NaN values are left out.
 * `mannWhitneyTest` is the SciPy form.
 *
 * @param x - First sample
 * @param y - Second sample
 * @param options - `alpha`, `tail` and `method`
 *
 * @example
 * ```ts
 * ranksum([1, 2, 3], [4, 5, 6]).pValue; // 0.1
 * ```
 */
export function ranksum(x: Sample, y: Sample, options: RanksumOptions = {}): RanksumResult {
  const fn = 'ranksum';
  assertOptions(fn, options, ['alpha', 'tail', 'method']);
  const alpha = readAlpha(fn, options.alpha);
  const tail = readTail(fn, options.tail);
  const keep = (v: number): boolean => !Number.isNaN(v);
  const a = Array.from(numberVector(fn, x)).filter(keep);
  const b = Array.from(numberVector(fn, y)).filter(keep);
  const [nx, ny] = [a.length, b.length];
  if (nx === 0 || ny === 0) {
    throw new RangeError(`${fn}: both samples need a value that is not NaN`);
  }
  const method =
    options.method ?? (Math.min(nx, ny) < 10 && nx + ny < 20 ? 'exact' : 'approximate');
  if (method !== 'exact' && method !== 'approximate') {
    throw new TypeError(`${fn}: method must be 'exact' or 'approximate'`);
  }
  const ranks = Array.from(rankdata([...a, ...b]));
  const rankSum = ranks.slice(0, nx).reduce((s, v) => s + v, 0);
  const n = nx + ny;
  if (method === 'exact') {
    // The complement of a subset has the opposite tail, so count the smaller sample.
    const own = nx <= ny;
    const [low, high] = own
      ? exactTails(ranks, nx, rankSum)
      : exactTails(ranks, ny, (n * (n + 1)) / 2 - rankSum);
    const [below, above] = own ? [low, high] : [high, low];
    const pValue =
      tail === 'both' ? Math.min(1, 2 * Math.min(below, above)) : tail === 'right' ? above : below;
    return { h: pValue <= alpha, pValue, rankSum };
  }
  const counts = new Map<number, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
  let ties = 0;
  for (const t of counts.values()) ties += t ** 3 - t;
  const variance = ((nx * ny) / 12) * (n + 1 - ties / (n * (n - 1)));
  const distance = rankSum - (nx * (n + 1)) / 2;
  const correction = tail === 'both' ? Math.sign(distance) : tail === 'right' ? 1 : -1;
  // All values equal: no evidence against the null hypothesis.
  const zValue = variance > 0 ? (distance - 0.5 * correction) / Math.sqrt(variance) : 0;
  const pValue =
    tail === 'both'
      ? 2 * normalSfStd(Math.abs(zValue))
      : normalSfStd(tail === 'right' ? zValue : -zValue);
  return { h: pValue <= alpha, pValue, rankSum, zValue };
}
