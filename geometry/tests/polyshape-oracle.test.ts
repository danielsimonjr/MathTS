/**
 * Oracle and geometric invariant tests for MATLAB-compatible `polyshape` family:
 * `polyshape`, `addboundary`, `boundary`, `boundaryshape`, `holes`, `ishole`,
 * `isinterior`, `isInterior`, `issimplified`, `inpolygon`, `pointInPolygon`
 * (row 39 regression pin), `nsidedpoly`, `numboundaries`, `numRegions`,
 * `numsides`, `overlaps`, `polybuffer`, `rectint`, `regions`, `rmboundary`,
 * `rmholes`, `rmslivers`, `polyRotate`, `polyScale`, `polySubtract`,
 * `polyUnion`, `polyIntersect`, `polyXor`, `sortboundaries`, `sortregions`,
 * `translate`, and `turningdist`.
 */

import { describe, it, expect } from 'vitest';
import {
  Polyshape,
  polyshape,
  addboundary,
  boundary,
  boundaryshape,
  holes,
  ishole,
  isinterior,
  isInterior,
  issimplified,
  inpolygon,
  pointInPolygon,
  nsidedpoly,
  numboundaries,
  numRegions,
  numsides,
  overlaps,
  polybuffer,
  rectint,
  regions,
  rmboundary,
  rmholes,
  rmslivers,
  polyRotate,
  polyScale,
  polySubtract,
  polyUnion,
  polyIntersect,
  polyXor,
  sortboundaries,
  sortregions,
  translate,
  turningdist,
  DelaunayTriangulation,
} from '../src/index.js';

