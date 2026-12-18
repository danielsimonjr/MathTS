import { Dual } from '@danielsimonjr/mathts-core';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { expect, it } from 'vitest';
import { evaluate, gradientAt, matrix, sparse } from '../../dist/index.js';

const coords = [3, 2];
const grad = [6, 1];

for (const [label, point, expected] of [
  ['rank one', matrix(coords), grad],
  ['boxed row', matrix([coords]), [grad]],
  ['boxed sparse column', sparse([[3], [2]]), [[6], [1]]],
  ['native row', DenseMatrix.fromArray([coords]), [grad]],
  ['native sparse column', SparseMatrix.fromDense(DenseMatrix.fromArray([[3], [2]])), [[6], [1]]],
] as const) {
  it(label + ' returns a gradient in the point representation and seeds a Dual array', () => {
    const seeds: number[][] = [];
    const field = (values: Dual[]) => {
      expect(Array.isArray(values)).toBe(true);
      expect(values.map((v) => v.value)).toEqual(coords);
      seeds.push(values.map((v) => v.deriv));
      const [x, y] = values;
      return x.mul(x).add(y);
    };
    const direct = gradientAt(field, point);
    expect(direct.constructor).toBe(point.constructor);
    expect(direct.toArray()).toEqual(expected);
    expect(seeds).toEqual([
      [1, 0],
      [0, 1],
    ]);
    const evaluated: unknown = evaluate('gradientAt(f, p)', { f: field, p: point });
    expect.assert(
      typeof evaluated === 'object' &&
        evaluated !== null &&
        'toArray' in evaluated &&
        typeof evaluated.toArray === 'function'
    );
    expect(evaluated.constructor).toBe(point.constructor);
    expect(evaluated.toArray()).toEqual(expected);
  });
}

it('rejects a non-vector point before invoking the callback', () => {
  const field = () => {
    throw new Error('unexpected callback');
  };
  expect(() =>
    gradientAt(
      field,
      matrix([
        [1, 2],
        [3, 4],
      ])
    )
  ).toThrow(/expected a vector/);
  expect(() => gradientAt(field, matrix(['x']))).toThrow(/expects number data/);
  expect(gradientAt(field, [] as readonly number[])).toEqual([]);
});
