/**
 * Differential oracle tests for N-D ConvexHull/convhulln, Delaunay/delaunayn,
 * Voronoi/voronoin, KDTree/cKDTree, and BrayCurtis/Canberra/Correlation/Cosine
 * distances against pinned SciPy 1.18.1 / NumPy 2.5.5 fixtures.
 */

import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  ConvexHull,
  convhulln,
  convexHull,
  Delaunay,
  delaunayn,
  Voronoi,
  voronoin,
  KDTree,
  cKDTree,
  BrayCurtisDistance,
  CanberraDistance,
  CorrelationDistance,
  CosineDistance,
} from '../src/index.js';
import { simplexContent } from '../src/spatial/quickhull-nd.js';

interface FixtureData {
  versions: { numpy: string; scipy: string; sympy: string; mpmath: string };
  convexHull: Record<
    string,
    {
      points: number[][];
      vertices: number[];
      area: number;
      volume: number;
      nSimplices: number;
      equations: number[][];
    }
  >;
  delaunay: Record<
    string,
    {
      points: number[][];
      queries: number[][];
      inHull: boolean[];
      hullVolume: number;
      nSimplices?: number;
    }
  >;
  voronoi: {
    d2: { points: number[][]; nVertices: number; nRidges: number };
    d3: { points: number[][]; nVertices: number };
  };
  kdtree: {
    pointsA: number[][];
    pointsB: number[][];
    queries: number[][];
    cases: Record<
      string,
      {
        p: number | 'Infinity';
        singleK1: { distance: number; index: number };
        batchK3: { distances: number[][]; indices: number[][] };
        boundedK4: { distances: (number | 'Infinity')[]; indices: number[] };
        ballPoint: number[];
        pairs: [number, number][];
        countCumulative: number[];
        countDiff: number[];
        sparseMatrix: [number, number, number][];
      }
    >;
  };
  distances: {
    u: number[];
    v: number[];
    braycurtis: number | 'Infinity' | null;
    canberra: number;
    correlation: number;
    cosine: number;
  }[];
}

const fixture: FixtureData = JSON.parse(
  readFileSync(
    new URL(
      '../../functions/tests/fixtures/geometry-parity-1655/geometry-parity-1655-ref.json',
      import.meta.url
    ),
    'utf8'
  )
);

describe('ConvexHull / convhulln / convexHull N-D (SciPy 1.18.1 oracle)', () => {
  for (const [label, row] of Object.entries(fixture.convexHull)) {
    it(`matches SciPy vertices, area, volume, and halfspace equations for ${label}`, () => {
      const hull = new ConvexHull(row.points);
      expect(hull.vertices).toEqual(row.vertices);
      expect(hull.area).toBeCloseTo(row.area, 9);
      expect(hull.volume).toBeCloseTo(row.volume, 9);
      expect(hull.equations.length).toBe(hull.simplices.length);
      expect(hull.npoints).toBe(row.points.length);

      // Every hyperplane equation has unit normal and satisfies n · x + offset <= 0 for all points.
      const d = hull.ndim;
      for (let fi = 0; fi < hull.equations.length; fi++) {
        const eq = hull.equations[fi]!;
        expect(eq.length).toBe(d + 1);
        const norm = Math.hypot(...eq.slice(0, d));
        expect(norm).toBeCloseTo(1, 11);
        for (const pt of row.points) {
          let val = eq[d]!;
          for (let j = 0; j < d; j++) val += eq[j]! * pt[j]!;
          expect(val).toBeLessThanOrEqual(1e-9);
        }
        // Every vertex of the facet lies on the hyperplane.
        for (const vi of hull.simplices[fi]!) {
          const pt = row.points[vi]!;
          let val = eq[d]!;
          for (let j = 0; j < d; j++) val += eq[j]! * pt[j]!;
          expect(Math.abs(val)).toBeLessThan(1e-9);
        }
      }

      // convhulln and convexHull agree with ConvexHull.
      const cn = convhulln(row.points);
      expect(cn.volume).toBeCloseTo(row.volume, 9);
      expect(cn.area).toBeCloseTo(row.area, 9);
      expect(cn.vertices).toEqual(row.vertices);

      const ch = convexHull(row.points);
      expect(ch.volume).toBeCloseTo(row.volume, 9);
      expect(ch.area).toBeCloseTo(row.area, 9);
      expect(ch.equations.length).toBe(ch.simplices.length);
    });
  }

  it('supports incremental point addition via add_points', () => {
    const hull = new ConvexHull(
      [
        [0, 0],
        [1, 0],
        [0, 1],
      ],
      { incremental: true }
    );
    expect(hull.volume).toBeCloseTo(0.5, 12);
    hull.add_points([[1, 1]]);
    expect(hull.volume).toBeCloseTo(1, 12);
    expect(hull.area).toBeCloseTo(4, 12);
    expect(hull.npoints).toBe(4);
    expect(() => hull.add_points([[1, 2, 3]])).toThrow(RangeError);
  });

  it('rejects add_points when incremental is false and validates degenerate/invalid inputs', () => {
    const hull = new ConvexHull([
      [0, 0],
      [1, 0],
      [0, 1],
    ]);
    expect(() => hull.add_points([[1, 1]])).toThrow(/incremental/);
    expect(() => new ConvexHull([])).toThrow();
    expect(
      () =>
        new ConvexHull([
          [0, 0],
          [1, 1],
          [2, 2],
        ])
    ).toThrow(/degenerate/);
    expect(
      () =>
        new ConvexHull([
          [0, NaN],
          [1, 0],
          [0, 1],
        ])
    ).toThrow(RangeError);
  });
});

