import { expect, it } from 'vitest';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import * as m from '../../dist/index.js';
const o = [0, 0, 0],
  x = [1, 0, 0],
  y = [0, 1, 0],
  z = [0, 0, 1];
for (const [name, points] of [
  ['segmentSegmentClosest', [o, x, y, [1, 1, 0]]],
  ['rayTriangleIntersect', [[0.25, 0.25, 1], [0, 0, -1], o, x, y]],
  ['rayPlaneIntersect', [z, [0, 0, -1], o, z]],
] as const) {
  it(name + ' returns its geometric record for mixed matrix orientations', () => {
    const values = points.map((p, i) =>
      i % 2 ? m.sparse(p.map((v) => [v])) : DenseMatrix.fromArray([[...p]])
    );
    const expected = Reflect.apply(m[name], undefined, points);
    expect(expected).not.toBeNull();
    expect(Reflect.apply(m[name], undefined, values)).toEqual(expected);
    const keys = points.map((_, i) => 'arg' + i);
    const scope = Object.fromEntries(keys.map((key, i) => [key, values[i]]));
    expect(m.evaluate(name + '(' + keys.join(',') + ')', scope)).toEqual(expected);
  });
}
it('returns ordered neighbor indices in query orientation', () => {
  const points = m.matrix([o, x, [4, 4, 0]]),
    q = m.sparse([[0], [0], [0]]);
  for (const name of ['kdTreeKNN', 'kdTreeRadius'] as const) {
    expect(m[name](points, q, 2).toArray()).toEqual([[0], [1]]);
    expect(m.evaluate(name + '(p,q,2)', { p: points, q })).toEqual(m[name](points, q, 2));
  }
  expect(m.slerp(m.matrix([x]), m.matrix([y]), 0.5).toArray()).toEqual([m.slerp(x, y, 0.5)]);
});
it('predicts one categorical label per query row and preserves sparse numeric target storage', () => {
  const train = m.matrix([[0], [1], [10], [11]]);
  const query = DenseMatrix.fromArray([[0.25], [10.6]]);
  const labels = m.matrix([['left', 'left', 'right', 'right']]);
  const classified = m.knnClassify(train, labels, query, 2);
  expect(classified.toArray()).toEqual([['left', 'right']]);
  expect(m.evaluate('knnClassify(t,l,q,2)', { t: train, l: labels, q: query })).toEqual(classified);
  const targets = m.sparse([[0], [10], [20], [40]]);
  expect(m.knnRegress(train, targets, query, 2).toArray()).toEqual([[5], [30]]);
  expect(m.evaluate('knnRegress(t,v,q,2)', { t: train, v: targets, q: query })).toEqual(
    m.knnRegress(train, targets, query, 2)
  );
});
