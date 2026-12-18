import { expect, it } from 'vitest';
import * as m from '../../../dist/index.js';

it('intersects a square from sparse halfspaces and a column interior point', () => {
  const h = [
    [1, 0, -1],
    [-1, 0, -1],
    [0, 1, -1],
    [0, -1, -1],
  ];
  const point = [0, 0];
  const reference = m.halfspaceIntersection(h, point);
  expect(reference.vertices).toHaveLength(4);
  const scope = { h: m.sparse(h), p: m.matrix([[0], [0]]) };
  expect(m.halfspaceIntersection(scope.h, scope.p)).toEqual(reference);
  expect(m.evaluate('halfspaceIntersection(h,p)', scope)).toEqual(reference);
});
const points = [
  [0, 0],
  [1, 0],
  [0, 1],
];
for (const name of [
  'boundingBox',
  'convexHull',
  'delaunay',
  'alphaShape',
  'procrustes',
  'sphericalVoronoi',
] as const) {
  it(name + ' reads point tables in expressions', () => {
    const data =
      name === 'sphericalVoronoi'
        ? [
            [1, 0, 0],
            [0, 1, 0],
            [0, 0, 1],
            [-1, 0, 0],
          ]
        : points;
    const args = name === 'alphaShape' ? [2] : name === 'procrustes' ? [points] : [];
    const expected = Reflect.apply(m[name], undefined, [data, ...args]);
    const result = m.evaluate(name + '(p' + (args.length ? ',q' : '') + ')', {
      p: m.sparse(data),
      q: name === 'procrustes' ? m.matrix(points) : 2,
    });
    expect(result).toEqual(expected);
  });
}
