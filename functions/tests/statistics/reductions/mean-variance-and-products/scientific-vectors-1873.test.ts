import { expect, it } from 'vitest';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import * as math from '../../../../dist/index.js';

const a = [1, 2, 3];
const b = [4, 6, 3];
const cases = [
  ['distance2D', [a, b]],
  ['distance3D', [a, b]],
  ['distanceND', [a, b]],
  ['manhattanDistance', [a, b]],
  ['chebyshevDistance', [a, b]],
  ['minkowskiDistance', [a, b, 3]],
  ['angle2D', [a, b]],
  ['angle3D', [a, b]],
  ['dot3D', [a, b]],
  ['triangleArea', [a, b, [0, 0]]],
  ['distancePointToLine2D', [a, b, [0, 0]]],
  ['quickSelect', [b, 1]],
  ['medianSelect', [b]],
] as const;

for (const [name, args] of cases) {
  it(`${name} reads the coordinates of dense and sparse vectors`, () => {
    const expected = Reflect.apply(math[name], undefined, args);
    const expression = `${name}(${args.map((value) => JSON.stringify(value)).join(', ')})`;
    expect(math.evaluate(expression)).toBe(expected);
    for (const box of [
      (v: number[]) => math.matrix(v),
      (v: number[]) => DenseMatrix.fromArray([v]),
      (v: number[]) => math.sparse(v.map((x) => [x])),
    ]) {
      const values = args.map((x) => (Array.isArray(x) ? box(x) : x));
      expect(Reflect.apply(math[name], undefined, values)).toBe(expected);
      const names = values.map((_, i) => 'arg' + i);
      const scope = Object.fromEntries(names.map((key, i) => [key, values[i]]));
      expect(math.evaluate(name + '(' + names.join(',') + ')', scope)).toBe(expected);
    }
  });
}

it('refuses a rectangular matrix with two non-singleton axes as a coordinate vector', () => {
  expect(() =>
    math.quickSelect(
      math.matrix([
        [1, 2],
        [3, 4],
      ]),
      1
    )
  ).toThrow(/expected a vector/);
});
