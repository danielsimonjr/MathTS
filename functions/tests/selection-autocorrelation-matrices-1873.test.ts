import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as math from '../dist/index.js';

const input = [7, 2, 5];
const column = (xs: number[]) => xs.map((x) => [x]);

for (const [name, extra, expected] of [
  ['minSelect', [2], [2, 5]],
  ['maxSelect', [2], [7, 5]],
  ['autoCorrelation', [], [35, 24, 78, 24, 35]],
] as const) {
  it(name + ' preserves vector storage and orientation directly and in expressions', () => {
    expect(Reflect.apply(math[name], undefined, [input, ...extra])).toEqual(expected);
    for (const [matrix, values] of [
      [math.matrix(input), expected],
      [math.matrix([input]), [expected]],
      [math.sparse(column(input)), column([...expected])],
      [DenseMatrix.fromArray(column(input)), column([...expected])],
      [SparseMatrix.fromDense(DenseMatrix.fromArray([input])), [expected]],
    ] as const) {
      const expression = name + '(' + ['a', ...extra].join(',') + ')';
      const before = matrix.toArray();
      for (const result of [
        Reflect.apply(math[name], undefined, [matrix, ...extra]),
        math.evaluate(expression, { a: matrix }),
      ]) {
        expect(result).toBeInstanceOf(matrix.constructor);
        expect((result as typeof matrix).toArray()).toEqual(values);
      }
      expect(matrix.toArray()).toEqual(before);
    }
  });
}

it('preserves the empty row or column when selecting zero elements', () => {
  const row = math.sparse([input]);
  const col = DenseMatrix.fromArray(column(input));
  const emptyRow = math.minSelect(row, 0);
  const emptyColumn = math.maxSelect(col, 0);
  expect(emptyRow).toBeInstanceOf(row.constructor);
  expect(math.size(emptyRow)).toEqual([1, 0]);
  expect.assert(emptyColumn instanceof DenseMatrix);
  expect([emptyColumn.rows, emptyColumn.cols]).toEqual([0, 1]);
});