describe('Delaunay / delaunayn N-D (SciPy 1.18.1 oracle)', () => {
  for (const [label, row] of Object.entries(fixture.delaunay)) {
    it(`partitions hull volume and matches find_simplex membership in ${label}`, () => {
      const del = new Delaunay(row.points);
      const totalVol = del.simplices.reduce(
        (sum, s) => sum + simplexContent(s.map((vi) => row.points[vi]!)),
        0
      );
      expect(totalVol).toBeCloseTo(row.hullVolume, 8);
      expect(del.nsimplex).toBe(del.simplices.length);

      // Every input point appears in at least one simplex.
      const used = new Set<number>();
      for (const s of del.simplices) for (const v of s) used.add(v);
      expect(used.size).toBe(row.points.length);

      // find_simplex agrees with SciPy in-hull classification and transform reconstructs point.
      const located = del.find_simplex(row.queries);
      for (let i = 0; i < row.queries.length; i++) {
        expect(located[i]! >= 0).toBe(row.inHull[i]!);
        expect(del.find_simplex(row.queries[i]!)).toBe(located[i]!);
        if (located[i]! >= 0) {
          const si = located[i]!;
          const tr = del.transform[si]!;
          const q = row.queries[i]!;
          const d = del.ndim;
          const bary = new Array<number>(d + 1);
          let bSum = 0;
          for (let r = 0; r < d; r++) {
            let v = 0;
            for (let c = 0; c < d; c++) v += tr[r]![c]! * (q[c]! - tr[d]![c]!);
            bary[r] = v;
            bSum += v;
          }
          bary[d] = 1 - bSum;
          for (const w of bary) expect(w).toBeGreaterThanOrEqual(-1e-9);
        }
      }

      // Neighbor symmetry check.
      for (let si = 0; si < del.simplices.length; si++) {
        for (const nb of del.neighbors[si]!) {
          if (nb >= 0) {
            expect(del.neighbors[nb]!).toContain(si);
          }
        }
      }

      // vertex_neighbor_vertices CSR validity.
      const { indptr, indices } = del.vertex_neighbor_vertices;
      expect(indptr.length).toBe(row.points.length + 1);
      expect(indptr[indptr.length - 1]).toBe(indices.length);

      // lift_points adds ||x||^2 coordinate.
      const lifted = del.lift_points(row.points[0]!);
      const expectedZ = row.points[0]!.reduce((s, v) => s + v * v, 0);
      expect(lifted[lifted.length - 1]).toBeCloseTo(expectedZ, 12);

      // delaunayn returns identical simplex count.
      expect(delaunayn(row.points).length).toBe(del.simplices.length);
    });
  }

  it('handles cocircular square and cospherical unit cube cleanly', () => {
    const sq = new Delaunay([
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]);
    expect(sq.simplices.length).toBe(2);
    expect(sq.find_simplex([0.5, 0.5])).toBeGreaterThanOrEqual(0);
    expect(sq.find_simplex([2, 2])).toBe(-1);
    expect(sq.find_simplex([NaN, 0.5])).toBe(-1);

    const cubePts = [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
      [0, 0, 1],
      [1, 0, 1],
      [0, 1, 1],
      [1, 1, 1],
    ];
    const cubeDel = new Delaunay(cubePts);
    const vol = cubeDel.simplices.reduce(
      (s, tet) => s + simplexContent(tet.map((vi) => cubePts[vi]!)),
      0
    );
    expect(vol).toBeCloseTo(1, 10);
    expect(cubeDel.find_simplex([0.5, 0.5, 0.5])).toBeGreaterThanOrEqual(0);
  });
});

