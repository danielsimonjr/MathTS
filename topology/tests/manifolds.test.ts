import { describe, it, expect } from 'vitest';
import {
  pairedTriangulation,
  poincareSphere,
  lensSpaceHomology,
  lensSpacesHomeomorphic,
  lensSpaceTriangulation,
  chainHomology,
} from '../src/index.js';

describe('closed tetrahedral triangulations', () => {
  it('agrees with Regina 7.4 Example3.poincare()', () => {
    const m = poincareSphere();
    expect(m.chains.map((d) => d.columns)).toEqual([1, 6, 10, 5]);
    expect(m.vertexLinks).toEqual([{ vertices: 12, edges: 30, triangles: 20 }]);
    expect(m.orientations).toEqual([1, 1, 1, 1, 1]);
    expect(m.branched).toBe(false);
    expect(chainHomology(m.chains)).toEqual(lensSpaceHomology(1));
  });
  it('permits nonorientable manifolds with spherical links', () => {
    // Regina Example3.twistedSphereBundle(), cPcbbbajs
    const m = pairedTriangulation([
      [0, 0, 1, [3, 0, 1, 2]],
      [0, 1, 1, [0, 1, 2, 3]],
      [0, 2, 1, [0, 1, 2, 3]],
      [0, 3, 1, [1, 2, 3, 0]],
    ]);
    expect(m.orientations).toBeNull();
    expect(chainHomology(m.chains)[2].torsion).toEqual([2n]);
  });
  it('rejects malformed pairings, reversed edges and disconnected inputs', () => {
    expect(() => pairedTriangulation([])).toThrow();
    expect(() =>
      pairedTriangulation([
        [0, 0, 1, [1, 0, 2, 3]],
        [0, 2, 0, [0, 1, 3, 2]],
      ])
    ).toThrow(/permutation/);
    expect(() =>
      pairedTriangulation([
        [0, 0, 0, [1, 0, 2, 2]],
        [0, 2, 0, [0, 1, 3, 2]],
      ])
    ).toThrow(/permutation/);
    expect(() =>
      pairedTriangulation([
        [0, 0, 0, [0, 1, 2, 3]],
        [0, 2, 0, [0, 1, 3, 2]],
      ])
    ).toThrow(/more than once/);
    expect(() =>
      pairedTriangulation([
        [0, 0, 0, [1, 0, 2, 3]],
        [0, 2, 0, [1, 0, 3, 2]],
      ])
    ).toThrow(/reverse/);
    expect(() =>
      pairedTriangulation([
        [0, 0, 0, [1, 0, 2, 3]],
        [0, 2, 0, [0, 1, 3, 2]],
        [1, 0, 1, [1, 0, 2, 3]],
        [1, 2, 1, [0, 1, 3, 2]],
      ])
    ).toThrow(/Disconnected/);
  });
  it('rejects the torus link in Regina figureEight(), cPcbbbiht', () => {
    expect(() =>
      pairedTriangulation([
        [0, 0, 1, [1, 3, 0, 2]],
        [0, 1, 1, [2, 0, 3, 1]],
        [0, 2, 1, [0, 3, 2, 1]],
        [0, 3, 1, [2, 1, 0, 3]],
      ])
    ).toThrow(/sphere/);
  });
});

describe('lens spaces', () => {
  it('recovers the independent homology formula from paired chains', () => {
    for (const [p, q] of [
      [0, -1],
      [1, 1],
      [2, 1],
      [3, -1],
      [5, 2],
      [7, -3],
      [12, 5],
    ]) {
      const m = lensSpaceTriangulation(p, q);
      expect(chainHomology(m.chains)).toEqual(lensSpaceHomology(p, q));
      if (p) {
        expect(m.chains.map((x) => x.columns)).toEqual([2, p + 2, 2 * p, p]);
        expect(m.branched).toBe(true);
      }
    }
    expect(chainHomology(lensSpaceTriangulation(4).chains, 2).map((g) => g.freeRank)).toEqual([
      1, 1, 1, 1,
    ]);
  });
  it('distinguishes equal homology, orientation and inverse congruences', () => {
    expect(lensSpacesHomeomorphic(0, 1, -1)).toBe(true);
    expect(lensSpacesHomeomorphic(1, 0, 1, true)).toBe(true);
    expect(lensSpacesHomeomorphic(7, 1, 2)).toBe(false);
    expect(lensSpacesHomeomorphic(7, 2, 4, true)).toBe(true);
    expect(lensSpacesHomeomorphic(7, 2, 3, true)).toBe(false);
    expect(lensSpacesHomeomorphic(7, 2, 3)).toBe(true);
    expect(lensSpacesHomeomorphic(7, 2, -2)).toBe(true);
    expect(lensSpacesHomeomorphic(Number.MAX_SAFE_INTEGER, 2, 2 ** 52, true)).toBe(true);
  });
  it('checks bounds and coprimality', () => {
    expect(() => lensSpaceTriangulation(65)).toThrow();
    expect(() => lensSpaceHomology(-1, 1)).toThrow();
    expect(() => lensSpacesHomeomorphic(6, 1, 2)).toThrow();
  });
});
