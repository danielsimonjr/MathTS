/**
 * Oracle and invariant tests for MATLAB-compatible `Triangulation`,
 * `DelaunayTriangulation`, `AlphaShape`, and all triangulation/alphaShape
 * query APIs.
 */

import { describe, it, expect } from 'vitest';
import {
  Triangulation,
  DelaunayTriangulation,
  triangulation,
  edges,
  freeBoundary,
  boundaryFacets,
  faceNormal,
  vertexNormal,
  featureEdges,
  incenter,
  circumcenter,
  pointLocation,
  tsearchn,
  nearestvertex,
  vertexAttachments,
  edgeAttachments,
  barycentricToCartesian,
  triangulationIsConnected,
  AlphaShape,
  alphaShape,
  alphaSpectrum,
  alphaTriangulation,
  criticalAlpha,
  inShape,
  numRegions,
  surfaceArea,
  volume,
} from '../src/index.js';

describe('Triangulation (2-D planar mesh)', () => {
  const pts = [
    [0, 0],
    [2, 0],
    [2, 2],
    [0, 2],
  ];
  const conn = [
    [0, 1, 2],
    [0, 2, 3],
  ];
  const tr = triangulation(conn, pts);

  it('computes edges, freeBoundary, boundaryFacets, connectivity, and attachments', () => {
    expect(tr).toBeInstanceOf(Triangulation);
    expect(tr.size).toBe(2);
    expect(edges(tr)).toEqual([
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 2],
      [2, 3],
    ]);
    expect(freeBoundary(tr).length).toBe(4);
    expect(boundaryFacets(tr).length).toBe(4);
    expect(triangulationIsConnected(tr, 0, 2)).toBe(true);
    expect(triangulationIsConnected(tr, 1, 3)).toBe(false);
    expect(
      triangulationIsConnected(tr, [
        [0, 1],
        [1, 3],
      ])
    ).toEqual([true, false]);

    expect(vertexAttachments(tr)).toEqual([[0, 1], [0], [0, 1], [1]]);
    expect(vertexAttachments(tr, [1, 2])).toEqual([[0], [0, 1]]);
    expect(edgeAttachments(tr, [0, 2])).toEqual([[0, 1]]);
    expect(
      edgeAttachments(tr, [
        [0, 1],
        [0, 2],
        [1, 3],
      ])
    ).toEqual([[0], [0, 1], []]);
  });

  it('computes exact incenter and circumcenter for 2-D triangles and direct vertices', () => {
    const ic = incenter(tr);
    // Right isosceles triangle (0,0),(2,0),(2,2): legs 2,2, hyp 2*sqrt(2).
    const rExpected = 2 / (2 + Math.SQRT2);
    expect(ic.radii[0]).toBeCloseTo(rExpected, 12);
    expect(ic.centers[0]![0]).toBeCloseTo(2 - rExpected, 12);
    expect(ic.centers[0]![1]).toBeCloseTo(rExpected, 12);

    const cc = circumcenter(tr);
    expect(cc.centers[0]![0]).toBeCloseTo(1, 12);
    expect(cc.centers[0]![1]).toBeCloseTo(1, 12);
    expect(cc.radii[0]).toBeCloseTo(Math.SQRT2, 12);

    const direct = circumcenter([0, 0], [3, 0], [0, 4]);
    expect(direct).not.toBeNull();
    expect(direct!.center).toEqual([1.5, 2]);
    expect(direct!.radius).toBeCloseTo(2.5, 12);
  });

  it('performs exact pointLocation, tsearchn, barycentricToCartesian, and nearestvertex', () => {
    const queries = [
      [1.5, 0.5],
      [0.5, 1.5],
      [5, 5],
      [NaN, 0],
    ];
    const loc = pointLocation(tr, queries);
    expect(loc.ids[0]).toBe(0);
    expect(loc.ids[1]).toBe(1);
    expect(Number.isNaN(loc.ids[2]!)).toBe(true);
    expect(Number.isNaN(loc.ids[3]!)).toBe(true);

    // Round-trip barycentricToCartesian for located points.
    const cart = barycentricToCartesian(tr, [0, 1], [loc.barycentric[0]!, loc.barycentric[1]!]);
    expect(cart[0]![0]).toBeCloseTo(1.5, 12);
    expect(cart[0]![1]).toBeCloseTo(0.5, 12);
    expect(cart[1]![0]).toBeCloseTo(0.5, 12);
    expect(cart[1]![1]).toBeCloseTo(1.5, 12);

    const ts = tsearchn(pts, conn, queries);
    expect(ts.indices[0]).toBe(0);
    expect(ts.indices[1]).toBe(1);
    expect(Number.isNaN(ts.indices[2]!)).toBe(true);

    const nv = nearestvertex(tr, [
      [0.1, 0.2],
      [1.9, 1.8],
    ]);
    expect(nv.ids).toEqual([0, 2]);
    expect(nv.distances[0]).toBeCloseTo(Math.hypot(0.1, 0.2), 12);
    expect(nv.distances[1]).toBeCloseTo(Math.hypot(0.1, 0.2), 12);
  });
});

