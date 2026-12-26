import { describe, it, expect } from 'vitest';
import {
  cubicalChains,
  cubicalComplex,
  chainHomology,
  inducedHomologyMap,
  inducedCohomologyMap,
  projectivePlaneComplex,
  squareSurface,
  sphereComplex,
  simplicialComplex,
} from '../src/index.js';

describe('cubical chains', () => {
  it('builds the boundary of the missing center pixel', () => {
    const ring = [
      [0, 0],
      [1, 0],
      [2, 0],
      [2, 1],
      [2, 2],
      [1, 2],
      [0, 2],
      [0, 1],
    ];
    const c = cubicalComplex(ring);
    expect(c.levels.map((x) => x.length)).toEqual([16, 24, 8]);
    expect(chainHomology(cubicalChains(c)).map((x) => x.freeRank)).toEqual([1, 1, 0]);
    expect(chainHomology(cubicalChains(cubicalComplex([...ring, [1, 1]])))[1].freeRank).toBe(0);
  });
  it('identifies shared faces of voxels and permits negative origins', () => {
    const v = cubicalComplex([
      [-1, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ]);
    expect(v.levels.map((x) => x.length)).toEqual([12, 20, 11, 2]);
    expect(chainHomology(cubicalChains(v), 3).map((x) => x.freeRank)).toEqual([1, 0, 0, 0]);
    expect(cubicalChains(cubicalComplex([]))).toEqual([]);
  });
  it('rejects invalid grid coordinates and enforces closure and rank limits', () => {
    expect(() => cubicalComplex([[1]])).toThrow();
    expect(() =>
      cubicalComplex([
        [0, 0],
        [0, 0, 0],
      ])
    ).toThrow();
    expect(() => cubicalComplex([[1, Number.MAX_SAFE_INTEGER]])).toThrow();
    expect(() => cubicalComplex(Array.from({ length: 650 }, (_, i) => [2 * i, 0, 0]))).toThrow(
      /16384/
    );
    expect(() =>
      cubicalChains(cubicalComplex(Array.from({ length: 35 }, (_, i) => [2 * i, 0])))
    ).toThrow(/128/);
    expect(() =>
      cubicalChains({ dimension: 2, levels: [[], [{ origin: [0, 0], axes: [0] }]] })
    ).toThrow(/Missing/);
  });
});
describe('integral induced maps', () => {
  const circle = sphereComplex(1);
  const point = simplicialComplex([[0]]);
  const id = (x: number) => x;
  it('accounts for orientations and collapsed simplices', () => {
    for (const induced of [inducedHomologyMap, inducedCohomologyMap]) {
      expect(induced(circle, circle, (x) => 2 - x, 1).matrix).toEqual([[-1n]]);
      expect(induced(circle, circle, () => 0, 1).matrix).toEqual([[0n]]);
      expect(induced(circle, circle, () => 0, 0).matrix).toEqual([[1n]]);
      expect(induced(circle, circle, id, 2).matrix).toEqual([]);
    }
    expect(inducedHomologyMap(point, circle, id, 1).matrix).toEqual([[]]);
    expect(inducedCohomologyMap(point, circle, id, 1).matrix).toEqual([]);
    expect(inducedHomologyMap(circle, point, () => 0, 1).matrix).toEqual([]);
    expect(inducedCohomologyMap(circle, point, () => 0, 1).matrix).toEqual([[]]);
  });
  it('preserves torsion and the free summand in Smith coordinates', () => {
    const klein = squareSurface('klein');
    const plane = projectivePlaneComplex();
    expect(inducedHomologyMap(klein, klein, id, 1)).toEqual({
      sourceOrders: [2n, 0n],
      targetOrders: [2n, 0n],
      matrix: [
        [1n, 0n],
        [0n, 1n],
      ],
    });
    expect(inducedCohomologyMap(plane, plane, id, 2)).toEqual({
      sourceOrders: [2n],
      targetOrders: [2n],
      matrix: [[1n]],
    });
    expect(inducedHomologyMap(plane, plane, () => 1, 1).matrix).toEqual([[0n]]);
  });
  it('detects degree two on a double cover independently of generator sign', () => {
    const cover = simplicialComplex(Array.from({ length: 6 }, (_, i) => [i, (i + 1) % 6]));
    for (const induced of [inducedHomologyMap, inducedCohomologyMap]) {
      const n = induced(cover, circle, (v) => v % 3, 1).matrix[0][0];
      expect(n * n).toBe(4n);
    }
  });
  it('checks the map on every simplex and rejects negative degrees', () => {
    expect(() => inducedHomologyMap(circle, circle, id, -1)).toThrow();
    expect(() => inducedHomologyMap(simplicialComplex([[0, 1, 2]]), circle, id, 0)).toThrow(
      /faces/
    );
  });
});
