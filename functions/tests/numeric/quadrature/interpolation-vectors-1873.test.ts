import { expect, it } from 'vitest';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import * as m from '../../../dist/index.js';

const xs = [0, 1, 2];
const ys = [0, 1, 4];
const row = DenseMatrix.fromArray([xs]);
const column = m.sparse(ys.map((y) => [y]));

for (const name of ['linearInterp', 'lagrangeInterp', 'newtonInterp', 'pchipInterp'] as const) {
  it(name + ' accepts mixed vector storage and preserves scalar results', () => {
    const expected = m[name](xs, ys, 1.5);
    expect(m[name](row, column, 1.5)).toBeCloseTo(expected);
    expect(m.evaluate(name + '(x,y,1.5)', { x: row, y: column })).toBeCloseTo(expected);
    expect(m.evaluate(name + '([0,1,2], [0,1,4], 1.5)')).toBeCloseTo(expected);
    expect(() =>
      m[name](
        m.matrix([
          [1, 2],
          [3, 4],
        ]),
        ys,
        1.5
      )
    ).toThrow(/vector/);
  });
}

it('accepts vector derivatives and spline coordinates', () => {
  const scope = { x: row, y: column, dy: m.matrix([[0, 2, 4]]) };
  expect(m.evaluate('hermiteInterp(x,y,dy,1.5)', scope)).toBeCloseTo(2.25);
  const spline: unknown = m.evaluate('cubicSpline(x,y)', scope);
  if (typeof spline !== 'function') throw new TypeError('Expected a spline function');
  expect(spline(1.5)).toBeCloseTo(m.cubicSpline(xs, ys)(1.5));
  expect(m.hermiteInterp(row, column, m.matrix([0, 2, 4]), 1.5)).toBeCloseTo(2.25);
  expect(m.cubicSpline(row, column)(1.5)).toBeCloseTo(m.cubicSpline(xs, ys)(1.5));
});