describe('polyshape construction, booleans, holes, and boundary operations', () => {
  const sqA = polyshape([
    [0, 0],
    [2, 0],
    [2, 2],
    [0, 2],
  ]);
  const sqB = polyshape([1, 3, 3, 1], [1, 1, 3, 3]);

  it('computes exact union, intersect, subtract, and xor on overlapping squares', () => {
    expect(sqA).toBeInstanceOf(Polyshape);
    expect(sqA.area()).toBeCloseTo(4, 12);
    expect(sqA.perimeter()).toBeCloseTo(8, 12);
    expect(sqA.centroid()).toEqual([1, 1]);
    expect(sqA.boundingbox()).toEqual({ xlim: [0, 2], ylim: [0, 2] });
    expect(issimplified(sqA)).toBe(true);

    const u = polyUnion(sqA, sqB);
    const inter = polyIntersect(sqA, sqB);
    const diff = polySubtract(sqA, sqB);
    const x = polyXor(sqA, sqB);

    expect(u.area()).toBeCloseTo(7, 11);
    expect(inter.area()).toBeCloseTo(1, 11);
    expect(diff.area()).toBeCloseTo(3, 11);
    expect(x.area()).toBeCloseTo(6, 11);
    expect(sqA.union(sqB).area()).toBeCloseTo(7, 11);
    expect(sqA.intersect(sqB).area()).toBeCloseTo(1, 11);
    expect(sqA.subtract(sqB).area()).toBeCloseTo(3, 11);
    expect(sqA.xor(sqB).area()).toBeCloseTo(6, 11);

    // Non-convex L-shape from subtract has 6 sides.
    expect(numsides(diff)).toBe(6);
    expect(isinterior(diff, [0.5, 0.5])).toEqual([true]);
    expect(isinterior(diff, [1.5, 1.5])).toEqual([false]);
  });

  it('creates holes by subtracting an interior square and supports holes/ishole/rmholes/addboundary/rmboundary/boundaryshape', () => {
    const outer = polyshape([
      [0, 0],
      [4, 0],
      [4, 4],
      [0, 4],
    ]);
    const inner = polyshape([
      [1, 1],
      [3, 1],
      [3, 3],
      [1, 3],
    ]);
    const annulus = polySubtract(outer, inner);
    expect(annulus.area()).toBeCloseTo(12, 11); // 16 - 4
    expect(numboundaries(annulus)).toBe(2);
    expect(numRegions(annulus)).toBe(1);
    expect(annulus.numHoles).toBe(1);
    expect(ishole(annulus).filter(Boolean).length).toBe(1);
    expect(
      isinterior(annulus, [
        [0.5, 0.5],
        [2, 2],
        [5, 5],
      ])
    ).toEqual([true, false, false]);

    const hList = holes(annulus);
    expect(hList.length).toBe(1);
    expect(hList[0]!.area()).toBeCloseTo(4, 11);

    const noHoles = rmholes(annulus);
    expect(noHoles.area()).toBeCloseTo(16, 11);
    expect(numboundaries(noHoles)).toBe(1);

    // boundary and boundaryshape extraction.
    const b0 = boundary(annulus, 0);
    expect(b0.x.length).toBe(4);
    expect(b0.y.length).toBe(4);
    const bs0 = boundaryshape(annulus, 0);
    expect(bs0.area()).toBeGreaterThan(0);

    // addboundary & rmboundary.
    const added = addboundary(outer, [
      [10, 10],
      [12, 10],
      [12, 12],
      [10, 12],
    ]);
    expect(numRegions(added)).toBe(2);
    expect(added.area()).toBeCloseTo(20, 11);
    const removed = rmboundary(added, 1);
    expect(numRegions(removed)).toBe(1);
  });

  it('handles non-convex U-shape subtraction, disjoint regions, regions(), sortboundaries, sortregions, rmslivers, and issimplified', () => {
    const big = polyshape([
      [0, 0],
      [6, 0],
      [6, 4],
      [0, 4],
    ]);
    const notch = polyshape([
      [2, 2],
      [4, 2],
      [4, 5],
      [2, 5],
    ]);
    const uShape = polySubtract(big, notch);
    expect(uShape.area()).toBeCloseTo(20, 11); // 24 - 4
    expect(
      isinterior(uShape, [
        [3, 3],
        [3, 1],
        [1, 3],
      ])
    ).toEqual([false, true, true]);

    // Multiple disjoint regions with different areas.
    const rSmall = polyshape([
      [10, 0],
      [11, 0],
      [11, 1],
      [10, 1],
    ]);
    const rMed = polyshape([
      [0, 0],
      [2, 0],
      [2, 2],
      [0, 2],
    ]);
    const rBig = polyshape([
      [20, 0],
      [23, 0],
      [23, 3],
      [20, 3],
    ]);
    const multi = polyUnion(polyUnion(rMed, rSmall), rBig);
    expect(numRegions(multi)).toBe(3);
    expect(regions(multi).length).toBe(3);

    const sortedDesc = sortregions(multi, 'area', 'descend');
    const regAreas = regions(sortedDesc).map((r) => r.area());
    expect(regAreas[0]).toBeCloseTo(9, 10);
    expect(regAreas[1]).toBeCloseTo(4, 10);
    expect(regAreas[2]).toBeCloseTo(1, 10);

    const sortedB = sortboundaries(multi, 'perimeter', 'ascend');
    expect(sortedB.boundaries[0]!.signedArea).toBeCloseTo(1, 10);

    // rmslivers strips thin slivers while keeping bulky regions.
    const sliver = polyshape([
      [50, 0],
      [60, 0],
      [60, 0.01],
      [50, 0.01],
    ]);
    const withSliver = polyUnion(rBig, sliver);
    expect(numRegions(withSliver)).toBe(2);
    const cleaned = rmslivers(withSliver, 0.1);
    expect(numRegions(cleaned)).toBe(1);
    expect(cleaned.area()).toBeCloseTo(9, 10);

    // Unsimplified bowtie self-intersection detected by issimplified.
    const bowtieRaw = polyshape(
      [
        [0, 0],
        [2, 2],
        [2, 0],
        [0, 2],
      ],
      { simplify: false }
    );
    expect(issimplified(bowtieRaw)).toBe(false);
    const bowtieClean = polyshape([
      [0, 0],
      [2, 2],
      [2, 0],
      [0, 2],
    ]);
    expect(issimplified(bowtieClean)).toBe(true);
    expect(bowtieClean.area()).toBeCloseTo(2, 10);
  });

  it('supports nsidedpoly, translate, polyScale, polyRotate, overlaps, rectint, and boundary(points)', () => {
    const hex = nsidedpoly(6, { center: [1, 2], sideLength: 2 });
    expect(numsides(hex)).toBe(6);
    expect(hex.area()).toBeCloseTo(6 * Math.sqrt(3), 10);
    expect(hex.centroid()[0]).toBeCloseTo(1, 10);
    expect(hex.centroid()[1]).toBeCloseTo(2, 10);

    const moved = translate(sqA, [5, -3]);
    expect(moved.centroid()).toEqual([6, -2]);
    expect(moved.area()).toBeCloseTo(4, 12);

    const scaled = polyScale(sqA, [2, 3], [0, 0]);
    expect(scaled.area()).toBeCloseTo(24, 11);

    const rotated = polyRotate(sqA, 90, [0, 0], { degrees: true });
    expect(rotated.area()).toBeCloseTo(4, 11);
    expect(rotated.centroid()[0]).toBeCloseTo(-1, 11);
    expect(rotated.centroid()[1]).toBeCloseTo(1, 11);

    expect(overlaps(sqA, sqB)).toBe(true);
    expect(overlaps(sqA, moved)).toBe(false);
    expect(overlaps([sqA, sqB, moved])).toEqual([
      [true, true, false],
      [true, true, false],
      [false, false, true],
    ]);

    // rectint exact intersection areas.
    expect(
      rectint(
        [
          [0, 0, 2, 2],
          [5, 5, 1, 1],
        ],
        [
          [1, 1, 2, 2],
          [0, 0, 10, 10],
        ]
      )
    ).toEqual([
      [1, 4],
      [0, 1],
    ]);

    // point-cloud boundary(points, shrinkFactor).
    const cloud = [
      [0, 0],
      [2, 0],
      [2, 2],
      [0, 2],
      [1, 1],
      [0.5, 1.2],
      [1.5, 0.7],
    ];
    const bIdx = boundary(cloud, 0);
    expect(bIdx.length).toBeGreaterThanOrEqual(4);
    expect(bIdx[0]).toBe(bIdx[bIdx.length - 1]);
  });

  it('supports polybuffer (dilation & erosion on convex and non-convex polygons, point buffer, round/square/miter)', () => {
    const unitSq = polyshape([
      [0, 0],
      [2, 0],
      [2, 2],
      [0, 2],
    ]);
    // Positive round buffer by r=1: area = 4 + 4*2*1 + pi*1^2 = 12 + pi (approximated by 24-gon).
    const dilRound = polybuffer(unitSq, 1, { jointType: 'round', arcResolution: 64 });
    expect(dilRound.area()).toBeCloseTo(12 + Math.PI, 1);

    // Positive square buffer by r=1: exact square [-1, 3]^2, area = 16.
    const dilSq = polybuffer(unitSq, 1, { jointType: 'square' });
    expect(dilSq.area()).toBeCloseTo(16, 8);

    // Negative erosion by r=-0.5: exact inner square [0.5, 1.5]^2, area = 1.
    const eroded = polybuffer(unitSq, -0.5, { jointType: 'square' });
    expect(eroded.area()).toBeCloseTo(1, 8);

    // Miter buffer on non-convex L-shape expands area cleanly.
    const lShape = polyshape([
      [0, 0],
      [4, 0],
      [4, 2],
      [2, 2],
      [2, 4],
      [0, 4],
    ]);
    const dilL = polybuffer(lShape, 0.5, { jointType: 'miter' });
    expect(dilL.area()).toBeGreaterThan(lShape.area() + 5);

    // Point buffer.
    const ptBuf = polybuffer([1, 2], 1, { jointType: 'square' });
    expect(ptBuf.area()).toBeCloseTo(4, 10);
  });

  it('implements inpolygon with exact on-edge output, isInterior on Polyshape & DelaunayTriangulation, and fixes pointInPolygon row-39 bug', () => {
    const sq = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    // Regression pin for row 39: pointInPolygon must reject a list of points instead of silently returning false.
    expect(() =>
      Reflect.apply(pointInPolygon, undefined, [
        [
          [0.5, 0.5],
          [2, 2],
        ],
        sq,
      ])
    ).toThrow(TypeError);

    // inpolygon detects interior, all 4 edges, corners, and exterior accurately.
    const queries = [
      [0.5, 0.5], // strictly inside
      [0, 0.5], // left edge
      [1, 0.5], // right edge
      [0.5, 0], // bottom edge
      [0.5, 1], // top edge
      [1, 1], // corner
      [2, 2], // outside
      [NaN, 0.5], // NaN -> outside
    ];
    const res = inpolygon(queries, sq);
    expect(res.in).toEqual([true, true, true, true, true, true, false, false]);
    expect(res.on).toEqual([false, true, true, true, true, true, false, false]);

    // Vector (xq, yq, xv, yv) form.
    const resVec = inpolygon([0.5, 1, 2], [0.5, 0.5, 2], [0, 1, 1, 0], [0, 0, 1, 1]);
    expect(resVec.in).toEqual([true, true, false]);
    expect(resVec.on).toEqual([false, true, false]);

    // Unified isInterior works on both Polyshape and DelaunayTriangulation.
    expect(
      isInterior(sqA, [
        [1, 1],
        [5, 5],
      ])
    ).toEqual([true, false]);
    const dt = new DelaunayTriangulation(sq);
    expect(isInterior(dt).every(Boolean)).toBe(true);
  });

  it('computes exact Arkin L2 turningdist (invariant under translation, rotation, scaling, and cyclic shifts)', () => {
    const sq = polyshape([
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]);
    const sqTransformed = polyRotate(polyScale(translate(sq, [10, -5]), 3.5), 0.73);
    expect(turningdist(sq, sqTransformed)).toBeLessThan(1e-12);

    // Square vs 2x1 rectangle:
    // At optimal shift t = 0, Theta_sq - Theta_rect = +pi/2 on [1/4, 1/3] and [3/4, 5/6]
    // (total measure 1/6) and 0 elsewhere (measure 5/6), with mean pi/12.
    // Optimal rotation offset theta* = -pi/12 yields exact L2 variance
    // (1/6)*(5/6)*(pi/2)^2 = 5*pi^2/144 => exact turning distance = pi*sqrt(5)/12.
    const rect = polyshape([
      [0, 0],
      [2, 0],
      [2, 1],
      [0, 1],
    ]);
    const dRect = turningdist(sq, rect);
    expect(dRect).toBeCloseTo((Math.PI * Math.sqrt(5)) / 12, 12);
    // Symmetry: turningdist(A, B) == turningdist(B, A).
    expect(turningdist(rect, sq)).toBeCloseTo(dRect, 12);
  });
});