describe('Triangulation (3-D surface mesh & 3-D tetrahedral mesh)', () => {
  // Unit cube triangulated into 12 outward-oriented surface triangles.
  const cubePts = [
    [0, 0, 0],
    [1, 0, 0],
    [1, 1, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 0, 1],
    [1, 1, 1],
    [0, 1, 1],
  ];
  const cubeFaces = [
    [0, 2, 1],
    [0, 3, 2], // z=0 (-z)
    [4, 5, 6],
    [4, 6, 7], // z=1 (+z)
    [0, 1, 5],
    [0, 5, 4], // y=0 (-y)
    [2, 3, 7],
    [2, 7, 6], // y=1 (+y)
    [1, 2, 6],
    [1, 6, 5], // x=1 (+x)
    [3, 0, 4],
    [3, 4, 7], // x=0 (-x)
  ];
  const cubeSurf = triangulation(cubeFaces, cubePts);

  it('computes faceNormal, vertexNormal, featureEdges, surfaceArea, and volume on closed 3-D surface', () => {
    const fn = faceNormal(cubeSurf);
    expect(fn[0]).toEqual([0, 0, -1]);
    expect(fn[2]).toEqual([0, 0, 1]);
    expect(fn[4]).toEqual([0, -1, 0]);
    expect(fn[6]).toEqual([0, 1, 0]);
    expect(fn[8]).toEqual([1, 0, 0]);
    expect(fn[10]).toEqual([-1, 0, 0]);

    const vn = vertexNormal(cubeSurf);
    // Vertex 6 = (1,1,1) has symmetric unit normal (1,1,1)/sqrt(3).
    const s3 = 1 / Math.sqrt(3);
    expect(vn[6]![0]).toBeCloseTo(s3, 12);
    expect(vn[6]![1]).toBeCloseTo(s3, 12);
    expect(vn[6]![2]).toBeCloseTo(s3, 12);

    // The 12 cube boundary edges have 90-degree dihedral angles; the 6 face diagonals have 0 degrees.
    const fe = featureEdges(cubeSurf, Math.PI / 6);
    expect(fe.length).toBe(12);
    expect(freeBoundary(cubeSurf).length).toBe(0); // closed watertight mesh
    expect(surfaceArea(cubeSurf)).toBeCloseTo(6, 12);
    expect(volume(cubeSurf)).toBeCloseTo(1, 12);

    // 3-D triangle circumcenter.
    const triCC = circumcenter([0, 0, 1], [1, 0, 1], [0, 1, 1]);
    expect(triCC).not.toBeNull();
    expect(triCC!.center[0]).toBeCloseTo(0.5, 12);
    expect(triCC!.center[1]).toBeCloseTo(0.5, 12);
    expect(triCC!.center[2]).toBeCloseTo(1, 12);
  });

  it('computes incenter, circumcenter, pointLocation, surfaceArea, and volume on 3-D tetrahedron', () => {
    const tetPts = [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    const tet = triangulation([[0, 1, 2, 3]], tetPts);
    const ic = incenter(tet);
    const expectedR = 1 / (3 + Math.sqrt(3));
    expect(ic.radii[0]).toBeCloseTo(expectedR, 12);
    expect(ic.centers[0]![0]).toBeCloseTo(expectedR, 12);

    const cc = circumcenter(tet);
    expect(cc.centers[0]![0]).toBeCloseTo(0.5, 12);
    expect(cc.centers[0]![1]).toBeCloseTo(0.5, 12);
    expect(cc.centers[0]![2]).toBeCloseTo(0.5, 12);
    expect(cc.radii[0]).toBeCloseTo(Math.sqrt(3) / 2, 12);

    const loc = pointLocation(tet, [
      [0.2, 0.2, 0.2],
      [1, 1, 1],
    ]);
    expect(loc.ids[0]).toBe(0);
    expect(Number.isNaN(loc.ids[1]!)).toBe(true);
    expect(volume(tet)).toBeCloseTo(1 / 6, 12);
    expect(surfaceArea(tet)).toBeCloseTo(1.5 + Math.sqrt(3) / 2, 12);
  });
});

describe('DelaunayTriangulation (constrained edges & isInterior)', () => {
  it('enforces constrained boundary edges and classifies interior triangles of a non-convex L-shape', () => {
    const lPts = [
      [0, 0],
      [2, 0],
      [2, 1],
      [1, 1],
      [1, 2],
      [0, 2],
    ];
    const constraints: [number, number][] = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 0],
    ];
    const dt = new DelaunayTriangulation(lPts, constraints);
    for (const [u, v] of constraints) {
      expect(dt.isConnected(u, v)).toBe(true);
    }
    const insideFlags = dt.isInterior();
    let interiorArea = 0;
    for (let i = 0; i < dt.connectivityList.length; i++) {
      if (!insideFlags[i]) continue;
      const [a, b, c] = dt.connectivityList[i]!.map((vi) => lPts[vi]!);
      interiorArea += Math.abs(
        (a![0]! * (b![1]! - c![1]!) + b![0]! * (c![1]! - a![1]!) + c![0]! * (a![1]! - b![1]!)) / 2
      );
    }
    // L-shape area = 2x2 - 1x1 = 3.
    expect(interiorArea).toBeCloseTo(3, 12);
  });
});

