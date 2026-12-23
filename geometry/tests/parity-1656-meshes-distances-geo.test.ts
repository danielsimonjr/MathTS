import { describe, it, expect } from 'vitest';
import ref from './parity-1656-oracle/parity-1656-ref.json';
import {
  adjacentMeshCells,
  annulus,
  arrayMesh,
  astroAngularSeparation,
  astroPosition,
  augmentedPolyhedron,
  beveledPolyhedron,
  binaryDistance,
  boundaryDiscretizeRegion,
  boundaryMesh,
  boundaryMeshRegionQ,
  canonicalWarpingDistance,
  canonicalizePolyhedron,
  cantorMesh,
  concaveHullMesh,
  connectedMeshComponents,
  convexPolyhedronQ,
  cuboid,
  damerauLevenshteinDistance,
  diceDissimilarity,
  dimensionalMeshComponents,
  discretizeRegion,
  diskSegment,
  distanceTransform,
  dualPolyhedron,
  eulerCharacteristic,
  featureDistance,
  findCurvePath,
  findMeshDefects,
  geoBoundingBox,
  geoBounds,
  geoDestination,
  geoDirection,
  geoDisplacement,
  geoPosition,
  geodesicClosing,
  geodesicDilation,
  geodesicErosion,
  geodesicOpening,
  geometricMeanFilter,
  gradientFittedMesh,
  hilbertCurve,
  innerPolyhedron,
  jaccardDissimilarity,
  kochCurve,
  latitude,
  latitudeLongitude,
  longitude,
} from '../src/index.js';

