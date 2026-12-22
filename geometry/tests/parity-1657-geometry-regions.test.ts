import { describe, expect, it } from 'vitest';
import ref from './parity-1657-oracle/parity-1657-ref.json' with { type: 'json' };
import {
  RigidTransform,
  RotationSpline,
  maxCellMeasure,
  mengerMesh,
  meshCellCentroid,
  meshCellCount,
  meshCellHighlight,
  meshCellIndex,
  meshCellLabel,
  meshCellMarker,
  meshCellMeasure,
  meshCellQuality,
  meshCellShapeFunction,
  meshCellStyle,
  meshCells,
  meshCoordinates,
  meshPrimitives,
  meshQualityGoal,
  meshRefinementFunction,
  meshRegionQ,
  midpoint,
  momentOfInertia,
  nearestFunction,
  nearestMeshCells,
  needlemanWunschSimilarity,
  negativelyOrientedPoints,
  normalizedSquaredEuclideanDistance,
  octahedron,
  outerPolygon,
  outerPolyhedron,
  parallelepiped,
  parallelogram,
  parametricRegion,
  peanoCurve,
  perpendicularBisector,
  pointDensityFunction,
  pointStatisticFunction,
  polygonCoordinates,
  polyhedronCoordinates,
  polyhedronDecomposition,
  polyhedronGenus,
  positivelyOrientedPoints,
  prism,
  pyramid,
  randomPolygon,
  randomPolyhedron,
  reconstructionMesh,
  rectangle,
  reflectionTransform,
  regionBoundary,
  regionBounds,
  regionCongruent,
  regionConvert,
  regionDilation,
  regionDisjoint,
  regionDistanceFunction,
  regionEmbeddingDimension,
  regionEqual,
  regionErosion,
  regionFarthestDistance,
  regionFit,
  regionGaussianCurvature,
  regionHausdorffDistance,
  regionMaxCurvature,
  regionMeanCurvature,
  regionMemberFunction,
  regionMinCurvature,
  regionMoment,
  regionNearestFunction,
  regionProduct,
  regionQ,
  regionResize,
  regionSimilar,
  regionSymmetricDifference,
  regionWithin,
  remesh,
  repairMesh,
  rescalingTransform,
  ripleyRassonRegion,
  rogersTanimotoDissimilarity,
  rollPitchYawAngles,
  russellRaoDissimilarity,
  shearingTransform,
  shellRegion,
  shortestCurveDistance,
  sierpinskiCurve,
  sierpinskiMesh,
  simplePolygonQ,
  simplePolyhedronQ,
  simplifyMesh,
  type P3RegionObject,
} from '../src/index.js';

function expectVecClose(actual: readonly number[], expected: readonly number[], tol = 1e-10): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    expect(Math.abs(actual[i]! - expected[i]!)).toBeLessThanOrEqual(tol);
  }
}

function expectMatClose(
  actual: readonly (readonly number[])[],
  expected: readonly (readonly number[])[],
  tol = 1e-10
): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < expected.length; i++) {
    expectVecClose(actual[i]!, expected[i]!, tol);
  }
}

function expectQuatClose(
  actual: readonly number[],
  expected: readonly number[],
  tol = 1e-10
): void {
  const dot =
    actual[0]! * expected[0]! +
    actual[1]! * expected[1]! +
    actual[2]! * expected[2]! +
    actual[3]! * expected[3]!;
  const sign = dot < 0 ? -1 : 1;
  for (let i = 0; i < 4; i++) {
    expect(Math.abs(sign * actual[i]! - expected[i]!)).toBeLessThanOrEqual(tol);
  }
}

