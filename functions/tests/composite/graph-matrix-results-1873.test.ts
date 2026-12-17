import { expect, it } from 'vitest';
import * as m from '../../dist/index.js';
const a = [
    [0, 1, 0],
    [1, 0, 1],
    [0, 1, 0],
  ],
  graph = m.sparse(a);
it('stores all-pairs path costs in a sparse matrix', () => {
  const result = m.sparse([
    [0, 1, 2],
    [1, 0, 1],
    [2, 1, 0],
  ]);
  expect(m.floydWarshall(graph)).toEqual(result);
  expect(m.evaluate('floydWarshall(g)', { g: graph })).toEqual(result);
});
for (const name of [
  'closenessCentrality',
  'harmonicCentrality',
  'graphColoring',
  'katzCentrality',
] as const) {
  it(name + ' returns one score or color for each vertex', () => {
    const extra = name === 'katzCentrality' ? [0.1] : [];
    const ref = Reflect.apply(m[name], undefined, [a, ...extra]) as number[];
    expect(m.evaluate(name + '(g' + (extra.length ? ',0.1' : '') + ')', { g: graph })).toEqual(
      m.sparse(ref.map((v) => [v]))
    );
  });
}
it('exposes vertex groups and clique membership lists', () => {
  for (const name of ['louvainCommunities', 'maxClique'] as const)
    expect(m.evaluate(name + '(g)', { g: graph })).toEqual(m[name](a));
});

it('returns one cluster label per point or affinity row', () => {
  const points = [[0], [0.2], [5], [5.2]];
  expect(m.evaluate('dbscan(p,0.4,2)', { p: m.sparse(points) })).toEqual(
    m.sparse([[0], [0], [1], [1]])
  );
  expect(m.evaluate('kmeans(p,2)', { p: m.matrix(points) })).toEqual(m.kmeans(points, 2));
  const affinity = [
    [0, 1, 0, 0],
    [1, 0, 0, 0],
    [0, 0, 0, 1],
    [0, 0, 1, 0],
  ];
  const labels = m.spectralClustering(affinity, 2);
  expect(m.spectralClustering(m.sparse(affinity), 2)).toEqual(m.sparse(labels.map((v) => [v])));
  const sites = [
    [0, 0],
    [2, 0],
    [0, 1],
    [1, 2],
  ];
  expect(m.evaluate('voronoi(p)', { p: m.matrix(sites) })).toEqual(m.voronoi(sites));
});
