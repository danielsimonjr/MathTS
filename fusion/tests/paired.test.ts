import { it, expect } from 'vitest';
import { pairedTuraevViro, fibonacciCategory } from '../src/index.js';

it('shares repeated edge colors in a one-tetrahedron three-sphere', () => {
  const m = fibonacciCategory();
  const sphere = {
    edges: [[0, 1, 1, 1, 1, 2]],
    orientations: [1],
    branched: true,
    vertexLinks: [{}, {}],
  };
  expect(pairedTuraevViro(m, sphere).mul(m.D).mul(m.D).equals(1n)).toBe(true);
  expect(() => pairedTuraevViro(m, sphere, 1)).toThrow(/exhausted/);
  expect(() => pairedTuraevViro(m, { ...sphere, orientations: null })).toThrow(/orientable/);
  expect(() => pairedTuraevViro(m, { ...sphere, edges: [[1, 2, 3, 4, 5, 6]] })).toThrow(/indices/);
});