describe('Parity #1657 (FN-GEOM-1-p3): SciPy Rectangle, RigidTransform, RotationSpline & Dissimilarities', () => {
  it('rectangle matches scipy.spatial.Rectangle (1.18.1) to 1e-12', () => {
    const r1 = rectangle([3, 5], [1, 2]);
    const r2 = rectangle([6, 9], [4, 7]);
    expect(r1.mins).toEqual(ref.rectangle.mins);
    expect(r1.maxes).toEqual(ref.rectangle.maxes);
    expect(r1.volume()).toBeCloseTo(ref.rectangle.volume, 12);
    expect(r1.minDistancePoint([0, 6], 2)).toBeCloseTo(ref.rectangle.min_dist_pt_l2, 12);
    expect(r1.min_distance_point([0, 6], 1)).toBeCloseTo(ref.rectangle.min_dist_pt_l1, 12);
    expect(r1.minDistancePoint([0, 6], Infinity)).toBeCloseTo(ref.rectangle.min_dist_pt_linf, 12);
    expect(r1.maxDistancePoint([0, 6], 2)).toBeCloseTo(ref.rectangle.max_dist_pt_l2, 12);
    expect(r1.minDistanceRectangle(r2, 2)).toBeCloseTo(ref.rectangle.min_dist_rect_l2, 12);
    expect(r1.max_distance_rectangle(r2, 2)).toBeCloseTo(ref.rectangle.max_dist_rect_l2, 12);

    const [less, greater] = r1.split(0, 2.25);
    expect(less.volume()).toBeCloseTo(ref.rectangle.split_less_vol, 12);
    expect(greater.volume()).toBeCloseTo(ref.rectangle.split_greater_vol, 12);
    expect(r1.contains([2, 3.5])).toBe(true);
    expect(r1.contains([0, 3.5])).toBe(false);
    expect(rectangle().volume()).toBe(1);
  });

  it('RigidTransform matches scipy.spatial.transform.RigidTransform (1.18.1) across matrix, dual quat, exp coords, compose, inv, apply', () => {
    const tf1 = RigidTransform.fromComponents(ref.rigidTransform.t1, ref.rigidTransform.q1_wxyz);
    const tf2 = RigidTransform.from_components(ref.rigidTransform.t2, ref.rigidTransform.q2_wxyz);

    expectMatClose(tf1.asMatrix(), ref.rigidTransform.as_matrix, 1e-12);
    expectVecClose(
      tf1.asDualQuat({ scalarFirst: false }),
      ref.rigidTransform.as_dual_quat_xyzw,
      1e-12
    );
    expectVecClose(
      tf1.as_dual_quat({ scalarFirst: true }),
      ref.rigidTransform.as_dual_quat_wxyz,
      1e-12
    );
    expectVecClose(tf1.asExpCoords(), ref.rigidTransform.as_exp_coords, 1e-12);

    // Round-trip constructors
    const fromMat = RigidTransform.fromMatrix(ref.rigidTransform.as_matrix);
    expectMatClose(fromMat.asMatrix(), ref.rigidTransform.as_matrix, 1e-12);

    const fromDq = RigidTransform.fromDualQuat(ref.rigidTransform.as_dual_quat_xyzw);
    expectMatClose(fromDq.asMatrix(), ref.rigidTransform.as_matrix, 1e-12);

    const fromDqSf = RigidTransform.from_dual_quat(ref.rigidTransform.as_dual_quat_wxyz, {
      scalarFirst: true,
    });
    expectMatClose(fromDqSf.asMatrix(), ref.rigidTransform.as_matrix, 1e-12);

    const fromExp = RigidTransform.fromExpCoords(ref.rigidTransform.as_exp_coords);
    expectMatClose(fromExp.asMatrix(), ref.rigidTransform.as_matrix, 1e-12);

    // Inverse, composition, apply
    expectMatClose(tf1.inv().asMatrix(), ref.rigidTransform.inv_matrix, 1e-12);
    expectMatClose(tf1.compose(tf2).asMatrix(), ref.rigidTransform.compose_matrix, 1e-12);
    expectVecClose(tf1.apply([1, 2, 3]), ref.rigidTransform.apply_single, 1e-12);
    expectVecClose(tf1.apply([1, 2, 3], true), ref.rigidTransform.apply_single_inv, 1e-12);
    expectMatClose(
      tf1.apply([
        [1, 2, 3],
        [-0.5, 4, -1.25],
      ]),
      ref.rigidTransform.apply_batch,
      1e-12
    );

    const id = RigidTransform.identity();
    expectVecClose(id.apply([4, 5, 6]), [4, 5, 6], 1e-12);
    expectVecClose(RigidTransform.fromTranslation([1, 2, 3]).apply([0, 0, 0]), [1, 2, 3], 1e-12);
    expectVecClose(RigidTransform.fromRotation([1, 0, 0, 0]).translation, [0, 0, 0], 1e-12);
  });

  it('RotationSpline matches scipy.spatial.transform.RotationSpline (1.18.1) for order 0, 1, 2', () => {
    const sp = new RotationSpline(ref.rotationSpline.times, ref.rotationSpline.rotations_wxyz);
    const quats = sp.evaluate(ref.rotationSpline.eval_times, 0);
    const vels = sp.evaluate(ref.rotationSpline.eval_times, 1);
    const accs = sp.evaluate(ref.rotationSpline.eval_times, 2);

    for (let i = 0; i < ref.rotationSpline.eval_times.length; i++) {
      expectQuatClose(quats[i]!, ref.rotationSpline.quats_wxyz[i]!, 1e-8);
      expectVecClose(vels[i]!, ref.rotationSpline.ang_vel[i]!, 1e-8);
      expectVecClose(accs[i]!, ref.rotationSpline.ang_acc[i]!, 1e-8);
    }
    // Single-timestamp overload & 2-knot spline
    expectQuatClose(sp.at(0.5, 0), ref.rotationSpline.quats_wxyz[1]!, 1e-8);
    const sp2 = new RotationSpline(
      [0, 2],
      [
        [1, 0, 0, 0],
        [Math.cos(0.5), 0, 0, Math.sin(0.5)],
      ]
    );
    expectQuatClose(sp2.evaluate(1, 0), [Math.cos(0.25), 0, 0, Math.sin(0.25)], 1e-12);
  });

  it('rollPitchYawAngles, reflectionTransform, rescalingTransform, shearingTransform', () => {
    const rpyFromMat = rollPitchYawAngles(ref.rollPitchYaw.matrix);
    expectVecClose(rpyFromMat, ref.rollPitchYaw.angles_123, 1e-12);
    const rpyFromQuat = rollPitchYawAngles(ref.rollPitchYaw.quat_wxyz);
    expectVecClose(rpyFromQuat, ref.rollPitchYaw.angles_123, 1e-12);
    const rpyCustom = rollPitchYawAngles(ref.rollPitchYaw.matrix, [3, 2, 1]);
    expect(rpyCustom.length).toBe(3);

    const refl = reflectionTransform([1, 0], [2, 0]);
    expectVecClose(refl.apply([5, 3]), [-1, 3], 1e-12);
    expectVecClose(refl.inverse().apply([-1, 3]), [5, 3], 1e-12);

    const resc = rescalingTransform(
      [
        [2, 6],
        [-1, 3],
      ],
      [
        [0, 10],
        [0, 1],
      ]
    );
    expectVecClose(resc.apply([4, 1]), [5, 0.5], 1e-12);
    expectVecClose(resc.compose(resc.inverse()).apply([4, 1]), [4, 1], 1e-12);

    const shear = shearingTransform(Math.PI / 4, [1, 0], [0, 1]);
    expectVecClose(shear.apply([2, 3]), [5, 3], 1e-12);
  });

  it('dissimilarities and Needleman-Wunsch similarity match SciPy / Wolfram exact formulas', () => {
    expect(rogersTanimotoDissimilarity(ref.dissimilarities.bu, ref.dissimilarities.bv)).toBeCloseTo(
      ref.dissimilarities.rogers_tanimoto,
      12
    );
    expect(
      rogersTanimotoDissimilarity(
        ref.dissimilarities.bu,
        ref.dissimilarities.bv,
        ref.dissimilarities.bw
      )
    ).toBeCloseTo(ref.dissimilarities.rogers_tanimoto_weighted, 12);
    expect(russellRaoDissimilarity(ref.dissimilarities.bu, ref.dissimilarities.bv)).toBeCloseTo(
      ref.dissimilarities.russell_rao,
      12
    );
    expect(
      russellRaoDissimilarity(
        ref.dissimilarities.bu,
        ref.dissimilarities.bv,
        ref.dissimilarities.bw
      )
    ).toBeCloseTo(ref.dissimilarities.russell_rao_weighted, 12);
    expect(
      normalizedSquaredEuclideanDistance(ref.dissimilarities.nu, ref.dissimilarities.nv)
    ).toBeCloseTo(ref.dissimilarities.normalized_sq_euclidean, 12);
    expect(normalizedSquaredEuclideanDistance([3, 3, 3], [7, 7, 7])).toBe(0);

    expect(needlemanWunschSimilarity('GCATGCU', 'GATTACA')).toBe(0);
    expect(needlemanWunschSimilarity('ACGT', 'ACGT')).toBe(4);
    expect(
      needlemanWunschSimilarity([1, 2, 3], [1, 4, 3], {
        matchScore: 2,
        mismatchScore: -1,
        gapPenalty: -2,
      })
    ).toBe(3);
  });
});

