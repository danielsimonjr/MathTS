import { expect, it } from 'vitest';
import {
  barycentricSubdivision,
  chainHomology,
  projectivePlaneComplex,
  simplicialChains,
  simplicialComplex,
  simplicialHomology,
  sphereComplex,
  squareSurface,
} from '../src/index.js';
import { cancelSimplices } from '../src/reduction.js';

it('agrees with unreduced absolute and relative chains on seeded complexes', () => {
  let seed = 3051;
  const draw = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  const labels = Array.from({ length: 7 }, (_, i) => i);
  for (let trial = 0; trial < 16; trial++) {
    const facets = Array.from({ length: 8 }, () => labels.filter(() => draw() < 0.38).slice(0, 4));
    const c = simplicialComplex(facets);
    for (const sub of [undefined, simplicialComplex(facets.slice(0, 3))]) {
      const original = simplicialChains(c, sub);
      for (const field of ['Z', 'Q', 2, 3] as const) {
        expect(simplicialHomology(c, field, sub)).toEqual(chainHomology(original, field));
      }
    }
  }
}, 30000);

it('preserves torsion, top degree and the original basis for explicit chain requests', () => {
  for (const c of [squareSurface('klein'), squareSurface('torus'), projectivePlaneComplex()]) {
    const original = simplicialChains(c);
    expect(simplicialHomology(c)).toEqual(chainHomology(original));
    expect(simplicialChains(c)).toEqual(original);
  }
  const sd = barycentricSubdivision(barycentricSubdivision(projectivePlaneComplex()));
  expect(() => simplicialChains(sd)).toThrow(/rank/);
  expect(cancelSimplices(sd).map((x) => x.columns)).toEqual([1, 1, 1]);
  expect(simplicialHomology(sd)[1].torsion).toEqual([2n]);
  expect(simplicialHomology(sd, 2).map((x) => x.freeRank)).toEqual([1, 1, 1]);
  expect(simplicialHomology(sd, 3).map((x) => x.freeRank)).toEqual([1, 0, 0]);
  const sphere = sphereComplex(8);
  expect(simplicialHomology(sphere).map((x) => x.freeRank)).toEqual([1, 0, 0, 0, 0, 0, 0, 0, 1]);
  expect(simplicialHomology(sphere, 'Z', sphere).every((x) => x.freeRank === 0)).toBe(true);
});

it('reduces a long path relative to its endpoints and rejects oversized survivors', () => {
  const path = simplicialComplex(Array.from({ length: 512 }, (_, i) => [i, i + 1]));
  const ends = simplicialComplex([[0], [512]]);
  expect(simplicialHomology(path).map((x) => x.freeRank)).toEqual([1, 0]);
  expect(simplicialHomology(path, 'Z', ends).map((x) => x.freeRank)).toEqual([0, 1]);
  expect(() =>
    simplicialHomology(simplicialComplex(Array.from({ length: 129 }, (_, i) => [i])))
  ).toThrow(/after cancellation/);
});

it('requires closed complexes so cancelling pairs cannot mask malformed chains', () => {
  expect(() => simplicialHomology({ levels: [[[0]], [[0, 1]]] })).toThrow(/closure/);
  expect(() => simplicialHomology({ levels: [[[1], [1]]] })).toThrow(/duplicates/);
  expect(() => simplicialHomology({ levels: [[[0], [1]], [[1, 0]]] })).toThrow(/ordered/);
  expect(() => simplicialHomology(sphereComplex(1), 'Z', { levels: [[], [[0, 1]]] })).toThrow(
    /closure/
  );
});
