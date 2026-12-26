import { describe, it, expect } from 'vitest';
import {
  simplicialComplex as make,
  sphereComplex as sphere,
  simplexCone,
  simplicialSuspension,
  simplicialJoin,
  closedStar,
  simplexLink,
  facetsOf,
  simplicialEulerCharacteristic as chi,
  barycentricSubdivision,
  skeleton,
  simplicialChains,
  chainCohomology,
  simplicialHomology as hom,
  chainHomology,
  validateChains,
} from '../src/index.js';

const projective = make(
  ['123', '124', '135', '146', '156', '236', '245', '256', '345', '346'].map((s) =>
    [...s].map(Number)
  )
);
const disk = make([[0, 1, 2]]);

describe('finite simplicial complexes', () => {
  it('uses ordered faces, ignores duplicates and counts the empty complex correctly', () => {
    expect(make([[1, 0], [0, 1], [], [2]])).toEqual({
      levels: [[[0], [1], [2]], [[0, 1]]],
    });
    expect(chi(make([]))).toBe(0);
    expect(() => make([[1, 1]])).toThrow();
    expect(() => make([Array.from({ length: 15 }, (_, i) => i)])).toThrow();
    expect(() => sphere(13)).toThrow();
    expect(() => skeleton(disk, -2)).toThrow();
    expect(chi(skeleton(disk, -1))).toBe(0);
  });
  it('builds stars and links of tetrahedron vertices', () => {
    expect(simplexLink(sphere(2), [3])).toEqual(sphere(1));
    expect(closedStar(sphere(2), [3])).toEqual(simplexCone(sphere(1), 3));
    expect(() => simplexLink(disk, [7])).toThrow();
    expect(skeleton(disk, 1)).toEqual(sphere(1));
    expect(facetsOf(make([[0], [1, 2]]))).toEqual([[0], [1, 2]]);
  });
  it('preserves Euler characteristic under barycentric subdivision', () => {
    expect(chi(barycentricSubdivision(projective))).toBe(1);
    expect(barycentricSubdivision(sphere(2)).levels.map((x) => x.length)).toEqual([14, 36, 24]);
    expect(chi(simplicialSuspension(sphere(1), 3, 4))).toBe(2);
    expect(simplicialJoin(make([]), disk)).toEqual(disk);
    expect(simplicialJoin(disk, make([]))).toEqual(disk);
    expect(() => simplicialJoin(disk, disk)).toThrow();
    expect(() => simplicialSuspension(disk, 4, 4)).toThrow();
    expect(() =>
      simplicialJoin(
        make(Array.from({ length: 129 }, (_, i) => [i])),
        make(Array.from({ length: 129 }, (_, i) => [i + 129]))
      )
    ).toThrow();
  });
});
describe('finite homology', () => {
  it('detects torsion in RP2 and its degree shift in cohomology', () => {
    expect(hom(projective)).toEqual([
      { freeRank: 1, torsion: [] },
      { freeRank: 0, torsion: [2n] },
      { freeRank: 0, torsion: [] },
    ]);
    expect(chainCohomology(simplicialChains(projective))[2].torsion).toEqual([2n]);
    expect(hom(projective, 2).map((x) => x.freeRank)).toEqual([1, 1, 1]);
    for (const field of ['Q', 3] as const)
      expect(hom(projective, field).map((x) => x.freeRank)).toEqual([1, 0, 0]);
  });
  it('computes absolute and relative homology', () => {
    expect(hom(sphere(0))[0].freeRank).toBe(2);
    expect(hom(sphere(3)).map((x) => x.freeRank)).toEqual([1, 0, 0, 1]);
    expect(hom(disk, 'Z', sphere(1)).map((x) => x.freeRank)).toEqual([0, 0, 1]);
    expect(() => hom(sphere(1), 'Z', disk)).toThrow();
    expect(() => simplicialChains(make(Array.from({ length: 129 }, (_, i) => [i])))).toThrow();
  });
  it('validates chain composition in the requested characteristic', () => {
    const maps = [
      { columns: 1, matrix: [] },
      { columns: 1, matrix: [[2n]] },
      { columns: 1, matrix: [[1n]] },
    ];
    expect(() => validateChains(maps)).toThrow();
    expect(chainHomology(maps, 2).map((x) => x.freeRank)).toEqual([1, 0, 0]);
    expect(() => validateChains(maps.slice(1))).toThrow();
    expect(() =>
      validateChains([
        { columns: 1, matrix: [] },
        { columns: 1, matrix: [[]] },
      ])
    ).toThrow();
    expect(() => validateChains([], 1)).toThrow();
    expect(() => validateChains([], 4)).toThrow();
    expect(() => validateChains([], JSON.parse('"R"'))).toThrow();
  });
});
