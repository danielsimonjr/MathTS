import { expect, it } from 'vitest';
import { connectedComponents, isConnected, matrix, sparse } from '../../dist/index.js';

const adjacency = [
  [0, 1, 0],
  [1, 0, 0],
  [0, 0, 0],
];

for (const [name, graph] of [
  ['dense', matrix(adjacency)],
  ['sparse', sparse(adjacency)],
] as const) {
  it(`reads the ${name} adjacency matrix and preserves ragged component groups`, () => {
    expect(connectedComponents(graph)).toEqual([[0, 1], [2]]);
    expect(isConnected(graph)).toBe(false);
  });
}