const UNIT_CUBE = {
  vertices: [
    [-1, -1, -1],
    [1, -1, -1],
    [1, 1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
    [1, -1, 1],
    [1, 1, 1],
    [-1, 1, 1],
  ],
  faces: [
    [0, 3, 2, 1],
    [4, 5, 6, 7],
    [0, 1, 5, 4],
    [2, 3, 7, 6],
    [0, 4, 7, 3],
    [1, 2, 6, 5],
  ],
};

describe('Parity #1656: Meshes and polyhedra (17 rows)', () => {
  it('arrayMesh, adjacentMeshCells, boundaryMesh, connectedMeshComponents, dimensionalMeshComponents, eulerCharacteristic', () => {
    const m2 = arrayMesh([
      [1, 1, 0],
      [0, 1, 0],
    ]);
    expect(m2.cells[2]?.length).toBe(3);
    expect(m2.measure()).toBeCloseTo(3, 12);
    expect(eulerCharacteristic(m2)).toBe(1);

    const adj = adjacentMeshCells(m2, [2, 0], 2);
    expect(adj.length).toBeGreaterThanOrEqual(1);

    const bm = boundaryMesh(m2);
    expect(boundaryMeshRegionQ(bm)).toBe(true);
    expect(bm.cells[1]?.length).toBe(8); // L-tromino perimeter = 8 edges

    // Disconnected arrayMesh -> 2 connected components
    const mDisconn = arrayMesh([
      [1, 0, 1],
      [0, 0, 0],
    ]);
    const comps = connectedMeshComponents(mDisconn);
    expect(comps.length).toBe(2);

    const dims = dimensionalMeshComponents(m2);
    expect(dims.length).toBe(1);
    expect(dims[0].regionDimension).toBe(2);

    // 1-D and 3-D arrayMesh
    const m1 = arrayMesh([true, false, true]);
    expect(m1.cells[1]?.length).toBe(2);
    const m3 = arrayMesh([[[1]]]);
    expect(m3.cells[3]?.length).toBe(1);
    expect(m3.measure()).toBeCloseTo(1, 12);
  });

  it('discretizeRegion, boundaryDiscretizeRegion, concaveHullMesh, findMeshDefects, gradientFittedMesh', () => {
    const dAnn = discretizeRegion(annulus([0, 0], [1, 2]), { resolution: 64 });
    expect(dAnn.measure()).toBeCloseTo(3 * Math.PI, 1);

    const dSeg = discretizeRegion(diskSegment([0, 0], 2, [0, (3 * Math.PI) / 4]), {
      resolution: 64,
    });
    expect(dSeg.measure()).toBeCloseTo(ref.regions.diskSegmentCircleArea, 1);

    const bCube = boundaryDiscretizeRegion(cuboid([0, 0, 0], [2, 3, 4]));
    expect(boundaryMeshRegionQ(bCube)).toBe(true);
    expect(eulerCharacteristic(bCube)).toBe(2);

    const pts: [number, number][] = [];
    for (let i = 0; i < 16; i++) {
      const th = (2 * Math.PI * i) / 16;
      pts.push([Math.cos(th), Math.sin(th)]);
    }
    pts.push([0, 0]);
    const chm = concaveHullMesh(pts);
    expect((chm.cells[2] ?? []).length).toBeGreaterThan(0);

    const defects = findMeshDefects(bCube);
    expect(defects.isolatedVertices).toEqual([]);
    expect(defects.duplicateVertices).toEqual([]);
    expect(defects.boundaryEdges).toEqual([]);
    expect(defects.overconnectedEdges).toEqual([]);
    expect(defects.degenerateCells).toEqual([]);
    expect(defects.inconsistentOrientation).toEqual([]);
    expect(defects.duplicateCells).toEqual([]);

    // GradientFittedMesh from a 3-D unit sphere point cloud + 2-D circle contour
    const spherePts: [number, number, number][] = [
      [0, 0, 1],
      [0, 0, -1],
    ];
    for (let i = 0; i < 8; i++) {
      const th = (2 * Math.PI * i) / 8;
      spherePts.push([Math.cos(th), Math.sin(th), 0]);
      spherePts.push([0.7 * Math.cos(th + 0.2), 0.7 * Math.sin(th + 0.2), 0.7]);
      spherePts.push([0.7 * Math.cos(th + 0.2), 0.7 * Math.sin(th + 0.2), -0.7]);
    }
    const fitted3 = gradientFittedMesh(spherePts);
    expect((fitted3.cells[2] ?? []).length).toBeGreaterThan(0);
    const fitted2 = gradientFittedMesh(pts.slice(0, 16));
    expect((fitted2.cells[1] ?? []).length).toBe(16);
  });

  it('convexPolyhedronQ, canonicalizePolyhedron, dualPolyhedron, augmentedPolyhedron, beveledPolyhedron, innerPolyhedron', () => {
    expect(convexPolyhedronQ(UNIT_CUBE)).toBe(true);
    const canonCube = canonicalizePolyhedron(UNIT_CUBE);
    expect(canonCube.measure()).toBeCloseTo(8, 12);
    expect(eulerCharacteristic(canonCube)).toBe(2);

    // Dual of cube [-1, 1]^3 is regular octahedron with 6 vertices and 8 triangular faces
    const dual = dualPolyhedron(UNIT_CUBE);
    expect(dual.vertices.length).toBe(6);
    expect(dual.faces.length).toBe(8);
    expect(eulerCharacteristic(dual)).toBe(2);
    expect(convexPolyhedronQ(dual)).toBe(true);

    // Augmented cube replaces 6 square faces with 6*4 = 24 triangles and adds 6 apices -> 14 vertices
    const aug = augmentedPolyhedron(UNIT_CUBE, 0.5);
    expect(aug.vertices.length).toBe(14);
    expect(aug.faces.length).toBe(24);
    expect(aug.measure()).toBeGreaterThan(8);
    expect(eulerCharacteristic(aug)).toBe(2);

    // Beveled cube truncates vertices/edges, preserves Euler characteristic = 2 and convexity
    const bev = beveledPolyhedron(UNIT_CUBE, 0.2);
    expect(bev.vertices.length).toBeGreaterThan(8);
    expect(bev.faces.length).toBeGreaterThan(6);
    expect(eulerCharacteristic(bev)).toBe(2);
    expect(bev.measure()).toBeGreaterThan(0);
    expect(bev.measure()).toBeLessThan(8);

    // InnerPolyhedron (kernel) of a convex cube equals the cube itself (volume 8)
    const kernel = innerPolyhedron(UNIT_CUBE);
    expect(kernel.measure()).toBeCloseTo(8, 10);
  });
});

describe('Parity #1656: Fractals and curve reconstruction (4 rows)', () => {
  it('cantorMesh, hilbertCurve, kochCurve, and findCurvePath match exact geometry', () => {
    const c1 = cantorMesh(3, 1);
    expect(c1.cells[1]?.length).toBe(8);
    expect(c1.measure()).toBeCloseTo(ref.fractals.cantor1DMeasure3, 12);

    const c2 = cantorMesh(2, 2);
    expect(c2.cells[2]?.length).toBe(16);
    expect(c2.measure()).toBeCloseTo(ref.fractals.cantor2DMeasure2, 12);

    const h2 = hilbertCurve(3, 2);
    expect(h2.length).toBe(64);
    // Every consecutive step in a 2-D Hilbert curve has constant Manhattan step 1 / (2^n - 1)
    const step2 = 1 / (8 - 1);
    for (let i = 1; i < h2.length; i++) {
      const dist = Math.hypot(h2[i][0] - h2[i - 1][0], h2[i][1] - h2[i - 1][1]);
      expect(dist).toBeCloseTo(step2, 12);
    }

    const h3 = hilbertCurve(2, 3);
    expect(h3.length).toBe(64);
    const step3 = 1 / (4 - 1);
    for (let i = 1; i < h3.length; i++) {
      const dist = Math.hypot(
        h3[i][0] - h3[i - 1][0],
        h3[i][1] - h3[i - 1][1],
        h3[i][2] - h3[i - 1][2]
      );
      expect(dist).toBeCloseTo(step3, 12);
    }

    const k3 = kochCurve(3);
    expect(k3.length).toBe(Math.pow(4, 3) + 1);
    let len = 0;
    for (let i = 1; i < k3.length; i++) {
      len += Math.hypot(k3[i][0] - k3[i - 1][0], k3[i][1] - k3[i - 1][1]);
    }
    expect(len).toBeCloseTo(ref.fractals.kochLength3, 12);

    // Shuffled points on a circle reconstructed into one ordered path
    const circlePts: [number, number][] = [];
    for (let i = 0; i < 12; i++) {
      const th = (2 * Math.PI * i) / 12;
      circlePts.push([Math.cos(th), Math.sin(th)]);
    }
    const shuffled = [3, 9, 0, 6, 1, 11, 5, 8, 2, 10, 4, 7].map((idx) => circlePts[idx]);
    const paths = findCurvePath(shuffled);
    expect(paths.length).toBe(1);
    expect(paths[0].length).toBe(12);
  });
});

describe('Parity #1656: Distances, warping, distance transform, morphology, filter (12 rows)', () => {
  it('binaryDistance, damerauLevenshteinDistance, diceDissimilarity, jaccardDissimilarity, featureDistance', () => {
    expect(binaryDistance(1, 1)).toBe(0);
    expect(binaryDistance(1, 2)).toBe(1);
    expect(binaryDistance([1, 2], [1, 2])).toBe(0);
    expect(binaryDistance([1, 2], [1, 3])).toBe(1);

    expect(damerauLevenshteinDistance('kitten', 'sitting')).toBe(3);
    expect(damerauLevenshteinDistance('ca', 'abc')).toBe(2); // unrestricted Lowrance-Wagner!
    expect(damerauLevenshteinDistance('ab', 'ba')).toBe(1);
    expect(damerauLevenshteinDistance('', 'abc')).toBe(3);

    expect(diceDissimilarity(ref.distances.b1, ref.distances.b2)).toBeCloseTo(
      ref.distances.dice,
      12
    );
    expect(jaccardDissimilarity(ref.distances.b1, ref.distances.b2)).toBeCloseTo(
      ref.distances.jaccard,
      12
    );

    expect(featureDistance([0, 0], [3, 4])).toBeCloseTo(5, 12);
    expect(featureDistance([0, 0], [3, 4], { distanceFunction: 'manhattan' })).toBeCloseTo(7, 12);
    expect(featureDistance([0, 0], [3, 4], { distanceFunction: 'chebyshev' })).toBeCloseTo(4, 12);
    expect(featureDistance('abc', 'abc')).toBe(0);
    expect(Number.isNaN(featureDistance([1, NaN], [1, 2]))).toBe(true);
  });

  it('canonicalWarpingDistance matches NumPy CTW (CCA + DTW) reference including cross-dim and affine invariance', () => {
    expect(
      canonicalWarpingDistance(ref.distances.ctwScaled.s1, ref.distances.ctwScaled.s2)
    ).toBeCloseTo(ref.distances.ctwScaled.dist, 8);
    expect(
      canonicalWarpingDistance(ref.distances.ctwScaled.s1, ref.distances.ctwScaled.s2)
    ).toBeLessThan(1e-6);

    expect(
      canonicalWarpingDistance(ref.distances.ctwGeneral.s1, ref.distances.ctwGeneral.s2)
    ).toBeCloseTo(ref.distances.ctwGeneral.dist, 8);

    expect(
      canonicalWarpingDistance(ref.distances.ctwCrossDim.s1, ref.distances.ctwCrossDim.s2)
    ).toBeCloseTo(ref.distances.ctwCrossDim.dist, 8);

    expect(canonicalWarpingDistance([], [])).toBe(0);
    expect(Number.isNaN(canonicalWarpingDistance([1, NaN], [1, 2]))).toBe(true);
    expect(() => canonicalWarpingDistance([], [1, 2])).toThrow(RangeError);
  });

  it('distanceTransform matches SciPy ndimage EDT / Manhattan / Chessboard', () => {
    const edt = distanceTransform(ref.distances.grid2d, 'euclidean');
    const manh = distanceTransform(ref.distances.grid2d, 'manhattan');
    const cheb = distanceTransform(ref.distances.grid2d, 'chessboard');

    for (let r = 0; r < ref.distances.grid2d.length; r++) {
      for (let c = 0; c < ref.distances.grid2d[0].length; c++) {
        expect(edt[r][c]).toBeCloseTo(ref.distances.dtEdt[r][c], 12);
        expect(manh[r][c]).toBeCloseTo(ref.distances.dtManhattan[r][c], 12);
        expect(cheb[r][c]).toBeCloseTo(ref.distances.dtChessboard[r][c], 12);
      }
    }
  });

  it('geodesicDilation, geodesicErosion, geodesicOpening, geodesicClosing, and geometricMeanFilter match reference', () => {
    const dil8 = geodesicDilation(ref.distances.marker2d, ref.distances.mask2d, {
      cornerNeighbors: true,
    });
    const dil4 = geodesicDilation(ref.distances.marker2d, ref.distances.mask2d, {
      cornerNeighbors: false,
    });
    const ero8 = geodesicErosion(ref.distances.eroMarker2d, ref.distances.mask2d, {
      cornerNeighbors: true,
    });

    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        expect(dil8[r][c]).toBeCloseTo(ref.distances.geoDil8[r][c], 12);
        expect(dil4[r][c]).toBeCloseTo(ref.distances.geoDil4[r][c], 12);
        expect(ero8[r][c]).toBeCloseTo(ref.distances.geoEro8[r][c], 12);
      }
    }

    // Opening <= original <= Closing (exact lattice ordering of morphological filters)
    const opened = geodesicOpening(ref.distances.mask2d, 1);
    const closed = geodesicClosing(ref.distances.mask2d, 1);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        expect(opened[r][c]).toBeLessThanOrEqual(ref.distances.mask2d[r][c] + 1e-12);
        expect(closed[r][c]).toBeGreaterThanOrEqual(ref.distances.mask2d[r][c] - 1e-12);
      }
    }

    const gm1 = geometricMeanFilter(ref.distances.gm1dIn, 1);
    for (let i = 0; i < gm1.length; i++) {
      expect(gm1[i]).toBeCloseTo(ref.distances.gm1dOut[i], 12);
    }
    const gm2 = geometricMeanFilter(ref.distances.gm2dIn, 1);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        expect(gm2[r][c]).toBeCloseTo(ref.distances.gm2dOut[r][c], 12);
      }
    }
  });
});