describe('Parity #1657 (FN-GEOM-1-p3): Mesh Queries, Options, Remesh, Repair, Simplify, Reconstruction & Fractals', () => {
  it('mesh queries and cell descriptors work consistently on a triangulated square', () => {
    const sq = rectangle([0, 0], [2, 2]);
    const mesh = regionConvert(sq, 'Mesh');
    expect(meshRegionQ(mesh)).toBe(true);
    expect(meshRegionQ(sq)).toBe(false);
    expect(meshCoordinates(mesh).length).toBe(4);
    expect(meshCellCount(mesh)).toEqual([4, 5, 2]);
    expect(meshCellCount(mesh, 2)).toBe(2);
    expect(meshCells(mesh, 2).length).toBe(2);
    expect(meshCellIndex(mesh, 2)).toEqual([
      [2, 0],
      [2, 1],
    ]);
    const measures = meshCellMeasure(mesh, 2);
    expect(measures.reduce((a, b) => a + b, 0)).toBeCloseTo(4, 12);
    const centroids = meshCellCentroid(mesh, 2);
    expect(centroids.length).toBe(2);
    const qualities = meshCellQuality(mesh, 2);
    for (const q of qualities) {
      expect(q).toBeGreaterThan(0.5);
      expect(q).toBeLessThanOrEqual(1);
    }
    const prims = meshPrimitives(mesh, 2);
    expect(prims.every((p) => p.type === 'Polygon')).toBe(true);
    const nearest = nearestMeshCells(mesh, [0.1, 0.1], { dimension: 0, count: 1 });
    expect(nearest[0]!.distance).toBeCloseTo(Math.hypot(0.1, 0.1), 12);

    // Mesh option descriptors
    expect(maxCellMeasure(0.25).option).toBe('MaxCellMeasure');
    expect(meshQualityGoal('Maximal').value).toBe('Maximal');
    expect(meshRefinementFunction((_v, m) => m > 0.5).option).toBe('MeshRefinementFunction');
    expect(meshCellHighlight({ 2: 'red' }).option).toBe('MeshCellHighlight');
    expect(meshCellLabel('Index').option).toBe('MeshCellLabel');
    expect(meshCellMarker({ 2: 1 }).option).toBe('MeshCellMarker');
    expect(meshCellShapeFunction(() => null).option).toBe('MeshCellShapeFunction');
    expect(meshCellStyle({ 2: { opacity: 0.5 } }).option).toBe('MeshCellStyle');

    // Remesh, simplify, repair
    const refined = remesh(mesh, {
      maxCellMeasure: maxCellMeasure(0.5),
      qualityGoal: meshQualityGoal('Automatic'),
    });
    expect(meshCellCount(refined, 2)).toBeGreaterThan(2);
    expect(meshCellMeasure(refined, 2).reduce((a, b) => a + b, 0)).toBeCloseTo(4, 10);

    const simplified = simplifyMesh(refined, { ratio: 0.5 });
    expect(meshCellCount(simplified, 2)).toBeLessThan(meshCellCount(refined, 2));

    // Repair mesh with duplicate vertex, degenerate triangle, unreferenced vertex, flipped face
    const dirty = {
      vertices: [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
        [0, 0], // duplicate of 0
        [9, 9], // unreferenced
      ],
      cells: {
        2: [
          [0, 2, 1], // CW flipped
          [4, 2, 3], // uses duplicate vertex 4
          [0, 0, 1], // degenerate
        ],
      },
    };
    const repaired = repairMesh(dirty);
    expect(meshCoordinates(repaired).length).toBe(4);
    expect(meshCellCount(repaired, 2)).toBe(2);
    expect(repaired.measure).toBeCloseTo(1, 12);
  });

  it('reconstructionMesh reconstructs 2-D curves, 2-D surfaces, and 3-D shells', () => {
    const circlePts = Array.from({ length: 16 }, (_, i) => [
      Math.cos((2 * Math.PI * i) / 16),
      Math.sin((2 * Math.PI * i) / 16),
    ]);
    const surf2d = reconstructionMesh(circlePts, { mode: 'surface' });
    expect(meshRegionQ(surf2d)).toBe(true);
    expect(surf2d.measure).toBeGreaterThan(2.9);

    const curve2d = reconstructionMesh(circlePts, { mode: 'curve' });
    expect(meshCellCount(curve2d, 1)).toBe(15);

    const octVerts = octahedron(2).vertices;
    const shell3d = reconstructionMesh(octVerts);
    expect(meshCellCount(shell3d, 2)).toBe(8);
  });

  it('peanoCurve, sierpinskiCurve, sierpinskiMesh, and mengerMesh satisfy exact fractal laws', () => {
    const p2 = peanoCurve(2);
    expect(p2.points.length).toBe(81);
    expect(p2.length).toBeCloseTo(10, 12); // (81 - 1) / (9 - 1) = 10

    const sc2 = sierpinskiCurve(2);
    expect(sc2.closed).toBe(true);
    expect(sc2.points.length).toBe(16);

    const sm2 = sierpinskiMesh(2, 2);
    expect(meshCellCount(sm2, 2)).toBe(9);
    expect(sm2.measure).toBeCloseTo(Math.pow(3 / 4, 2) * (Math.sqrt(3) / 4), 12);

    const sm3 = sierpinskiMesh(1, 3);
    expect(meshCellCount(sm3, 3)).toBe(4);
    expect(sm3.measure).toBeCloseTo(0.5 * (Math.SQRT2 / 12), 12);

    const mm2 = mengerMesh(2, 2);
    expect(meshCellCount(mm2, 2)).toBe(64);
    expect(mm2.measure).toBeCloseTo(Math.pow(8 / 9, 2), 12);

    const mm3 = mengerMesh(1, 3);
    expect(mm3.measure).toBeCloseTo(20 / 27, 12);
  });
});

