import { laurent, type LaurentPolynomial } from '@danielsimonjr/mathts-algebra';
import { check } from './roots.js';

/**
 * Apply eᵢ or fᵢ to an English semistandard tableau of type A, or return null at the end of a string.
 * @example crystalOperator([[1,1],[2]],1,'f') // [[1,2],[2]]
 */
export function crystalOperator(
  tableau: readonly (readonly number[])[],
  i: number,
  operator: 'e' | 'f'
): number[][] | null {
  check(
    Number.isSafeInteger(i) &&
      i >= 1 &&
      i < Number.MAX_SAFE_INTEGER &&
      (operator === 'e' || operator === 'f'),
    'Invalid crystal operator'
  );
  check(Array.isArray(tableau) && tableau.length <= 4096, 'Invalid tableau');
  const rows: number[][] = [];
  let total = 0;
  for (const row of tableau) {
    const above = rows.at(-1);
    check(
      Array.isArray(row) &&
        row.length > 0 &&
        (!above || row.length <= above.length) &&
        (total += row.length) <= 4096,
      'Expected partition shape up to 4096 cells'
    );
    for (let j = 0; j < row.length; j++)
      check(
        Number.isSafeInteger(row[j]) &&
          row[j] > 0 &&
          (!j || row[j - 1] <= row[j]) &&
          (!above || above[j] < row[j]),
        'Expected semistandard tableau'
      );
    rows.push([...row]);
  }
  // Bottom to top, left to right. Cancel i+1 followed by i, including nested pairs.
  const pending: [number, number][] = [];
  let last: [number, number] | undefined;
  for (let r = rows.length - 1; r >= 0; r--)
    for (let j = 0; j < rows[r].length; j++) {
      if (rows[r][j] === i + 1) pending.push([r, j]);
      else if (rows[r][j] === i) {
        if (pending.length) pending.pop();
        else last = [r, j];
      }
    }
  const pos = operator === 'e' ? pending[0] : last;
  if (!pos) return null;
  rows[pos[0]][pos[1]] += operator === 'e' ? -1 : 1;
  return rows;
}

/** Sparse quantum R matrix on two copies of the vector representation. */
export interface VectorR {
  /** Matrix size n² by n², indexed in lexicographic order starting at zero. */
  size: number;
  entries: { row: number; column: number; value: LaurentPolynomial }[];
}

/**
 * Sparse vector R in gl normalization (variable q), or sl normalization with q=uⁿ and scalar u⁻¹.
 * @example vectorRMatrix(2,'sl').size // 4
 */
export function vectorRMatrix(n: number, normalization: 'gl' | 'sl' = 'gl'): VectorR {
  check(
    Number.isInteger(n) && n >= 2 && n <= 32 && (normalization === 'gl' || normalization === 'sl'),
    'Expected rank parameter 2 through 32 and gl or sl normalization'
  );
  const sl = normalization === 'sl';
  const variable = sl ? 'u' : 'q',
    shift = sl ? -1 : 0,
    step = sl ? n : 1;
  const equal = laurent([variable], [[[step + shift], 1n]]);
  const distinct = laurent([variable], [[[shift], 1n]]);
  const correction = laurent(
    [variable],
    [
      [[step + shift], 1n],
      [[-step + shift], -1n],
    ]
  );
  const entries: VectorR['entries'] = [];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const column = i * n + j;
      entries.push({ row: column, column, value: i === j ? equal : distinct });
      if (i > j) entries.push({ row: j * n + i, column, value: correction });
    }
  return { size: n * n, entries };
}