describe('Voronoi / voronoin N-D (SciPy 1.18.1 oracle)', () => {
  it('matches 2-D Voronoi vertex count, ridge count, equidistant circumcenters, and voronoin layout', () => {
    const pts = fixture.voronoi.d2.points;
    const vor = new Voronoi(pts);
    expect(vor.vertices.length).toBe(fixture.voronoi.d2.nVertices);
    expect(vor.ridge_points.length).toBe(fixture.voronoi.d2.nRidges);
    expect(vor.ridge_vertices.length).toBe(vor.ridge_points.length);
    expect(vor.point_region.length).toBe(pts.length);
    expect(vor.regions[0]).toEqual([]);

    // Every finite ridge connects two Voronoi vertices equidistant to both ridge_points.
    for (let k = 0; k < vor.ridge_points.length; k++) {
      const [p, q] = vor.ridge_points[k]!;
      const rVerts = vor.ridge_vertices[k]!;
      for (const vIdx of rVerts) {
        if (vIdx < 0) continue;
        const v = vor.vertices[vIdx]!;
        const dp = Math.hypot(v[0]! - pts[p]![0]!, v[1]! - pts[p]![1]!);
        const dq = Math.hypot(v[0]! - pts[q]![0]!, v[1]! - pts[q]![1]!);
        expect(dp).toBeCloseTo(dq, 9);
      }
    }

    const vn = voronoin(pts);
    expect(vn.vertices[0]).toEqual([Infinity, Infinity]);
    expect(vn.vertices.length).toBe(vor.vertices.length + 1);
    expect(vn.regions.length).toBe(pts.length);
  });

  it('computes 3-D Voronoi and voronoin with valid circumcenters', () => {
    const pts = fixture.voronoi.d3.points;
    const vor = new Voronoi(pts);
    expect(vor.ndim).toBe(3);
    expect(vor.vertices.length).toBe(fixture.voronoi.d3.nVertices);
    for (let k = 0; k < vor.ridge_points.length; k++) {
      const [p, q] = vor.ridge_points[k]!;
      for (const vIdx of vor.ridge_vertices[k]!) {
        if (vIdx < 0) continue;
        const v = vor.vertices[vIdx]!;
        const dp = Math.hypot(v[0]! - pts[p]![0]!, v[1]! - pts[p]![1]!, v[2]! - pts[p]![2]!);
        const dq = Math.hypot(v[0]! - pts[q]![0]!, v[1]! - pts[q]![1]!, v[2]! - pts[q]![2]!);
        expect(dp).toBeCloseTo(dq, 8);
      }
    }
    const vn = voronoin(pts);
    expect(vn.vertices[0]).toEqual([Infinity, Infinity, Infinity]);
    expect(vn.regions.length).toBe(pts.length);
  });
});

