import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as math from '../../../dist/index.js';

const column = (values: number[]) => values.map((value) => [value]);

for (const [name, xs, ys, coefficients] of [
  ['expfit', [0, 1, 2], [2, 4, 8], [2, Math.LN2]],
  ['logfit', [1, Math.E, Math.E ** 2], [1, 3, 5], [2, 1]],
  ['powerfit', [1, 2, 3], [3, 12, 27], [3, 2]],
] as const) {
  it(name + ' fits row and column vectors with the same coefficients as arrays', () => {
    const expected = coefficients.map((value) => expect.closeTo(value, 12));
    expect(math[name]([...xs], [...ys])).toEqual(expected);
    const row = math.sparse([[...xs]]);
    const col = DenseMatrix.fromArray(column([...ys]));
    for (const [x, y, exemplar, values] of [
      [row, col, row, [expected]],
      [[...xs], col, col, column(expected)],
    ] as const) {
      for (const value of [
        Reflect.apply(math[name], undefined, [x, y]),
        math.evaluate(name + '(x,y)', { x, y }),
      ]) {
        expect(value).toBeInstanceOf(exemplar.constructor);
        expect((value as typeof exemplar).toArray()).toEqual(values);
      }
    }
  });
}

it('pchip reads both orientations and interpolates a linear data set exactly', () => {
  const x = math.sparse([[0, 1, 2]]);
  const y = DenseMatrix.fromArray([[1], [3], [5]]);
  expect(math.pchip(x, y, 1.5)).toBe(4);
  expect(math.evaluate('pchip(x,y,1.5)', { x, y })).toBe(4);
});

it('griddata preserves the points matrix storage for a rectangular output grid', () => {
  const points = [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ];
  const v = math.matrix([0, 1, 2, 3]);
  const x = math.matrix([1, 0]);
  const y = DenseMatrix.fromArray([[1]]);
  for (const p of [math.sparse(points), SparseMatrix.fromDense(DenseMatrix.fromArray(points))]) {
    for (const value of [
      math.griddata(p, v, x, y),
      math.evaluate('griddata(p,v,x,y)', { p, v, x, y }),
    ]) {
      expect(value).toBeInstanceOf(p.constructor);
      expect((value as typeof p).toArray()).toEqual([[3, 2]]);
    }
  }
});

it('leastSquares follows the right hand side representation for a full-rank system', () => {
  const a = math.matrix([
    [1, 0],
    [0, 1],
    [1, 1],
  ]);
  const values = [2, 3, 5];
  const expected = [expect.closeTo(2, 12), expect.closeTo(3, 12)];
  expect(math.leastSquares(a, values)).toEqual(expected);
  for (const [b, solution] of [
    [math.matrix(values), expected],
    [math.sparse([values]), [expected]],
    [DenseMatrix.fromArray(column(values)), column(expected)],
  ] as const) {
    for (const value of [math.leastSquares(a, b), math.evaluate('leastSquares(a,b)', { a, b })]) {
      expect(value).toBeInstanceOf(b.constructor);
      expect((value as typeof b).toArray()).toEqual(solution);
    }
  }
});

for (const name of ['interpolate', 'cspline'] as const) {
  it(name + ' returns a callable for matrix samples on direct and expression routes', () => {
    const x = math.sparse([[0, 1, 2]]);
    const y = DenseMatrix.fromArray([[1], [3], [5]]);
    for (const f of [math[name](x, y), math.evaluate(name + '(x,y)', { x, y })]) {
      expect((f as (x: number) => number)(1.5)).toBe(4);
    }
  });
}

it('curvefit returns a parameter vector with the initial guess storage', () => {
  const f = (x: number, p: number[]) => p[0] * x + p[1];
  const x = math.sparse([[0, 1, 2]]);
  const y = math.matrix([1, 3, 5]);
  const p = DenseMatrix.fromArray([[0], [0]]);
  const expected = [expect.closeTo(2, 9), expect.closeTo(1, 9)];
  expect(math.curvefit(f, x, y, [0, 0])).toEqual(expected);
  for (const result of [
    math.curvefit(f, x, y, p),
    math.evaluate('curvefit(f,x,y,p)', { f, x, y, p }),
  ]) {
    expect(result).toBeInstanceOf(DenseMatrix);
    expect((result as DenseMatrix).toArray()).toEqual(column(expected));
  }
});
