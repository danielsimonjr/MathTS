import { describe, it, expect } from 'vitest';
import ref from './parity-1658-oracle/parity-1658-ref.json';
import {
  smoothMesh,
  sokalSneathDissimilarity,
  solidRegionQ,
  spatialBoundaryCorrection,
  spatialObservationRegionQ,
  spatialPointSelect,
  sphere,
  sphericalShell,
  squaredEuclideanDistance,
  sssTriangle,
  subdivisionRegion,
  tetrahedron,
  torus,
  transformationFunction,
  transformationMatrix,
  travelDistance,
  travelTime,
  triangleCenter,
  triangulateMesh,
  truncatedPolyhedron,
  tube,
  unconstrainedParameters,
  uniformPolyhedron,
  windingCount,
  windingPolygon,
  yuleDissimilarity,
  type UniformPolyhedronName,
} from '../src/index.js';

describe('Parity #1658: Primitives, triangles, winding, and region predicates (11 rows)', () => {
  it('sphere, sphericalShell, tetrahedron, torus, and tube match exact mpmath measures and containment', () => {
    const s3 = sphere([1, -2, 3], 3);
    expect(s3.measure()).toBeCloseTo(ref.primitives.sphere3dR3Area, 12);
    expect(s3.contains([4, -2, 3])).toBe(true);
    expect(s3.contains([1, -2, 3])).toBe(false);
    expect(solidRegionQ(s3)).toBe(false);
    expect(spatialObservationRegionQ(s3)).toBe(false);

    const s4 = sphere([0, 0, 0, 0], 2);
    expect(s4.measure()).toBeCloseTo(ref.primitives.sphere4dR2Area, 12);

    const sh3 = sphericalShell([0, 0, 0], [1, 2]);
    expect(sh3.measure()).toBeCloseTo(ref.primitives.shell3d12Vol, 12);
    expect(sh3.contains([1.5, 0, 0])).toBe(true);
    expect(sh3.contains([0.5, 0, 0])).toBe(false);
    expect(solidRegionQ(sh3)).toBe(true);
    expect(spatialObservationRegionQ(sh3)).toBe(true);

    const sh2 = sphericalShell([0, 0], [1, 3]);
    expect(sh2.measure()).toBeCloseTo(ref.primitives.shell2d13Area, 12);
    expect(solidRegionQ(sh2)).toBe(false);
    expect(spatialObservationRegionQ(sh2)).toBe(true);

    const tet = tetrahedron();
    expect(tet.measure()).toBeCloseTo(ref.primitives.tetUnitVol, 12);
    expect(tet.contains([0, 0, 0])).toBe(true);
    expect(tet.contains([2, 2, 2])).toBe(false);
    expect(solidRegionQ(tet)).toBe(true);
    expect(spatialObservationRegionQ(tet)).toBe(true);

    const torDef = torus();
    expect(torDef.measure()).toBeCloseTo(ref.primitives.torusDefaultArea, 12);
    expect(torDef.contains([1, 0, 0])).toBe(true);
    expect(torDef.contains([0.75, 0, 0])).toBe(false);
    expect(solidRegionQ(torDef)).toBe(false);

    const torCustom = torus([0, 0, 0], [2, 5]);
    expect(torCustom.measure()).toBeCloseTo(ref.primitives.torus25Area, 12);

    const tb = tube(
      [
        [0, 0, 0],
        [10, 0, 0],
      ],
      2
    );
    expect(tb.measure()).toBeCloseTo(ref.primitives.tubeSegVol, 12);
    expect(tb.contains([5, 1.5, 0])).toBe(true);
    expect(tb.contains([5, 2.5, 0])).toBe(false);
    expect(solidRegionQ(tb)).toBe(true);
    expect(spatialObservationRegionQ(tb)).toBe(true);

    expect(solidRegionQ(null)).toBe(false);
    expect(spatialObservationRegionQ(42)).toBe(false);
    expect(() => sphere([0, 0, 0], -1)).toThrow(RangeError);
    expect(() => sphericalShell([0, 0, 0], [3, 1])).toThrow(RangeError);
    expect(() => tube([[0, 0, 0]], 1)).toThrow(RangeError);
  });

  it('sssTriangle and triangleCenter match SymPy exact geometry', () => {
    const tri = sssTriangle(5, 6, 7);
    expect(tri.measure()).toBeCloseTo(ref.triangles.sss567.area, 12);
    expect(tri.perimeter).toBe(18);
    for (let i = 0; i < 3; i++) {
      expect(tri.angles[i]).toBeCloseTo(ref.triangles.sss567.angles[i], 12);
    }
    expect(spatialObservationRegionQ(tri)).toBe(true);
    expect(() => sssTriangle(1, 2, 5)).toThrow(RangeError);
    expect(() => sssTriangle(-1, 2, 2)).toThrow(RangeError);

    const pts = ref.triangles.centerTri;
    const expected = ref.triangles.centers;
    const names = [
      'Centroid',
      'Circumcenter',
      'Incenter',
      'Orthocenter',
      'NinePointCenter',
      'SymmedianPoint',
      'SpiekerCenter',
      'GergonnePoint',
      'NagelPoint',
    ] as const;
    for (const nm of names) {
      const c = triangleCenter(pts, nm);
      expect(c[0]).toBeCloseTo(expected[nm][0], 11);
      expect(c[1]).toBeCloseTo(expected[nm][1], 11);
    }
    // Default is Centroid
    const defC = triangleCenter(pts);
    expect(defC[0]).toBeCloseTo(expected.Centroid[0], 12);
    expect(defC[1]).toBeCloseTo(expected.Centroid[1], 12);

    // Vertex-indexed centers: Excenter, Midpoint, Foot, AngleBisectingCevianEndpoint
    const ex0 = triangleCenter(pts, ['Excenter', 0]);
    expect(ex0[0]).toBeCloseTo(expected.Excenter0[0], 11);
    expect(ex0[1]).toBeCloseTo(expected.Excenter0[1], 11);

    const mid0 = triangleCenter(pts, ['Midpoint', 0]);
    expect(mid0[0]).toBeCloseTo(4, 12);
    expect(mid0[1]).toBeCloseTo(2.5, 12);

    const foot2 = triangleCenter(pts, ['Foot', 2]);
    expect(foot2[0]).toBeCloseTo(2, 12);
    expect(foot2[1]).toBeCloseTo(0, 12);

    // Fermat point and Mittenpunkt return finite 2-D points inside the acute triangle
    const fp = triangleCenter(pts, 'FermatPoint');
    const mpPt = triangleCenter(pts, 'Mittenpunkt');
    expect(Number.isFinite(fp[0]) && Number.isFinite(fp[1])).toBe(true);
    expect(Number.isFinite(mpPt[0]) && Number.isFinite(mpPt[1])).toBe(true);
  });

  it('windingCount and windingPolygon compute exact winding numbers and pentagram areas', () => {
    const pent = ref.winding.pentagramVerts;
    expect(windingCount(pent, [0, 0])).toBe(2);
    expect(windingCount(pent.slice().reverse(), [0, 0])).toBe(-2);
    expect(windingCount(pent, [5, 5])).toBe(0);

    const wpNonzero = windingPolygon(pent, 'NonzeroRule');
    const wpEvenOdd = windingPolygon(pent, 'EvenOddRule');
    const wpDouble = windingPolygon(pent, 'PositiveEvenRule');
    const wpNeg = windingPolygon(pent, 'NegativeRule');

    expect(wpNonzero.contains([0, 0])).toBe(true);
    expect(wpEvenOdd.contains([0, 0])).toBe(false);
    expect(wpDouble.contains([0, 0])).toBe(true);
    expect(wpNeg.contains([0, 0])).toBe(false);

    expect(wpNonzero.measure()).toBeCloseTo(ref.winding.nonzeroArea, 10);
    expect(wpEvenOdd.measure()).toBeCloseTo(ref.winding.outerTipsArea, 10);
    expect(wpDouble.measure()).toBeCloseTo(ref.winding.innerPentArea, 10);
    expect(wpNeg.measure()).toBeCloseTo(0, 12);
  });
});

