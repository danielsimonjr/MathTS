import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as m from '../../../../dist/index.js';

const a = [1, 2, 3];
const b = [2, 1, 0];
const cases = [
  ['dct', [a]],
  ['idct', [a]],
  ['dst', [a]],
  ['idst', [a]],
  ['cross3D', [a, b]],
  ['convolve', [a, b]],
  ['correlate', [a, b]],
] as const;
for (const [name, args] of cases) {
  it(`${name} preserves vector storage and orientation`, () => {
    const fn = m[name];
    const expected = Reflect.apply(fn, undefined, args) as number[];
    const expr = `${name}(${args.map((x) => JSON.stringify(x)).join(',')})`;
    expect(m.evaluate(expr)).toEqual(m.matrix(expected));
    for (const box of [
      (v: number[]) => m.matrix(v),
      (v: number[]) => m.matrix([v]),
      (v: number[]) => m.sparse(v.map((x) => [x])),
      (v: number[]) => DenseMatrix.fromArray([v]),
      (v: number[]) => SparseMatrix.fromDense(DenseMatrix.fromArray(v.map((x) => [x]))),
    ]) {
      const wanted = box(expected);
      const operands: unknown[][] = [args.map((value) => box(value))];
      if (args.length === 2) operands.push([a, box(b)]);
      for (const values of operands) {
        const got = Reflect.apply(fn, undefined, values) as typeof wanted;
        expect(got.constructor).toBe(wanted.constructor);
        expect(got.toArray()).toEqual(wanted.toArray());
      }
    }
  });
}

for (const name of ['polyFit', 'chebyshevFit', 'legendreFit'] as const) {
  it(name + ' preserves coefficient vector storage with an explicit degree', () => {
    const xs = [-1, 0, 1, 2];
    const ys = [1, 0, 1, 4];
    const expected = m[name](xs, ys, 2);
    const column = m.sparse(ys.map((y) => [y]));
    const fitted = m[name](xs, column, 2);
    expect(fitted.constructor).toBe(column.constructor);
    expect(fitted.toArray()).toEqual(m.sparse(expected.map((y) => [y])).toArray());
    expect(m.evaluate(name + '([-1,0,1,2], [1,0,1,4], 2)')).toEqual(m.matrix(expected));
  });
}

for (const [name, args] of [
  ['rotateVector2D', [[2, 1], Math.PI / 2]],
  ['rotateVector3D', [[1, 0, 0], [0, 0, 1], Math.PI / 2]],
  [
    'projectVector',
    [
      [4, 3],
      [1, 0],
    ],
  ],
  [
    'reflectVector',
    [
      [4, 3],
      [1, 0],
    ],
  ],
  ['coordinateTransform', [[3, 4], 'cartesian', 'polar']],
] as const) {
  it(name + ' preserves the storage of transformed coordinates', () => {
    const expected = Reflect.apply(m[name], undefined, args) as number[];
    const boxed = args.map((x) => (Array.isArray(x) ? m.sparse(x.map((y) => [y])) : x));
    const result = Reflect.apply(m[name], undefined, boxed) as { toArray(): unknown };
    expect(result.toArray()).toEqual(m.sparse(expected.map((y) => [y])).toArray());
    const expr = name + '(' + args.map((x) => JSON.stringify(x)).join(',') + ')';
    expect(m.evaluate(expr)).toEqual(m.matrix(expected));
  });
}
