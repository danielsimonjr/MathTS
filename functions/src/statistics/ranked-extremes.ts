import { maxSelect, minSelect } from '@danielsimonjr/mathts-statistics/internal/analysis';

function checkRank(fn: string, list: unknown, n: unknown): void {
  if (!Array.isArray(list) && !(list instanceof Float64Array)) {
    throw new TypeError(`${fn}: list must be an array of numbers`);
  }
  for (const v of list) {
    if (typeof v !== 'number') throw new TypeError(`${fn}: list must hold only numbers`);
  }
  if (typeof n !== 'number') throw new TypeError(`${fn}: n must be a number, got ${typeof n}`);
  if (!Number.isInteger(n) || n === 0 || Math.abs(n) > list.length) {
    throw new RangeError(
      `${fn}: |n| must be an integer from 1 to the length ${list.length} of the list, got ${n}`
    );
  }
}

/**
 * The `n`-th largest element of a list (Wolfram `RankedMax`).
 *
 * @param list - Numbers; a NaN is an error
 * @param n - Rank from 1 to the length. A negative `n` gives the `|n|`-th smallest element.
 *
 * @example
 * RankedMax([3, 1, 4, 1, 5], 2) // 4
 */
export function RankedMax(list: readonly number[] | Float64Array, n: number): number {
  checkRank('RankedMax', list, n);
  const values = Array.from(list);
  return n > 0 ? maxSelect(values, n)[n - 1] : minSelect(values, -n)[-n - 1];
}

/**
 * The `n`-th smallest element of a list (Wolfram `RankedMin`).
 *
 * @param list - Numbers; a NaN is an error
 * @param n - Rank from 1 to the length. A negative `n` gives the `|n|`-th largest element.
 *
 * @example
 * RankedMin([3, 1, 4, 1, 5], 3) // 3
 */
export function RankedMin(list: readonly number[] | Float64Array, n: number): number {
  checkRank('RankedMin', list, n);
  return RankedMax(list, -n);
}