describe('AlphaShape object API (2-D and 3-D)', () => {
  const gridPts: number[][] = [];
  for (let i = 0; i <= 3; i++) {
    for (let j = 0; j <= 3; j++) {
      gridPts.push([i + 0.01 * ((i * 7 + j * 13) % 5), j + 0.01 * ((i * 11 + j * 3) % 5)]);
    }
  }

  it('exposes alphaSpectrum, alphaTriangulation, criticalAlpha, boundaryFacets, inShape, numRegions, area, and perimeter', () => {
    const shp = new AlphaShape(gridPts, 2.0);
    expect(shp).toBeInstanceOf(AlphaShape);
    const spec = alphaSpectrum(shp);
    expect(spec[0]).toBe(Infinity);
    for (let i = 1; i + 1 < spec.length; i++) {
      expect(spec[i]!).toBeGreaterThan(spec[i + 1]!);
    }

    const critAll = criticalAlpha(shp, 'all-points');
    const critOne = criticalAlpha(shp, 'one-region');
    expect(critAll).toBeGreaterThan(0);
    expect(critOne).toBeGreaterThanOrEqual(critAll - 1e-12);

    const oneReg = new AlphaShape(gridPts, critOne);
    expect(numRegions(oneReg)).toBe(1);
    expect(alphaTriangulation(oneReg).length).toBeGreaterThan(0);
    expect(boundaryFacets(oneReg).length).toBeGreaterThan(0);
    expect(inShape(oneReg, [1.5, 1.5])).toBe(true);
    expect(inShape(oneReg, [10, 10])).toBe(false);
    expect(
      inShape(oneReg, [
        [1.5, 1.5],
        [10, 10],
      ])
    ).toEqual([true, false]);
    expect(oneReg.area()).toBeGreaterThan(7);
    expect(new AlphaShape(gridPts, Infinity).area()).toBeCloseTo(9, 0);
    expect(oneReg.perimeter()).toBeGreaterThan(10);

    // Backward-compatible alphaShape(points, alpha) returns a plain sandbox-safe
    // object that also works with alphaSpectrum / inShape / numRegions.
    const compatShp = alphaShape(gridPts, 0.5);
    expect(Object.getPrototypeOf(compatShp)).toBe(Object.prototype);
    expect(compatShp.triangles.length).toBeGreaterThan(0);
    expect(compatShp.edges.length).toBeGreaterThan(0);
    expect(numRegions(compatShp)).toBe(1);
    expect(inShape(compatShp, [1.5, 1.5])).toBe(true);
    expect(alphaSpectrum(compatShp)[0]).toBe(Infinity);
  });

  it('supports 3-D AlphaShape volume, surfaceArea, inShape, and numRegions', () => {
    const cubePts = [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
      [0, 0, 1],
      [1, 0, 1],
      [0, 1, 1],
      [1, 1, 1],
      [0.5, 0.5, 0.5],
    ];
    const shp3 = new AlphaShape(cubePts, 10);
    expect(shp3.dimension).toBe(3);
    expect(numRegions(shp3)).toBe(1);
    expect(volume(shp3)).toBeCloseTo(1, 10);
    expect(surfaceArea(shp3)).toBeCloseTo(6, 10);
    expect(inShape(shp3, [0.5, 0.5, 0.5])).toBe(true);
    expect(inShape(shp3, [2, 2, 2])).toBe(false);
    expect(boundaryFacets(shp3).length).toBeGreaterThanOrEqual(12);
  });
});