describe('Parity #1657 (FN-GEOM-1-p3): Primitives, Polyhedra, Orientation & Random Shapes', () => {
  it('parallelogram, parallelepiped, octahedron, prism, pyramid, shellRegion, parametricRegion', () => {
    const pg = parallelogram(
      [1, 2],
      [
        [3, 0],
        [1, 4],
      ]
    );
    expect(pg.measure).toBeCloseTo(12, 12);
    expect(pg.contains([2.5, 4])).toBe(true);
    expect(pg.contains([0, 0])).toBe(false);

    const pp = parallelepiped(
      [0, 0, 0],
      [
        [1, 2, 0],
        [0, 3, 1],
        [2, 0, 4],
      ]
    );
    expect(pp.measure).toBeCloseTo(ref.symbolic.parallelepiped_vol, 12);
    expect(pp.contains([1.5, 2.5, 2.5])).toBe(true);

    const oct = octahedron(2);
    expect(oct.measure).toBeCloseTo(ref.symbolic.octahedron_edge2_vol, 12);
    expect(oct.contains([0, 0, 0])).toBe(true);
    expect(polyhedronGenus(oct)).toBe(0);
    expect(simplePolyhedronQ(oct)).toBe(true);
    expect(polyhedronCoordinates(oct).length).toBe(6);

    const pr = prism([
      [0, 0, 0],
      [2, 0, 0],
      [0, 3, 0],
      [0, 0, 5],
      [2, 0, 5],
      [0, 3, 5],
    ]);
    expect(pr.measure).toBeCloseTo(15, 12);
    expect(polyhedronGenus(pr)).toBe(0);

    const pyr = pyramid([
      [0, 0, 0],
      [3, 0, 0],
      [3, 4, 0],
      [0, 4, 0],
      [1.5, 2, 6],
    ]);
    expect(pyr.measure).toBeCloseTo(24, 12); // (1/3) * 12 * 6 = 24
    expect(simplePolyhedronQ(pyr)).toBe(true);

    const decomp = polyhedronDecomposition(oct, 'Tetrahedral');
    expect(decomp.reduce((s, t) => s + t.measure, 0)).toBeCloseTo(oct.measure, 12);
    expect(outerPolyhedron(oct).measure).toBeCloseTo(oct.measure, 12);

    const shell = shellRegion(rectangle([0, 0], [4, 4]), 2);
    expect(shell.measure).toBeCloseTo(36 - 4, 12); // outer 6x6 minus inner 2x2
    expect(shell.contains([0, 2])).toBe(true);
    expect(shell.contains([2, 2])).toBe(false);

    const helix = parametricRegion(
      ([t]) => [Math.cos(t!), Math.sin(t!), 2 * t!],
      [[0, 2 * Math.PI]]
    );
    expect(helix.measure).toBeCloseTo(ref.symbolic.helix_arc_length, 9);
    expect(helix.contains([1, 0, 0])).toBe(true);
  });

  it('midpoint, perpendicularBisector, orientation predicates, polygon utilities & seeded random shapes', () => {
    expectVecClose(midpoint([1, 2, 3], [5, 6, 7]), [3, 4, 5], 1e-12);
    expectVecClose(
      midpoint([
        [0, 0],
        [4, 6],
      ]),
      [2, 3],
      1e-12
    );

    const bis = perpendicularBisector([0, 0], [2, 0]);
    expect(bis.contains([1, 5])).toBe(true);
    expect(bis.contains([2, 5])).toBe(false);

    expect(
      positivelyOrientedPoints([
        [0, 0],
        [1, 0],
        [0, 1],
      ])
    ).toBe(true);
    expect(
      negativelyOrientedPoints([
        [0, 0],
        [0, 1],
        [1, 0],
      ])
    ).toBe(true);
    expect(
      positivelyOrientedPoints([
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ])
    ).toBe(true);

    const sq = [
      [0, 0],
      [2, 0],
      [2, 2],
      [0, 2],
    ];
    const bowtie = [
      [0, 0],
      [2, 2],
      [2, 0],
      [0, 2],
    ];
    expect(simplePolygonQ(sq)).toBe(true);
    expect(simplePolygonQ(bowtie)).toBe(false);
    expect(polygonCoordinates(sq).length).toBe(4);
    expect(
      outerPolygon({
        vertices: sq,
        holes: [
          [
            [0.5, 0.5],
            [1.5, 0.5],
            [1.5, 1.5],
            [0.5, 1.5],
          ],
        ],
      }).measure
    ).toBeCloseTo(4, 12);

    const rp1 = randomPolygon(7, { seed: 42 });
    const rp2 = randomPolygon(7, { seed: 42 });
    expect(rp1.vertices).toEqual(rp2.vertices);
    expect(simplePolygonQ(rp1)).toBe(true);
    expect(simplePolygonQ(randomPolygon('Simple', { seed: 99 }))).toBe(true);

    const rph1 = randomPolyhedron(10, { seed: 7 });
    const rph2 = randomPolyhedron(10, { seed: 7 });
    expect(rph1.vertices).toEqual(rph2.vertices);
    expect(simplePolyhedronQ(rph1)).toBe(true);
  });
});

