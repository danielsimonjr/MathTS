/** Exact repro from dogfood #700 */
import type { BigNumber, Complex } from '@danielsimonjr/mathts-core';
import { det } from '@danielsimonjr/mathts-functions';
import type { DenseMatrix } from '@danielsimonjr/mathts-matrix';

const d: number = det([
  [1, 2],
  [3, 4],
]);

declare const matrix: DenseMatrix;
const other: number | BigNumber | Complex = det(matrix);

type MustBeFalse<T extends false> = T;

// a matrix determinant stays the scalar union
const narrowed = det(matrix);
export type DeterminantIsNotAlwaysNumber = MustBeFalse<
  typeof narrowed extends number ? true : false
>;

export { d, other, narrowed };
