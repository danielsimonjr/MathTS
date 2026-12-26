import { it, expect } from 'vitest';
import {
  persistenceBarcode as bars,
  ripsFiltration as rips,
  projectivePlaneComplex,
} from '../src/index.js';

it('matches GUDHI 3.11.0 RipsComplex for a unit square with max_dimension=2 and persistence_dim_max=True', () => {
  const square = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  for (const prime of [2, 3]) {
    expect(bars(rips(square, 2), prime)).toEqual([
      { dimension: 0, birth: 0, death: Infinity },
      ...Array(3).fill({ dimension: 0, birth: 0, death: 1 }),
      { dimension: 1, birth: 1, death: Math.SQRT2 },
      { dimension: 2, birth: Math.SQRT2, death: Infinity },
    ]);
    expect(bars(rips(square, 2, 1), prime).at(-1)?.death).toBe(Infinity);
  }
});
it('changes the barcode with the coefficient field on RP2', () => {
  const t = projectivePlaneComplex()
    .levels.flat()
    .map((face) => ({ face, value: 0 }));
  expect(bars(t, 2).map((b) => b.dimension)).toEqual([0, 1, 2]);
  expect(bars(t, 3).map((b) => b.dimension)).toEqual([0]);
});
it('bounds invalid inputs and requires a filtration', () => {
  expect(() => rips([], 13)).toThrow();
  expect(() => rips([[0], [0, 1]], 1)).toThrow();
  expect(() => rips([[Number.MAX_VALUE], [-Number.MAX_VALUE]], 1)).toThrow();
  expect(() => rips(Array(100).fill([0]), 2)).toThrow();
  expect(() => bars([], 65537)).toThrow();
  expect(() => bars([], 21)).toThrow();
  expect(() => bars([{ face: [0, 1], value: 0 }], 2)).toThrow();
  expect(() =>
    bars(
      [
        { face: [0], value: 0 },
        { face: [0], value: 1 },
      ],
      2
    )
  ).toThrow();
});
