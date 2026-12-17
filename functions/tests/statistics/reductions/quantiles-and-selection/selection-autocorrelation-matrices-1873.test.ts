import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as math from '../../../../dist/index.js';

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

it('crossCorrelation selects the first matrix operand for mixed storage and orientation', () => {
  const left = [1, 2];
  const right = [3, 4];
  const row = math.sparse([left]);
  const col = DenseMatrix.fromArray(column(right));
  expect(math.crossCorrelation(left, right)).toEqual([4, 11, 6]);
  for (const [a, b, exemplar, values] of [
    [row, right, row, [[4, 11, 6]]],
    [left, col, col, [[4], [11], [6]]],
    [row, col, row, [[4, 11, 6]]],
  ] as const) {
    for (const result of [
      Reflect.apply(math.crossCorrelation, undefined, [a, b]),
      math.evaluate('crossCorrelation(a,b)', { a, b }),
    ]) {
      expect(result).toBeInstanceOf(exemplar.constructor);
      expect((result as typeof exemplar).toArray()).toEqual(values);
    }
  }
});
