import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as m from '../../dist/index.js';

const graph = [
  [0, 3, 1],
  [0, 0, 2],
  [0, 0, 0],
];
const cases = [
  ['maxFlow', [graph, 0, 2]],
  ['minCut', [graph, 0, 2]],
  ['hungarian', [graph]],
  ['bellmanFord', [graph, 0]],
  ['isIsomorphic', [graph, graph]],
] as const;

for (const [name, args] of cases) {
  it(name + ' preserves its result for native matrix operands in calls and expressions', () => {
    const expected = Reflect.apply(m[name], undefined, args);
    for (const matrix of [
      graph,
      m.matrix(graph),
      m.sparse(graph),
      DenseMatrix.fromArray(graph),
      SparseMatrix.fromDense(DenseMatrix.fromArray(graph)),
    ]) {
      const values = args.map((x) => (Array.isArray(x) ? matrix : x));
      const keys = values.map((_, i) => 'arg' + i);
      const scope = Object.fromEntries(keys.map((key, i) => [key, values[i]]));
      expect(Reflect.apply(m[name], undefined, values)).toEqual(expected);
      expect(m.evaluate(name + '(' + keys.join(',') + ')', scope)).toEqual(expected);
    }
  });
}