describe('Parity #1658: UniformPolyhedron, TruncatedPolyhedron, SmoothMesh, TriangulateMesh, SubdivisionRegion (5 rows)', () => {
  it('uniformPolyhedron matches exact unit-edge volumes, edge lengths, and Euler V-E+F=2 across all 13 solids', () => {
    const names = Object.keys(ref.uniformPolyhedra) as UniformPolyhedronName[];
    for (const nm of names) {
      const poly = uniformPolyhedron(nm);
      expect(poly.measure()).toBeCloseTo(ref.uniformPolyhedra[nm], 10);
      expect(solidRegionQ(poly)).toBe(true);
      // Verify every edge has exact unit length 1
      const edgeSet = new Set<string>();
      for (const f of poly.faces) {
        for (let i = 0; i < f.length; i++) {
          const u = f[i];
          const v = f[(i + 1) % f.length];
          const k = u < v ? `${u},${v}` : `${v},${u}`;
          edgeSet.add(k);
          const d = Math.hypot(
            poly.vertices[u][0] - poly.vertices[v][0],
            poly.vertices[u][1] - poly.vertices[v][1],
            poly.vertices[u][2] - poly.vertices[v][2]
          );
          expect(d).toBeCloseTo(1, 10);
        }
      }
      // Euler characteristic V - E + F = 2
      expect(poly.vertices.length - edgeSet.size + poly.faces.length).toBe(2);
    }

    // Schläfli symbol support + scale/center options
    const cube2 = uniformPolyhedron([4, 3], { scale: 2, center: [10, 0, 0] });
    expect(cube2.measure()).toBeCloseTo(8, 12);
    expect(cube2.contains([10.5, 0, 0])).toBe(true);
    expect(() => uniformPolyhedron([7, 7])).toThrow(RangeError);
  });

  it('truncatedPolyhedron rectifies cube at ratio=0.5 into cuboctahedron and truncates cleanly at 1/3', () => {
    const cube = uniformPolyhedron('Cube');
    const rect = truncatedPolyhedron(cube, 0.5);
    expect(rect.vertices.length).toBe(12);
    expect(rect.faces.length).toBe(14);
    expect(rect.measure()).toBeCloseTo(5 / 6, 12); // cube vol 1 minus 8 corner tets of vol (1/6)*(1/2)^3 = 1/48 each -> 1 - 1/6 = 5/6!

    const trunc = truncatedPolyhedron(cube, 1 / 3);
    expect(trunc.vertices.length).toBe(24);
    expect(trunc.faces.length).toBe(14);
    expect(trunc.measure()).toBeCloseTo(1 - 8 * ((1 / 6) * Math.pow(1 / 3, 3)), 12);

    expect(() => truncatedPolyhedron(cube, 0)).toThrow(RangeError);
    expect(() => truncatedPolyhedron(cube, 0.6)).toThrow(RangeError);
  });

  it('smoothMesh, triangulateMesh, and subdivisionRegion (Chaikin, Loop, CatmullClark)', () => {
    // SmoothMesh exact hand-verified 1-step Laplacian with fixed boundary
    const patch = {
      vertices: [
        [0, 0],
        [2, 0],
        [2, 2],
        [0, 2],
        [1.4, 0.8],
      ],
      cells: {
        2: [
          [0, 1, 4],
          [1, 2, 4],
          [2, 3, 4],
          [3, 0, 4],
        ],
      },
    };
    const smoothed = smoothMesh(patch, { iterations: 1, lambda: 0.5, fixBoundary: true });
    expect(smoothed.vertices[4][0]).toBeCloseTo(ref.smoothCenterExpected[0], 12);
    expect(smoothed.vertices[4][1]).toBeCloseTo(ref.smoothCenterExpected[1], 12);
    expect(smoothed.vertices[0]).toEqual([0, 0]);

    // Taubin smoothing runs cleanly without NaN
    const taubin = smoothMesh(uniformPolyhedron('Cube'), { iterations: 2, method: 'taubin' });
    expect(taubin.vertices.length).toBe(8);

    // TriangulateMesh on L-shaped non-convex polygon, point cloud, and cube
    const lPoly = [
      [0, 0],
      [2, 0],
      [2, 1],
      [1, 1],
      [1, 2],
      [0, 2],
    ];
    const tPoly = triangulateMesh(lPoly);
    expect(tPoly.cells[2]?.length).toBe(4);
    expect(tPoly.measure()).toBeCloseTo(3, 12);

    const tRefined = triangulateMesh(lPoly, { maxCellMeasure: 0.25 });
    expect(tRefined.cells[2]?.length ?? 0).toBeGreaterThan(4);
    expect(tRefined.measure()).toBeCloseTo(3, 12);

    const tPts = triangulateMesh(
      [
        [0, 0],
        [2, 0],
        [2, 2],
        [0, 2],
        [1, 1],
      ],
      { fromPoints: true }
    );
    expect(tPts.measure()).toBeCloseTo(4, 12);

    const tCube = triangulateMesh(uniformPolyhedron('Cube'));
    expect(tCube.cells[2]?.length).toBe(12); // 6 quads -> 12 triangles

    // SubdivisionRegion: Chaikin (2-D curve), Loop (3-D triangle mesh), CatmullClark (3-D quad cube)
    const sqLoop = {
      vertices: [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
      cells: {
        1: [
          [0, 1],
          [1, 2],
          [2, 3],
          [3, 0],
        ],
      },
    };
    const subChaikin = subdivisionRegion(sqLoop, 2, 'Chaikin');
    expect(subChaikin.scheme).toBe('Chaikin');
    expect(subChaikin.cells[1]?.length).toBe(16); // 4 * 2^2 = 16 edges

    const subLoop = subdivisionRegion(uniformPolyhedron('Octahedron'), 2, 'Loop');
    expect(subLoop.scheme).toBe('Loop');
    expect(subLoop.cells[2]?.length).toBe(8 * 16); // 8 * 4^2 = 128 triangles

    const subCC = subdivisionRegion(uniformPolyhedron('Cube'), 2, 'CatmullClark');
    expect(subCC.scheme).toBe('CatmullClark');
    expect(subCC.cells[2]?.length).toBe(6 * 16); // 6 * 4^2 = 96 quads
  });
});

describe('Parity #1658: Distances, transforms, spatial queries, unconstrained params, and travel (10 rows)', () => {
  it('squaredEuclideanDistance, sokalSneathDissimilarity, and yuleDissimilarity match SciPy', () => {
    expect(squaredEuclideanDistance(ref.distances.uVec, ref.distances.vVec)).toBeCloseTo(
      ref.distances.sqEuclidean,
      12
    );
    expect(squaredEuclideanDistance(3, 7)).toBe(16);
    expect(Number.isNaN(squaredEuclideanDistance(NaN, 2))).toBe(true);
    expect(Number.isNaN(squaredEuclideanDistance([1, NaN], [1, 2]))).toBe(true);

    expect(sokalSneathDissimilarity(ref.distances.b1, ref.distances.b2)).toBeCloseTo(
      ref.distances.sokalSneath,
      12
    );
    expect(yuleDissimilarity(ref.distances.b1, ref.distances.b2)).toBeCloseTo(
      ref.distances.yule,
      12
    );
    expect(sokalSneathDissimilarity([0, 0], [0, 0])).toBe(0);
    expect(yuleDissimilarity([1, 1], [1, 1])).toBe(0);

    expect(() => squaredEuclideanDistance([1, 2], [1])).toThrow(RangeError);
    expect(() => sokalSneathDissimilarity([1, 2], [1, 0])).toThrow(TypeError);
  });

  it('transformationFunction and transformationMatrix match SymPy exact algebra', () => {
    const tf = transformationFunction(ref.transforms.M3);
    expect(tf.affineQ).toBe(true);
    const out = tf.apply(ref.transforms.pt3);
    expect(out[0]).toBeCloseTo(ref.transforms.img3[0], 12);
    expect(out[1]).toBeCloseTo(ref.transforms.img3[1], 12);
    expect(out[2]).toBeCloseTo(ref.transforms.img3[2], 12);

    const inv = tf.inverse();
    const back = inv.apply(out);
    for (let i = 0; i < 3; i++) {
      expect(back[i]).toBeCloseTo(ref.transforms.pt3[i], 12);
    }

    // Batch apply on array of vectors
    const batch = tf.apply([ref.transforms.pt3, [0, 0, 0]]);
    expect(batch.length).toBe(2);
    expect(batch[1]).toEqual([3, -4, 1]);

    // TransformationMatrix extracts from TF, affine spec, named specs, and linear matrices
    expect(transformationMatrix(tf)).toEqual(ref.transforms.M3);
    const rot90 = transformationMatrix({ type: 'rotation2d', angle: Math.PI / 2 });
    const rotTf = transformationFunction(rot90);
    const pRot = rotTf.apply([3, 4]);
    expect(pRot[0]).toBeCloseTo(-4, 12);
    expect(pRot[1]).toBeCloseTo(3, 12);

    const tr = transformationMatrix({ type: 'translation', vector: [1, 2, 3] });
    expect(tr[0][3]).toBe(1);
    expect(tr[1][3]).toBe(2);
    expect(tr[2][3]).toBe(3);

    const sc = transformationMatrix({ type: 'scaling', factors: [2, 3] });
    expect(sc[0][0]).toBe(2);
    expect(sc[1][1]).toBe(3);
  });

  it('spatialPointSelect, spatialBoundaryCorrection, unconstrainedParameters, travelDistance, travelTime', () => {
    const box = {
      _type: 'Region' as const,
      kind: 'cuboid',
      embeddingDimension: 2,
      regionDimension: 2,
      bounded: true,
      convex: true,
      constant: true,
      contains: (p: readonly number[]): boolean =>
        p[0] >= 0 && p[0] <= 10 && p[1] >= 0 && p[1] <= 10,
      bounds: (): [number, number][] => [
        [0, 10],
        [0, 10],
      ],
      measure: (): number => 100,
    };

    const collection = {
      points: [
        [0.5, 5],
        [5, 5],
        [5.5, 5],
        [15, 5],
      ],
      region: box,
      annotations: [{ kind: 'oak' }, { kind: 'pine' }, { kind: 'oak' }, { kind: 'oak' }],
    };

    const inBox = spatialPointSelect(collection, box);
    expect(inBox.points.length).toBe(3);
    expect(inBox.annotations?.length).toBe(3);

    const onlyOak = spatialPointSelect(collection, { kind: 'oak' });
    expect(onlyOak.points.length).toBe(3);

    // SpatialBoundaryCorrection: BorderMargin excludes [0.5, 5] at radius 1.0, retains [5, 5] & [5.5, 5]
    const bcMargin = spatialBoundaryCorrection(inBox.points, box, 1.0, 'BorderMargin');
    expect(bcMargin.retainedIndices).toEqual([1, 2]);
    expect(bcMargin.effectiveCount).toBe(2);

    const bcTrans = spatialBoundaryCorrection(inBox.points, box, 1.0, 'Translation');
    expect(Array.isArray(bcTrans.weights[1])).toBe(true);
    if (Array.isArray(bcTrans.weights[1])) {
      // dx = 0.5, dy = 0 in 10x10 box -> translation weight = (10 / 9.5) * (10 / 10)
      expect(bcTrans.weights[1][2]).toBeCloseTo(10 / 9.5, 12);
    }

    const bcRipley = spatialBoundaryCorrection(inBox.points, box, 1.0, 'Ripley');
    expect(bcRipley.effectiveCount).toBeGreaterThanOrEqual(2);

    // UnconstrainedParameters
    const up = unconstrainedParameters(['x', 'y', 'x'], {
      initialValues: { x: 1 },
      bounds: { x: [-5, 5] },
    });
    expect(up.parameters).toEqual(['x', 'y']);
    expect(up.has('x')).toBe(true);
    expect(up.has('z')).toBe(false);
    expect(up.partition(['x', 'a', 'y', 'b'])).toEqual({
      unconstrained: ['x', 'y'],
      constrained: ['a', 'b'],
    });

    // TravelDistance & TravelTime vs 50-digit mpmath WGS-84 Vincenty
    const d1 = travelDistance([ref.travel.nyc, ref.travel.bos]);
    expect(d1).toBeCloseTo(ref.travel.nycToBosKm, 4);

    const d2 = travelDistance([ref.travel.dc, ref.travel.nyc, ref.travel.bos]);
    expect(d2).toBeCloseTo(ref.travel.dcNycBosKm, 4);

    const dDrivingMi = travelDistance([ref.travel.nyc, ref.travel.bos], {
      mode: 'driving',
      units: 'mi',
    });
    expect(dDrivingMi).toBeCloseTo((ref.travel.nycToBosKm * 1.2) / 1.609344, 4);

    const dEuclid = travelDistance(
      [
        [0, 0],
        [3, 4],
        [3, 10],
      ],
      { mode: 'euclidean' }
    );
    expect(dEuclid).toBeCloseTo(11, 12);

    const tHrs = travelTime([ref.travel.nyc, ref.travel.bos], {
      mode: 'driving',
      speedKmh: 100,
      units: 'h',
    });
    expect(tHrs).toBeCloseTo((ref.travel.nycToBosKm * 1.2) / 100, 5);

    expect(() => travelDistance([ref.travel.nyc])).toThrow(RangeError);
    expect(() => travelTime([ref.travel.nyc, ref.travel.bos], { speedKmh: 0 })).toThrow(RangeError);
  });
});