describe('KDTree / cKDTree (SciPy 1.18.1 oracle)', () => {
  const tA = new KDTree(fixture.kdtree.pointsA, 4);
  const tB = new cKDTree(fixture.kdtree.pointsB, 3);

  for (const [label, row] of Object.entries(fixture.kdtree.cases)) {
    const p = row.p === 'Infinity' ? Infinity : row.p;
    it(`matches SciPy query, ball, pairs, count_neighbors, and sparse_distance_matrix for ${label}`, () => {
      const s1 = tA.query(fixture.kdtree.queries[0]!, 1, p);
      expect('distance' in s1 && s1.index).toBe(row.singleK1.index);
      if ('distance' in s1) {
        expect(s1.distance).toBeCloseTo(row.singleK1.distance, 12);
      }

      const b3 = tA.query(fixture.kdtree.queries, { k: 3, p });
      if ('distances' in b3 && Array.isArray(b3.distances[0])) {
        const dists = b3.distances as number[][];
        const idxs = b3.indices as number[][];
        expect(idxs).toEqual(row.batchK3.indices);
        for (let i = 0; i < dists.length; i++) {
          for (let j = 0; j < dists[i]!.length; j++) {
            expect(dists[i]![j]!).toBeCloseTo(row.batchK3.distances[i]![j]!, 12);
          }
        }
      } else {
        throw new Error('Expected batch result');
      }

      const bnd = tA.query(fixture.kdtree.queries[0]!, { k: 4, p, distance_upper_bound: 4.0 });
      if ('indices' in bnd && !Array.isArray(bnd.indices[0])) {
        expect(bnd.indices).toEqual(row.boundedK4.indices);
        const dists = bnd.distances as number[];
        for (let i = 0; i < dists.length; i++) {
          const want = row.boundedK4.distances[i]!;
          if (want === 'Infinity') expect(dists[i]).toBe(Infinity);
          else expect(dists[i]!).toBeCloseTo(want, 12);
        }
      } else {
        throw new Error('Expected vector result');
      }

      expect(tA.query_ball_point(fixture.kdtree.queries[0]!, 4.5, p)).toEqual(row.ballPoint);
      expect(tA.query_pairs(3.5, p)).toEqual(row.pairs);
      expect(tA.count_neighbors(tB, [2.0, 4.0, 6.0], p, true)).toEqual(row.countCumulative);
      expect(tA.count_neighbors(tB, [2.0, 4.0, 6.0], p, false)).toEqual(row.countDiff);
      expect(tA.count_neighbors(tB, 4.0, p)).toBe(row.countCumulative[1]);

      const sdm = tA.sparse_distance_matrix(tB, 4.0, p);
      expect(sdm.shape).toEqual([fixture.kdtree.pointsA.length, fixture.kdtree.pointsB.length]);
      expect(sdm.entries.length).toBe(row.sparseMatrix.length);
      for (let i = 0; i < sdm.entries.length; i++) {
        expect(sdm.entries[i]![0]).toBe(row.sparseMatrix[i]![0]);
        expect(sdm.entries[i]![1]).toBe(row.sparseMatrix[i]![1]);
        expect(sdm.entries[i]![2]).toBeCloseTo(row.sparseMatrix[i]![2], 12);
      }
      const dense = sdm.toDense();
      for (const [r, c, d] of row.sparseMatrix) {
        expect(dense[r]![c]!).toBeCloseTo(d, 12);
      }
    });
  }

  it('supports query_ball_tree, empty tree, NaN queries, and rejects bad options', () => {
    const bt = tA.query_ball_tree(tB, 4.0, 2);
    expect(bt.length).toBe(tA.n);
    const sdm = tA.sparse_distance_matrix(tB, 4.0, 2);
    const totalPairs = bt.reduce((s, row) => s + row.length, 0);
    expect(totalPairs).toBe(sdm.entries.length);

    const empty = new KDTree([]);
    expect(empty.n).toBe(0);
    expect(empty.query([0, 0])).toEqual({ distance: Infinity, index: 0 });
    expect(empty.query_ball_point([0, 0], 1)).toEqual([]);
    expect(empty.query_pairs(1)).toEqual([]);

    const nanRes = tA.query([NaN, 0, 0]);
    expect('distance' in nanRes && Number.isNaN(nanRes.distance)).toBe(true);

    expect(() => new KDTree([[0, 0]], 0)).toThrow(RangeError);
    expect(() => tA.query([0, 0, 0], 0)).toThrow(RangeError);
    expect(() => tA.query([0, 0, 0], 1, 0.5)).toThrow(RangeError);
  });
});

describe('Distance metrics (SciPy 1.18.1 / Mathematica oracle)', () => {
  it('matches scipy.spatial.distance for BrayCurtis, Canberra, Correlation, and Cosine', () => {
    for (const row of fixture.distances) {
      const bc = BrayCurtisDistance(row.u, row.v);
      if (row.braycurtis === null) expect(Number.isNaN(bc)).toBe(true);
      else if (row.braycurtis === 'Infinity') expect(bc).toBe(Infinity);
      else expect(bc).toBeCloseTo(row.braycurtis, 12);
      expect(CanberraDistance(row.u, row.v)).toBeCloseTo(row.canberra, 12);
      expect(CorrelationDistance(row.u, row.v)).toBeCloseTo(row.correlation, 12);
      expect(CosineDistance(row.u, row.v)).toBeCloseTo(row.cosine, 12);
    }
  });

  it('handles NaN, zero vectors, empty vectors, mismatched lengths, and bad types', () => {
    expect(BrayCurtisDistance([NaN, 1], [1, 1])).toBeNaN();
    expect(CanberraDistance([NaN, 1], [1, 1])).toBeNaN();
    expect(CorrelationDistance([NaN, 1], [1, 2])).toBeNaN();
    expect(CosineDistance([NaN, 1], [1, 2])).toBeNaN();

    expect(BrayCurtisDistance([0, 0], [0, 0])).toBeNaN();
    expect(CanberraDistance([0, 0], [0, 0])).toBe(0);
    expect(CorrelationDistance([2, 2, 2], [1, 2, 3])).toBeNaN();
    expect(CosineDistance([0, 0], [1, 0])).toBeNaN();

    for (const fn of [BrayCurtisDistance, CanberraDistance, CorrelationDistance, CosineDistance]) {
      expect(() => fn([], [])).toThrow(RangeError);
      expect(() => fn([1, 2], [1, 2, 3])).toThrow(RangeError);
    }
  });
});