describe('Parity #1656: Geodesy and astronomy (11 rows)', () => {
  it('geoPosition, latitude, longitude, latitudeLongitude, geoBounds, geoBoundingBox', () => {
    const nyc = geoPosition(ref.geodesyAstro.nyc[0], ref.geodesyAstro.nyc[1]);
    const lon = geoPosition(ref.geodesyAstro.london[0], ref.geodesyAstro.london[1]);
    expect(latitude(nyc)).toBeCloseTo(ref.geodesyAstro.nyc[0], 12);
    expect(longitude(nyc)).toBeCloseTo(ref.geodesyAstro.nyc[1], 12);
    expect(latitudeLongitude(nyc)).toEqual(ref.geodesyAstro.nyc);
    expect(latitude([nyc, lon])).toEqual([ref.geodesyAstro.nyc[0], ref.geodesyAstro.london[0]]);
    expect(longitude([nyc, lon])).toEqual([ref.geodesyAstro.nyc[1], ref.geodesyAstro.london[1]]);

    const bounds = geoBounds([nyc, lon]);
    expect(bounds[0]).toEqual([ref.geodesyAstro.nyc[0], ref.geodesyAstro.london[0]]);
    expect(bounds[1]).toEqual([ref.geodesyAstro.nyc[1], ref.geodesyAstro.london[1]]);

    const bbox = geoBoundingBox([nyc, lon]);
    expect(bbox.sw.latitude).toBeCloseTo(ref.geodesyAstro.nyc[0], 12);
    expect(bbox.ne.latitude).toBeCloseTo(ref.geodesyAstro.london[0], 12);

    expect(() => geoPosition(95, 0)).toThrow(RangeError);
    expect(() => geoPosition(NaN, 0)).toThrow(RangeError);
  });

  it('geoDirection, geoDisplacement, and geoDestination match 50-digit mpmath WGS-84 Vincenty', () => {
    const nyc = geoPosition(ref.geodesyAstro.nyc[0], ref.geodesyAstro.nyc[1]);
    const lon = geoPosition(ref.geodesyAstro.london[0], ref.geodesyAstro.london[1]);
    const tok = geoPosition(ref.geodesyAstro.tokyo[0], ref.geodesyAstro.tokyo[1]);
    const syd = geoPosition(ref.geodesyAstro.sydney[0], ref.geodesyAstro.sydney[1]);

    const dispNL = geoDisplacement(nyc, lon);
    expect(dispNL.distance).toBeCloseTo(ref.geodesyAstro.nycToLondon.distance, 3);
    expect(dispNL.bearing).toBeCloseTo(ref.geodesyAstro.nycToLondon.bearing, 8);
    expect(geoDirection(nyc, lon)).toBeCloseTo(ref.geodesyAstro.nycToLondon.bearing, 8);

    const dispTS = geoDisplacement(tok, syd);
    expect(dispTS.distance).toBeCloseTo(ref.geodesyAstro.tokyoToSydney.distance, 3);
    expect(dispTS.bearing).toBeCloseTo(ref.geodesyAstro.tokyoToSydney.bearing, 8);

    const destNL = geoDestination(nyc, dispNL);
    expect(destNL.latitude).toBeCloseTo(ref.geodesyAstro.destNycToLondon.latitude, 7);
    expect(destNL.longitude).toBeCloseTo(ref.geodesyAstro.destNycToLondon.longitude, 7);

    const destEq = geoDestination([0, 0], geoDisplacement(1_000_000, 90));
    expect(destEq.latitude).toBeCloseTo(ref.geodesyAstro.destEquator1000kmEast.latitude, 9);
    expect(destEq.longitude).toBeCloseTo(ref.geodesyAstro.destEquator1000kmEast.longitude, 8);

    // Spherical model option also works cleanly
    const dispSphere = geoDisplacement(nyc, lon, { model: 'sphere' });
    expect(dispSphere.distance).toBeGreaterThan(5_500_000);
    expect(dispSphere.distance).toBeLessThan(5_650_000);
  });

  it('astroPosition and astroAngularSeparation match 50-digit mpmath ICRS/Galactic separation', () => {
    const sirius = astroPosition(ref.geodesyAstro.sirius[0], ref.geodesyAstro.sirius[1], {
      frame: 'ICRS',
    });
    const betel = astroPosition(ref.geodesyAstro.betelgeuse[0], ref.geodesyAstro.betelgeuse[1], {
      frame: 'ICRS',
    });
    const sepDeg = astroAngularSeparation(sirius, betel);
    expect(sepDeg).toBeCloseTo(ref.geodesyAstro.sepSiriusBetelgeuseDeg, 10);

    // Galactic frame round-trip invariants
    const siriusGal = astroPosition(sirius, { frame: 'galactic' });
    const betelGal = astroPosition(betel, { frame: 'galactic' });
    expect(astroAngularSeparation(siriusGal, betelGal)).toBeCloseTo(sepDeg, 9);
    expect(astroAngularSeparation(sirius, betelGal)).toBeCloseTo(sepDeg, 9);

    // Same point has zero separation; antipodal points have 180° separation
    expect(astroAngularSeparation(sirius, sirius)).toBeCloseTo(0, 12);
    expect(astroAngularSeparation(astroPosition(0, 90), astroPosition(0, -90))).toBeCloseTo(
      180,
      12
    );
  });
});