describe('Parity #1657 (FN-GEOM-1-p3): Region Algebra, Moments, Inertia, Fitting, Curvature & Spatial Statistics', () => {
  it('region algebra, predicates, distances, morphology, moments & momentOfInertia match SymPy oracle', () => {
    const rA = rectangle([1, 2], [4, 5]);
    const rB = rectangle([0, 0], [3, 4]);
    const rC = rectangle([10, 10], [12, 12]);
    expect(regionQ(rA)).toBe(true);
    expect(regionQ({ notARegion: true })).toBe(false);
    expect(regionEmbeddingDimension(rA)).toBe(2);
    expect(regionBounds(rA)).toEqual([
      [1, 4],
      [2, 5],
    ]);

    const bd = regionBoundary(rA);
    expect(bd.regionDimension).toBe(1);
    expect(bd.contains([1, 3])).toBe(true);
    expect(bd.contains([2.5, 3.5])).toBe(false);

    const mem = regionMemberFunction(rA);
    expect(mem([2, 3])).toBe(true);
    expect(
      mem.evaluateMany([
        [2, 3],
        [0, 0],
      ])
    ).toEqual([true, false]);

    const dist = regionDistanceFunction(rA);
    expect(dist([0, 2])).toBeCloseTo(1, 12);
    const near = regionNearestFunction(rA);
    expectVecClose(near([0, 2]), [1, 2], 1e-12);

    const dil = regionDilation(rB, 1);
    expect(dil.measure).toBeCloseTo(12 + 2 * 7 + Math.PI, 10);
    const ero = regionErosion(rectangle([0, 0], [4, 6]), 1);
    expect(ero.measure).toBeCloseTo(8, 12);

    const prod = regionProduct(rectangle([0], [2]), rectangle([0, 0], [3, 4]));
    expect(prod.embeddingDimension).toBe(3);
    expect(prod.measure).toBeCloseTo(24, 12);

    const resized = regionResize(rB, 2);
    expect(resized.measure).toBeCloseTo(48, 12);

    const symDiff = regionSymmetricDifference(rectangle([0, 0], [2, 2]), rectangle([1, 0], [3, 2]));
    expect(symDiff.measure).toBeCloseTo(4, 12);

    expect(regionEqual(rA, rectangle([1, 2], [4, 5]))).toBe(true);
    expect(regionEqual(rA, rB)).toBe(false);
    expect(regionDisjoint(rA, rC)).toBe(true);
    expect(regionDisjoint(rA, rB)).toBe(false);
    expect(regionWithin(rectangle([1, 1], [2, 2]), rB)).toBe(true);
    expect(regionWithin(rA, rB)).toBe(false);
    expect(regionCongruent(rectangle([0, 0], [3, 4]), rectangle([5, 5], [9, 8]))).toBe(true);
    expect(regionSimilar(rectangle([0, 0], [3, 4]), rectangle([0, 0], [6, 8]))).toBe(true);
    expect(regionCongruent(rectangle([0, 0], [3, 4]), rectangle([0, 0], [6, 8]))).toBe(false);

    expect(
      regionHausdorffDistance(rectangle([0, 0], [1, 1]), rectangle([2, 0], [3, 1]))
    ).toBeCloseTo(2, 12);
    expect(regionFarthestDistance(rectangle([0, 0], [3, 4]))).toBeCloseTo(5, 12);

    // Exact SymPy moments & inertia
    expect(regionMoment(rA, [2, 1])).toBeCloseTo(ref.symbolic.rect_moment_21, 12);
    expect(momentOfInertia(rB)).toBeCloseTo(ref.symbolic.rect_moi_2d, 12);

    const box3d = rectangle([0, 0, 0], [3, 4, 5]);
    const boxI = momentOfInertia(box3d);
    expect(Array.isArray(boxI)).toBe(true);
    if (Array.isArray(boxI)) {
      expect(boxI[0]![0]).toBeCloseTo(ref.symbolic.box_moi_3d_diag[0]!, 12);
      expect(boxI[1]![1]).toBeCloseTo(ref.symbolic.box_moi_3d_diag[1]!, 12);
      expect(boxI[2]![2]).toBeCloseTo(ref.symbolic.box_moi_3d_diag[2]!, 12);
    }

    const octI = momentOfInertia(octahedron(2));
    expect(Array.isArray(octI)).toBe(true);
    if (Array.isArray(octI)) {
      expect(octI[0]![0]).toBeCloseTo(ref.symbolic.octahedron_edge2_ixx, 10);
      expect(octI[1]![1]).toBeCloseTo(ref.symbolic.octahedron_edge2_ixx, 10);
      expect(octI[2]![2]).toBeCloseTo(ref.symbolic.octahedron_edge2_ixx, 10);
    }
  });

  it('regionFit, shortestCurveDistance, surface curvatures & spatial point functions match exact references', () => {
    // Circle fit
    const circlePts = Array.from({ length: 24 }, (_, i) => [
      2 + 3 * Math.cos((2 * Math.PI * i) / 24),
      -1 + 3 * Math.sin((2 * Math.PI * i) / 24),
    ]);
    const fitCircle = regionFit(circlePts, 'Circle');
    expect(fitCircle.rmse).toBeLessThan(1e-12);
    expect(fitCircle.region.radius).toBeCloseTo(3, 12);
    expectVecClose(fitCircle.region.center!, [2, -1], 1e-12);

    // Sphere geodesic & curvature
    const sphereR2: P3RegionObject = {
      _type: 'Region',
      kind: 'Sphere',
      embeddingDimension: 3,
      regionDimension: 2,
      bounded: true,
      convex: false,
      constant: true,
      center: [0, 0, 0],
      radius: 2,
      contains: (p) => Math.abs(Math.hypot(p[0]!, p[1]!, p[2]!) - 2) <= 1e-9,
      bounds: [
        [-2, 2],
        [-2, 2],
        [-2, 2],
      ],
      measure: 16 * Math.PI,
    };
    expect(shortestCurveDistance(sphereR2, [2, 0, 0], [0, 2, 0])).toBeCloseTo(
      ref.symbolic.sphere_geodesic_r2_90deg,
      12
    );
    expect(regionGaussianCurvature(sphereR2, [2, 0, 0])).toBeCloseTo(0.25, 12);
    expect(regionMeanCurvature(sphereR2, [2, 0, 0])).toBeCloseTo(0.5, 12);
    expect(regionMaxCurvature(sphereR2, [2, 0, 0])).toBeCloseTo(0.5, 12);
    expect(regionMinCurvature(sphereR2, [2, 0, 0])).toBeCloseTo(0.5, 12);

    // Non-convex L-shaped polygon shortest path goes around reflex corner (1, 1)
    const lPoly = outerPolygon([
      [0, 0],
      [2, 0],
      [2, 1],
      [1, 1],
      [1, 2],
      [0, 2],
    ]);
    const pathLen = shortestCurveDistance(lPoly, [1.5, 0.5], [0.5, 1.5]);
    expect(pathLen).toBeCloseTo(Math.SQRT2, 12);

    // Ellipsoid & Torus exact curvatures
    const ellip: P3RegionObject = {
      _type: 'Region',
      kind: 'Ellipsoid',
      embeddingDimension: 3,
      regionDimension: 2,
      bounded: true,
      convex: true,
      constant: true,
      center: [0, 0, 0],
      semiAxes: [2, 3, 4],
      contains: () => true,
      bounds: [
        [-2, 2],
        [-3, 3],
        [-4, 4],
      ],
      measure: 0,
    };
    expect(regionGaussianCurvature(ellip, [2, 0, 0])).toBeCloseTo(
      ref.symbolic.ellipsoid_K_at_a00,
      12
    );
    expect(regionMeanCurvature(ellip, [2, 0, 0])).toBeCloseTo(ref.symbolic.ellipsoid_H_at_a00, 12);
    expect(regionMinCurvature(ellip, [2, 0, 0])).toBeCloseTo(
      ref.symbolic.ellipsoid_kmin_at_a00,
      12
    );
    expect(regionMaxCurvature(ellip, [2, 0, 0])).toBeCloseTo(
      ref.symbolic.ellipsoid_kmax_at_a00,
      12
    );

    const torusObj: P3RegionObject = {
      _type: 'Region',
      kind: 'Torus',
      embeddingDimension: 3,
      regionDimension: 2,
      bounded: true,
      convex: false,
      constant: true,
      center: [0, 0, 0],
      majorRadius: 3,
      minorRadius: 1,
      contains: () => true,
      bounds: [
        [-4, 4],
        [-4, 4],
        [-1, 1],
      ],
      measure: 0,
    };
    expect(regionGaussianCurvature(torusObj, [4, 0, 0])).toBeCloseTo(
      ref.symbolic.torus_K_outer,
      12
    );
    expect(regionMeanCurvature(torusObj, [4, 0, 0])).toBeCloseTo(ref.symbolic.torus_H_outer, 12);
    expect(regionGaussianCurvature(torusObj, [2, 0, 0])).toBeCloseTo(
      ref.symbolic.torus_K_inner,
      12
    );
    expect(regionMeanCurvature(torusObj, [2, 0, 0])).toBeCloseTo(ref.symbolic.torus_H_inner, 12);

    // NearestFunction
    const nf = nearestFunction(
      [
        [0, 0],
        [3, 4],
        [1, 1],
      ],
      { values: ['origin', 'far', 'near'] }
    );
    expect(nf([0.9, 0.9], 1)).toEqual(['near']);
    const nfMan = nearestFunction(
      [
        [0, 0],
        [2, 0],
        [1, 1],
      ],
      { metric: 'Manhattan' }
    );
    expect(nfMan([1.1, 0.9], 1)).toEqual([[1, 1]]);

    // PointDensityFunction
    const pdf = pointDensityFunction(
      [
        [0, 0],
        [1, 0],
      ],
      { bandwidth: 0.5 }
    );
    expect(pdf([0, 0])).toBeCloseTo(ref.symbolic.kde_2d_intensity_at_origin, 12);

    // PointStatisticFunction
    const samplePts = [
      [0.1, 0.1],
      [0.9, 0.1],
      [0.9, 0.9],
      [0.1, 0.9],
      [0.5, 0.5],
      [0.3, 0.6],
      [0.7, 0.3],
      [0.4, 0.2],
      [0.6, 0.8],
      [0.2, 0.4],
    ];
    const kFn = pointStatisticFunction(samplePts, 'RipleyK', { region: rectangle([0, 0], [1, 1]) });
    const lFn = pointStatisticFunction(samplePts, 'BesagL', { region: rectangle([0, 0], [1, 1]) });
    const gFn = pointStatisticFunction(samplePts, 'NearestNeighborG');
    const fFn = pointStatisticFunction(samplePts, 'EmptySpaceF');
    const jFn = pointStatisticFunction(samplePts, 'J');
    const pcfFn = pointStatisticFunction(samplePts, 'PairCorrelation');
    expect(kFn(0)).toBe(0);
    expect(lFn(0.5)).toBeCloseTo(Math.sqrt(kFn(0.5) / Math.PI), 12);
    expect(gFn(2)).toBe(1);
    expect(fFn(2)).toBe(1);
    expect(jFn(0)).toBeCloseTo(1, 12);
    expect(pcfFn(0.3)).toBeGreaterThanOrEqual(0);

    // RipleyRassonRegion
    const rr = ripleyRassonRegion(samplePts);
    expect(rr.hullVertexCount).toBe(4);
    expect(rr.sampleSize).toBe(10);
    expect(rr.scaleFactor).toBeCloseTo(ref.symbolic.ripley_rasson_scale_10_4, 12);
    expect(rr.measure).toBeCloseTo(0.64 / (1 - 4 / 10), 10);
  });

  it('rejects empty, non-finite, and wrong-type inputs with clear TypeError/RangeError', () => {
    expect(() => rectangle([NaN, 0], [1, 1])).toThrow(RangeError);
    expect(() => rectangle([0, Infinity], [1, 1])).toThrow(RangeError);
    expect(() => new RigidTransform([0, 0, 0, 0], [0, 0, 0])).toThrow();
    expect(() => RigidTransform.fromExpCoords([1, 2, 3])).toThrow(RangeError);
    expect(
      () =>
        new RotationSpline(
          [1, 1],
          [
            [1, 0, 0, 0],
            [1, 0, 0, 0],
          ]
        )
    ).toThrow(RangeError);
    expect(() => normalizedSquaredEuclideanDistance([], [])).toThrow(RangeError);
    expect(() => rogersTanimotoDissimilarity([1, 0], [1])).toThrow(RangeError);
    expect(() => russellRaoDissimilarity([NaN], [1])).toThrow(RangeError);
    expect(() => midpoint([1, 2], [1, 2, 3])).toThrow(RangeError);
    expect(() => perpendicularBisector([1, 1], [1, 1])).toThrow(RangeError);
    expect(() => octahedron(-1)).toThrow(RangeError);
    expect(() =>
      prism([
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
      ])
    ).toThrow(RangeError);
    expect(() =>
      ripleyRassonRegion([
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ])
    ).toThrow(RangeError);
  });
});
