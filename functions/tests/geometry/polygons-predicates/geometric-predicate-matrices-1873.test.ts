import { describe, expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as m from '../../../dist/index.js';

const a = [0, 0],
  b = [2, 0],
  c = [0, 2],
  inside = [0.5, 0.5];
const concave = [a, b, [1, 0.5], [2, 2], c];
function invoke(
  name:
    | 'orient2D'
    | 'orient3D'
    | 'inCircle'
    | 'pointInTriangle'
    | 'polygonIsConvex'
    | 'barycentricCoordinates',
  args: unknown[]
) {
  const keys = args.map((_, i) => 'arg' + i);
  const scope = Object.fromEntries(keys.map((key, i) => [key, args[i]]));
  return [
    Reflect.apply(m[name], undefined, args),
    m.evaluate(name + '(' + keys.join(',') + ')', scope),
  ];
}

describe('native geometric predicates', () => {
  const cases = [
    ['orient2D', 'counterclockwise triangle', [a, b, c], 1],
    ['orient2D', 'clockwise triangle', [a, c, b], -1],
    [
      'orient3D',
      'right-handed tetrahedron',
      [
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ],
      1,
    ],
    ['inCircle', 'interior point', [a, b, c, inside], 1],
    ['inCircle', 'point on the circumcircle', [a, b, c, [2, 2]], 0],
    ['pointInTriangle', 'interior point', [inside, a, b, c], true],
    ['pointInTriangle', 'point on the edge', [[1, 1], a, b, c], true],
    ['pointInTriangle', 'exterior point', [[3, 3], a, b, c], false],
  ] as const;
  for (const [name, scenario, points, expected] of cases) {
    it(name + ' handles a matrix ' + scenario, () => {
      const args = points.map((pt, i) =>
        i === 0
          ? DenseMatrix.fromArray([Array.from(pt)])
          : i === 1
            ? m.sparse(Array.from(pt, (n) => [n]))
            : m.matrix(Array.from(pt))
      );
      for (const result of invoke(name, args)) expect(result).toBe(expected);
    });
  }

  it('distinguishes convex and concave polygons in all four table representations', () => {
    for (const [vertices, expected] of [
      [concave, false],
      [[a, b, [2, 2], c], true],
    ] as const) {
      const dense = DenseMatrix.fromArray(vertices.map((row) => Array.from(row)));
      for (const table of [
        dense,
        SparseMatrix.fromDense(dense),
        m.matrix(vertices),
        m.sparse(vertices),
      ]) {
        for (const result of invoke('polygonIsConvex', [table])) expect(result).toBe(expected);
      }
    }
  });

  it('retains the first matrix operand orientation and storage for three barycentric weights', () => {
    const row = DenseMatrix.fromArray([inside]),
      column = SparseMatrix.fromDense(DenseMatrix.fromArray(a.map((x) => [x])));
    for (const result of invoke('barycentricCoordinates', [row, column, b, c])) {
      expect(result).toBeInstanceOf(DenseMatrix);
      expect(result.toArray()).toEqual([[0.5, 0.25, 0.25]]);
    }
    for (const result of invoke('barycentricCoordinates', [inside, column, b, c])) {
      expect(result).toBeInstanceOf(SparseMatrix);
      expect(result.toArray()).toEqual([[0.5], [0.25], [0.25]]);
    }
    expect(m.barycentricCoordinates(inside, a, b, c)).toEqual([0.5, 0.25, 0.25]);
  });

  it('rejects a matrix point with two non-singleton axes and a degenerate triangle', () => {
    const table = DenseMatrix.fromArray([a, b]);
    expect(() => m.orient2D(table, b, c)).toThrow(/expected a vector/);
    expect(() => m.evaluate('orient2D(t,b,c)', { t: table, b, c })).toThrow(/expected a vector/);
    expect(() => m.barycentricCoordinates(m.matrix(inside), a, a, c)).toThrow(
      /degenerate triangle/
    );
    expect(() =>
      m.evaluate('barycentricCoordinates(p,a,a,c)', { p: m.matrix(inside), a, c })
    ).toThrow(/degenerate triangle/);
  });
});
