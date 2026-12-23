/**
 * Issue #1657, region measures, relations, offsets, curvature, fits and paths. Expected
 * values come from `parity-1657-ref.py`: SymPy (exact polytope integrals,
 * fundamental forms), SciPy (least squares), networkx (paths on a subdivided surface) and
 * mpmath (closed forms). The remaining checks are identities or elementary geometry.
 */
import { describe, it, expect } from 'vitest';
import {
  Ball,
  Circle,
  Disk,
  HalfLine,
  ImplicitRegion,
  InfiniteLine,
  Polygon,
  Simplex,
  annulus,
  cylinder,
  ellipsoid,
  halfPlane,
  mengerMesh,
  momentOfInertia,
  parametricRegion,
  randomPolygon,
  randomPolyhedron,
  rectangle,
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
  shellRegion,
  shortestCurveDistance,
  sphere,
  torus,
  type GeometricRegionSpec,
  type RegionInput,
} from '../../src/index';
import { createMeshRegion, createPolyhedronRegion } from '../../src/regions/meshes-polyhedra';
import ref from './parity-1657-ref.json';

const { PI, SQRT2, sqrt, cos, sin, hypot } = Math;

function close(a: number, b: number, tol = 1e-12): void {
  expect(Math.abs(a - b)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(b)));
}
const closeAll = (a: readonly number[], b: readonly number[], tol?: number): void => {
  expect(a.length).toBe(b.length);
  b.forEach((x, i) => close(a[i], x, tol));
};

const elbow = Polygon([
  [0, 0],
  [2, 0],
  [2, 1],
  [1, 1],
  [1, 2],
  [0, 2],
]);
const triangle = Polygon([
  [0, 0],
  [4, 0],
  [0, 3],
]);
const house = Polygon(ref.polygonMoments.vertices);
const tetra = Simplex(ref.tetrahedron.vertices);
const unitBox = rectangle([0, 0, 0], [1, 1, 1]);
const empty = regionErosion(Disk([0, 0], 1), 2);

describe('basic queries (rows 49, 55, 58, 64, 67, 69, 54)', () => {
  it('regionQ and regionEmbeddingDimension', () => {
    expect([Disk(), sphere([0, 0, 0], 1), rectangle(), empty].map(regionQ)).toEqual([
      true,
      true,
      true,
      true,
    ]);
    expect([null, 3, 'Disk', {}, [[0, 0]], { kind: 'ball' }].map(regionQ)).toEqual(
      new Array(6).fill(false)
    );
    expect(
      [
        Disk(),
        Ball(),
        Simplex([
          [0, 0, 0, 0],
          [1, 1, 1, 1],
        ]),
      ].map(regionEmbeddingDimension)
    ).toEqual([2, 3, 4]);
    expect(() => regionEmbeddingDimension({} as RegionInput)).toThrow(TypeError);
  });

  it('regionBounds is tight', () => {
    expect(regionBounds(Disk([1, 2], 3))).toEqual([
      [-2, 4],
      [-1, 5],
    ]);
    expect(regionBounds(halfPlane([0, 0], [1, 0], [0, 1]))[0]).toEqual([-Infinity, Infinity]);
    // Ellipse with matrix [[2, 1], [1, 3]]: extents sqrt of the diagonal.
    closeAll(
      regionBounds(
        ellipsoid(
          [0, 0],
          [
            [2, 1],
            [1, 3],
          ]
        )
      ).flat(),
      [-sqrt(2), sqrt(2), -sqrt(3), sqrt(3)]
    );
    // Unit disk with axis (1, 1, 1): extent sqrt(1 - 1/3) per coordinate.
    const tilted = cylinder(
      [
        [0, 0, 0],
        [1, 1, 1],
      ],
      1
    );
    closeAll(
      regionBounds(tilted).flat(),
      [0, 1, 2].flatMap(() => [-sqrt(2 / 3), 1 + sqrt(2 / 3)]),
      1e-9
    );
  });

  it('distance, nearest point, membership and farthest distance', () => {
    const d = regionDistanceFunction(elbow);
    closeAll(
      d([
        [1.5, 1.5],
        [3, 2],
        [0.5, 0.5],
      ]),
      [0.5, SQRT2, 0]
    );
    expect(d([1, 3])).toBe(1);
    closeAll(regionNearestFunction(Circle([0, 0], 2))([3, 4]), [1.2, 1.6]);
    expect(
      regionNearestFunction(unitBox)([
        [2, 0.5, -1],
        [0.2, 0.2, 0.2],
      ])
    ).toEqual([
      [1, 0.5, 0],
      [0.2, 0.2, 0.2],
    ]);
    const inside = regionMemberFunction(elbow);
    expect(
      inside([
        [1, 1],
        [1.5, 1.5],
        [2, 0.5],
      ])
    ).toEqual([true, false, true]);
    close(regionFarthestDistance(elbow, [0, 0]), sqrt(5));
    close(regionFarthestDistance(Ball([1, 0, 0], 2), [4, 4, 0]), 7);
    expect(regionFarthestDistance(HalfLine([0, 0], [1, 0]), [0, 0])).toBe(Infinity);
    expect(() => inside([1, 2, 3])).toThrow(RangeError);
    expect(() => d([NaN, 0])).toThrow();
    expect(() => regionDistanceFunction(empty)([0, 0])).toThrow(RangeError);
  });
});

describe('moments (rows 20, 66, 68)', () => {
  it('match exact integrals over polytopes', () => {
    closeAll(
      ref.polygonMoments.powers.map((p) => regionMoment(house, p)),
      ref.polygonMoments.values
    );
    closeAll(
      ref.tetrahedron.powers.map((p) => regionMoment(tetra, p)),
      ref.tetrahedron.values
    );
    closeAll(momentOfInertia(tetra).flat(), ref.tetrahedron.inertia.flat());
    closeAll(momentOfInertia(tetra, [0, 0, 0]).flat(), ref.tetrahedron.inertiaAtOrigin.flat());
    close(momentOfInertia(tetra, [0, 0, 0], [0, 0, 7]), ref.tetrahedron.inertiaAtOrigin[2][2]);
  });

  it('match closed forms on curved regions', () => {
    // Solid ball 2/5 m r^2, sphere 2/3 m r^2, disk 1/2 m r^2 about its axis.
    const m = (4 / 3) * PI * 8;
    closeAll(momentOfInertia(Ball([1, 2, 3], 2)).flat(), [
      1.6 * m,
      0,
      0,
      0,
      1.6 * m,
      0,
      0,
      0,
      1.6 * m,
    ]);
    close(momentOfInertia(sphere([0, 0, 0], 2))[0][0], (2 / 3) * 16 * PI * 4);
    // Cylinder radius 1, height 2: axis m / 2, across m (3 + 4) / 12.
    closeAll(momentOfInertia(cylinder()).flat(), [
      (7 * PI) / 6,
      0,
      0,
      0,
      (7 * PI) / 6,
      0,
      0,
      0,
      PI,
    ]);
    // integral of x^2 y^4 over the ellipse with axes 3 and 2: pi a^3 b^5 / 64.
    close(regionMoment(ellipsoid([0, 0], [3, 2]), [2, 4]), (PI * 27 * 32) / 64);
    // Torus tube radius 1 (0.5 .. 2.5 radii): Pappus.
    close(regionMoment(torus([0, 0, 0], [1, 3]), [0, 0, 0]), 8 * PI * PI);
    expect(() => regionMoment(house, [1])).toThrow(RangeError);
    expect(() => regionMoment(house, [1.5, 0])).toThrow();
    expect(() => regionMoment(InfiniteLine([0, 0], [1, 0]), [0, 0])).toThrow(RangeError);
    expect(() => momentOfInertia(tetra, [0, 0, 0], [0, 0, 0])).toThrow(RangeError);
  });

  it('regionProduct multiplies measures and moments', () => {
    const p = regionProduct(house, Simplex([[1], [3]]));
    close(p.measure(), 32);
    close(
      regionMoment(p, [1, 2, 1]),
      ref.polygonMoments.values[
        ref.polygonMoments.powers.findIndex(([i, j]) => i === 1 && j === 2)
      ] * 4
    );
    expect([p.contains([2, 4.9, 2]), p.contains([2, 5.1, 2]), p.contains([2, 1, 3.5])]).toEqual([
      true,
      false,
      false,
    ]);
    const tube = regionProduct(Circle([0, 0], 2), Simplex([[0], [5]]));
    expect([tube.regionDimension, tube.embeddingDimension]).toEqual([2, 3]);
    close(tube.measure(), 20 * PI);
    close(regionProduct(Disk(), Disk()).measure(), PI * PI);
    close(regionDistanceFunction(tube)([0, 0, 7]), sqrt(8));
    expect(() => regionProduct()).toThrow(RangeError);
  });
});

describe('parametricRegion (row 31)', () => {
  it('measures, contains and projects', () => {
    const s = parametricRegion(
      ([u, v]) => [2 * sin(u) * cos(v), 2 * sin(u) * sin(v), 2 * cos(u)],
      [
        [0, PI],
        [0, 2 * PI],
      ]
    );
    close(s.measure(), 16 * PI, 1e-10);
    expect([s.contains([0, 0, 2]), s.contains([0, 0, 1.9])]).toEqual([true, false]);
    closeAll(regionNearestFunction(s)([3, 4, 0]), [1.2, 1.6, 0], 1e-9);
    const helix = parametricRegion([([t]) => cos(t), ([t]) => sin(t), ([t]) => t], [[0, 4 * PI]]);
    close(helix.measure(), 4 * PI * SQRT2, 1e-10);
    const disk = parametricRegion(
      ([r, t]) => [r * cos(t), r * sin(t)],
      [
        [0, 2],
        [0, 2 * PI],
      ]
    );
    close(disk.measure(), 4 * PI, 1e-10);
    expect(() => parametricRegion(([t]) => [t], [[1, 0]])).toThrow(RangeError);
    expect(() => parametricRegion(3 as never, [[0, 1]])).toThrow(TypeError);
  });
});

describe('relations (rows 53, 56, 61, 73)', () => {
  it('regionDisjoint, regionWithin and regionEqual', () => {
    expect(regionDisjoint(Disk(), Disk([3, 0], 1), Disk([0, 3], 1))).toBe(true);
    expect(regionDisjoint(Disk(), Disk([2, 0], 1))).toBe(false);
    expect(regionDisjoint(elbow, rectangle([1.2, 1.2], [2, 2]))).toBe(true);
    expect(regionDisjoint(elbow, rectangle([1, 1], [2, 2]))).toBe(false);
    expect(regionDisjoint(InfiniteLine([0, 0], [1, 1]), InfiniteLine([0, 1], [1, 1]))).toBe(true);
    expect(regionWithin(Disk([0, 0], 2), rectangle([-1, -1], [1, 1]))).toBe(true);
    expect(regionWithin(Disk([0, 0], 1.4), rectangle([-1, -1], [1, 1]))).toBe(false);
    expect(regionWithin(rectangle([0, 0], [2, 2]), elbow)).toBe(true);
    expect(regionWithin(elbow, rectangle([0, 0], [2, 2]))).toBe(false);
    expect(
      regionEqual(
        rectangle([0, 0], [2, 1]),
        Polygon([
          [2, 1],
          [0, 1],
          [0, 0],
          [1, 0],
          [2, 0],
        ])
      )
    ).toBe(true);
    expect(regionEqual(Disk([0, 0], 2), ellipsoid([0, 0], [2, 2]))).toBe(true);
    expect(regionEqual(Disk(), Circle([0, 0], 1))).toBe(false);
    expect(regionWithin(Disk(), empty)).toBe(true);
    expect(() => regionDisjoint(Disk(), Ball())).toThrow(RangeError);
    expect(() => regionEqual(Disk())).toThrow(RangeError);
  });

  it('regionHausdorffDistance', () => {
    close(regionHausdorffDistance(Disk([0, 0], 1), Disk([3, 0], 2)), 4);
    // Corner (2, 2) to the elbow: distance 1.
    close(regionHausdorffDistance(rectangle([0, 0], [2, 2]), elbow), 1);
    // Circle against its disk: the centre.
    close(regionHausdorffDistance(Circle([0, 0], 3), Disk([0, 0], 3)), 3, 1e-9);
    close(regionHausdorffDistance(Disk([0, 0], 1), rectangle([-1, -1], [1, 1])), SQRT2 - 1, 1e-9);
    expect(() => regionHausdorffDistance(Disk(), InfiniteLine([0, 0], [1, 0]))).toThrow(RangeError);
  });

  it('regionCongruent and regionSimilar (rows 50, 71)', () => {
    const [c, s] = [cos(0.7), sin(0.7)];
    const move =
      (f: number, flip: number) =>
      (p: readonly number[]): number[] => [
        f * (c * p[0] * flip - s * p[1]) + 3,
        f * (s * p[0] * flip + c * p[1]) - 1,
      ];
    const scalene = [
      [0, 0],
      [3, 0],
      [3, 1],
      [1, 1],
      [1, 2],
      [0, 2],
    ];
    const a = Polygon(scalene);
    const image = (f: number, flip = 1): GeometricRegionSpec | ReturnType<typeof Polygon> =>
      Polygon(scalene.map(move(f, flip)));
    expect([image(1), image(1, -1), image(2), elbow].map((r) => regionCongruent(a, r))).toEqual([
      true,
      true,
      false,
      false,
    ]);
    expect([image(1), image(0.3, -1), elbow].map((r) => regionSimilar(a, r))).toEqual([
      true,
      true,
      false,
    ]);
    // Same hull and same area, different notch.
    const notch = (x: number): ReturnType<typeof Polygon> =>
      Polygon([
        [0, 0],
        [4, 0],
        [4, 3],
        [x + 1, 3],
        [x, 2],
        [x - 1, 3],
        [0, 3],
      ]);
    expect(regionCongruent(notch(2), notch(2.5))).toBe(false);
    expect(regionCongruent(notch(1.5), notch(2.5))).toBe(true);
    expect(regionCongruent(ellipsoid([0, 0], [2, 1]), ellipsoid([5, 5], [1, 2]))).toBe(true);
    expect(regionSimilar(ellipsoid([0, 0], [2, 1]), ellipsoid([5, 5], [2, 4]))).toBe(true);
    expect(regionSimilar(ellipsoid([0, 0], [2, 1]), ellipsoid([5, 5], [2, 3]))).toBe(false);
    expect(
      regionCongruent(
        cylinder(
          [
            [0, 0, 0],
            [0, 0, 3],
          ],
          1
        ),
        cylinder(
          [
            [1, 1, 1],
            [4, 1, 1],
          ],
          1
        )
      )
    ).toBe(true);
    expect(regionSimilar(Disk(), Disk([1, 2], 5))).toBe(true);
    expect(regionSimilar(Disk(), rectangle())).toBe(false);
    expect(regionCongruent(HalfLine([0, 0], [1, 0]), HalfLine([1, 0], [1, 5]))).toBe(true);
    const h = randomPolyhedron(14, { seed: 2 });
    // Cyclic change of axes, a rotation of space.
    const turned = createPolyhedronRegion(
      h.vertices.map(([x, y, z]) => [y + 1, z, x]),
      h.faces
    );
    expect([
      regionCongruent(h, turned),
      regionCongruent(h, randomPolyhedron(14, { seed: 3 })),
    ]).toEqual([true, false]);
    expect(() => regionCongruent(Disk(), Ball())).toThrow(RangeError);
  });
});

describe('offsets (rows 48, 52, 57, 84)', () => {
  it('match the Steiner formulas', () => {
    close(regionDilation(triangle, 0.7).measure(), ref.closed.triangleDilation);
    close(regionErosion(triangle, 0.4).measure(), ref.closed.triangleErosion);
    close(regionDilation(rectangle([0, 0, 0], [2, 3, 4]), 0.5).measure(), ref.closed.boxDilation);
    close(regionErosion(rectangle([0, 0, 0], [2, 3, 4]), 0.5).measure(), 6);
    close(regionDilation(elbow, 0.25).measure(), ref.closed.lDilation);
    close(regionErosion(elbow, 0.25).measure(), ref.closed.lErosion);
    close(regionDilation(Ball([0, 0, 0], 1), 2).measure(), 36 * PI);
    close(
      regionDilation(
        Simplex([
          [0, 0],
          [3, 0],
        ]),
        1
      ).measure(),
      6 + PI
    );
    const d = regionDilation(triangle, 1);
    expect([d.contains([-0.7, -0.7]), d.contains([-0.72, -0.72])]).toEqual([true, false]);
  });

  it('add and subtract shapes', () => {
    const square = rectangle([0, 0], [1, 1]);
    // Triangle 4-3-5 plus the unit square: area 6 + 1 + 4 + 3.
    close(regionDilation(triangle, square).measure(), 14);
    close(regionErosion(rectangle([0, 0], [3, 3]), square).measure(), 4);
    // The elbow minus the unit square leaves an L of two unit segments (no interior).
    expect(regionErosion(elbow, square).measure()).toBe(0);
    close(regionErosion(elbow, rectangle([0, 0], [0.5, 0.5])).measure(), 2 * 0.5 + 0.5 * 0.5, 1e-9);
    expect(
      regionBounds(
        regionDilation(
          unitBox,
          Simplex([
            [0, 0, 0],
            [1, 1, 1],
          ])
        )
      )
    ).toEqual([
      [0, 2],
      [0, 2],
      [0, 2],
    ]);
  });

  it('shellRegion keeps the wall', () => {
    close(shellRegion(rectangle([0, 0], [4, 3]), 0.5).measure(), 12 - 6);
    close(shellRegion(Ball([0, 0, 0], 2), 1).measure(), ((4 * PI) / 3) * 7);
    const s = shellRegion(elbow, 0.25);
    close(s.measure(), 3 - ref.closed.lErosion);
    expect([s.contains([0.1, 1]), s.contains([0.5, 0.5])]).toEqual([true, false]);
    expect(() => shellRegion(elbow, 0)).toThrow(RangeError);
    expect(() => shellRegion(Circle([0, 0], 1), 0.1)).toThrow(RangeError);
  });

  it('regionBoundary is one dimension lower', () => {
    const b = regionBoundary(Disk([0, 0], 2));
    expect(b.regionDimension).toBe(1);
    close(b.measure(), 4 * PI);
    close(regionBoundary(annulus([0, 0], [1, 2])).measure(), 6 * PI);
    close(regionBoundary(cylinder()).measure(), 6 * PI, 1e-9);
    const ends = regionBoundary(
      Simplex([
        [0, 0],
        [3, 4],
      ])
    );
    expect([
      ends.regionDimension,
      ends.measure(),
      ends.contains([3, 4]),
      ends.contains([1.5, 2]),
    ]).toEqual([0, 2, true, false]);
    expect(regionBoundary(sphere([0, 0, 0], 1)).regionDimension).toBe(-Infinity);
    expect(() => regionDilation(elbow, -1)).toThrow(RangeError);
    expect(() => regionErosion(elbow, NaN)).toThrow();
    expect(() => regionDilation(elbow, unitBox)).toThrow(RangeError);
  });
});

describe('conversions (rows 51, 70, 72)', () => {
  it('regionConvert changes the representation', () => {
    const f = regionConvert(Disk([1, 0], 2), 'Implicit');
    closeAll(
      [
        [1, 1],
        [3, 0],
        [1, 5],
      ].map((p) => f.levelFunction(p)),
      [-1, 0, 3]
    );
    const p = regionConvert(cylinder(), 'Parametric');
    for (const { domain, map } of p.patches) {
      const u = domain.map(([lo, hi]) => 0.3 * lo + 0.7 * hi);
      expect(cylinder().contains(map(u))).toBe(true);
    }
    const plane = regionConvert(halfPlane([0, 1], [1, 0], [0, 1]), 'Parametric').patches[0];
    expect(plane.domain).toEqual([
      [-Infinity, Infinity],
      [0, Infinity],
    ]);
    const m = regionConvert(elbow, 'Mesh');
    close(m.measure(), 3);
    const b = regionConvert(unitBox, 'BoundaryMesh');
    expect([b.kind, b.regionDimension]).toEqual(['boundaryMesh', 2]);
    close(b.measure(), 6);
    // Inscribed 256-gon.
    close(regionConvert(Disk(), 'Mesh').measure(), 128 * sin(PI / 128));
    expect(() => regionConvert(Circle([0, 0], 1), 'BoundaryMesh')).toThrow(RangeError);
    expect(() => regionConvert(elbow, 'Nurbs' as never)).toThrow(RangeError);
  });

  it('regionResize scales to a size, sides or ranges', () => {
    expect(regionBounds(regionResize(rectangle([0, 0], [4, 2]), 2))).toEqual([
      [1, 3],
      [0.5, 1.5],
    ]);
    closeAll(regionBounds(regionResize(Disk([1, 1], 1), [4, 2])).flat(), [-1, 3, 0, 2]);
    close(regionResize(Disk([1, 1], 1), [4, 2]).measure(), 2 * PI);
    close(
      regionResize(elbow, [
        [0, 1],
        [0, 4],
      ]).measure(),
      3
    );
    expect(
      regionResize(elbow, [
        [5, 6],
        [0, 4],
      ]).contains([5.75, 1.9])
    ).toBe(true);
    close(regionResize(Ball(), 6).measure(), 36 * PI);
    expect(() => regionResize(elbow, 0)).toThrow(RangeError);
    expect(() => regionResize(elbow, [1, 2, 3])).toThrow(RangeError);
    expect(() => regionResize(InfiniteLine([0, 0], [1, 0]), 1)).toThrow(RangeError);
    expect(() =>
      regionResize(
        Simplex([
          [0, 0],
          [1, 0],
        ]),
        [2, 1]
      )
    ).toThrow(RangeError);
  });

  it('regionSymmetricDifference', () => {
    const d = regionSymmetricDifference(rectangle([0, 0], [2, 2]), rectangle([1, 1], [3, 3]));
    close(d.measure(), 6);
    expect([d.contains([0.5, 0.5]), d.contains([1.5, 1.5]), d.contains([2.5, 2.5])]).toEqual([
      true,
      false,
      true,
    ]);
    const two = regionSymmetricDifference(Disk(), Disk([1, 0], 1));
    close(two.measure(), ref.closed.twoDisks);
    expect([two.contains([0.5, 0]), two.contains([-0.5, 0]), two.contains([0, 0])]).toEqual([
      false,
      true,
      true,
    ]);
    close(regionSymmetricDifference(Disk(), rectangle([0, 0], [2, 2])).measure(), 4 + PI / 2);
    // Three squares: points in an odd number of them.
    const three = regionSymmetricDifference(
      rectangle([0, 0], [2, 1]),
      rectangle([1, 0], [3, 1]),
      rectangle([0, 0], [3, 1])
    );
    close(three.measure(), 1);
    // Grid mesh in 3-D: measured relative error 4.9e-3.
    close(
      regionSymmetricDifference(Ball(), Ball([1, 0, 0], 1)).measure(),
      ref.closed.twoBalls,
      1e-2
    );
    expect(() => regionSymmetricDifference(Disk())).toThrow(RangeError);
    expect(() => regionSymmetricDifference(Disk(), Circle([0, 0], 1))).toThrow(RangeError);
  });
});

describe('curvature (rows 60, 62, 63, 65)', () => {
  const all = (r: RegionInput, p: readonly number[]): number[] => [
    regionGaussianCurvature(r, p),
    regionMeanCurvature(r, p),
    regionMaxCurvature(r, p),
    regionMinCurvature(r, p),
  ];
  const want = (c: { gauss: number; mean: number; max: number; min: number }): number[] => [
    c.gauss,
    c.mean,
    c.max,
    c.min,
  ];

  it('has closed forms on quadrics and tori', () => {
    const e = ref.curvature.ellipsoid;
    closeAll(all(ellipsoid([0, 0, 0], [3, 2, 1]), e.point), want(e), 1e-10);
    for (const t of ref.curvature.torus)
      closeAll(all(torus([0, 0, 0], [2, 4]), t.point), want(t), 1e-10);
    closeAll(all(Ball([0, 0, 0], 2), [0, 0, 2]), [0.25, 0.5, 0.5, 0.5]);
    closeAll(all(cylinder(), [1, 0, 0]), [0, 0.5, 1, 0]);
    expect(regionMeanCurvature(ellipsoid([0, 0], [3, 1]), [3, 0])).toBeCloseTo(3, 12);
    expect(all(unitBox, [0.5, 0.5, 1])).toEqual([0, 0, 0, 0]);
    // Rounded corner of an offset rectangle.
    close(regionMeanCurvature(regionDilation(rectangle(), 0.5), [1 + 0.3, 1 + 0.4]), 2);
  });

  it('uses fundamental forms of parametric surfaces and Hessians of distances', () => {
    const e = ref.curvature.ellipsoid;
    const p = parametricRegion(
      ([u, v]) => [3 * sin(u) * cos(v), 2 * sin(u) * sin(v), cos(u)],
      [
        [0, PI],
        [0, 2 * PI],
      ]
    );
    // Numerical second derivatives; measured error 4e-10.
    closeAll(all(p, e.point), want(e), 1e-8);
    const z = ref.curvature.saddle;
    const s = parametricRegion(
      ([u, v]) => [u, v, u * u - (v * v) / 2],
      [
        [-1, 1],
        [-1, 1],
      ]
    );
    closeAll(all(s, z.point), want(z), 1e-8);
    const im = ImplicitRegion(
      (q) => hypot(...q) <= 1,
      [
        [-2, 2],
        [-2, 2],
      ],
      { signedDistance: (q) => hypot(...q) - 1 }
    );
    close(regionMeanCurvature(im, [0.6, 0.8]), 1, 1e-8);
  });

  it('approximates curvature on meshes', () => {
    const m = regionConvert(sphere([0, 0, 0], 2), 'Mesh');
    const c = all(m, m.vertices[7]);
    // Discrete operators on edges of length about 0.13 r: error O(h^2).
    closeAll(c, [0.25, 0.5, 0.5, 0.5], 5e-3);
    close(regionMeanCurvature(regionConvert(Disk([0, 0], 2), 'BoundaryMesh'), [2, 0]), 0.5, 1e-4);
  });

  it('rejects points off the surface, edges and thin regions', () => {
    expect(() => regionMeanCurvature(Ball(), [0, 0, 0.5])).toThrow(RangeError);
    expect(() => regionMeanCurvature(unitBox, [1, 1, 0.5])).toThrow(RangeError);
    expect(() =>
      regionMeanCurvature(
        Simplex([
          [0, 0, 0],
          [1, 0, 0],
        ]),
        [0.5, 0, 0]
      )
    ).toThrow(RangeError);
  });
});

describe('regionFit (row 59)', () => {
  const f = ref.fit;
  const field = (r: object, k: string): unknown => Reflect.get(r, k);

  it('matches scipy.optimize.least_squares', () => {
    const c = regionFit(f.circlePoints, 'Circle');
    closeAll(
      [...(field(c.region, 'center') as number[]), field(c.region, 'radius') as number],
      f.circle,
      1e-9
    );
    close(c.rms, f.circleRms, 1e-9);
    const s = regionFit(f.spherePoints, 'Sphere');
    closeAll(
      [...(field(s.region, 'center') as number[]), field(s.region, 'radius') as number],
      f.sphere,
      1e-9
    );
    close(s.rms, f.sphereRms, 1e-9);
    const e = regionFit(f.ellipsePoints, 'Ellipsoid');
    closeAll(field(e.region, 'center') as number[], f.ellipseCenter, 1e-7);
    close(e.rms, f.ellipseRms, 1e-9);
    const [a, b] = regionBounds(e.region as RegionInput);
    // Area pi a b does not depend on the axis order.
    close(
      (e.region as GeometricRegionSpec).measure(),
      PI * f.ellipseAxes[0] * f.ellipseAxes[1],
      1e-7
    );
    expect(a[1] - a[0]).toBeGreaterThan(b[1] - b[0]);
    const t = regionFit(f.cylinderPoints, 'Cylinder');
    close(t.rms, f.cylinderRms, 1e-9);
    close(field(t.region, 'radius') as number, f.cylinderRadius, 1e-8);
    const [p, q] = field(t.region, 'endpoints') as number[][];
    const axis = p.map((x, i) => q[i] - x);
    close(Math.abs(axis.reduce((u, x, i) => u + x * f.cylinderAxis[i], 0)) / hypot(...axis), 1);
  });

  it('fits lines and planes by principal axes', () => {
    const l = regionFit(f.linePoints, 'InfiniteLine');
    close(l.rms, f.lineRms);
    const mean = [0, 1, 2].map((k) => f.linePoints.reduce((s, p) => s + p[k], 0) / 12);
    expect(
      (l.region as { contains(p: number[]): boolean }).contains(
        mean.map((x, i) => x + 2 * f.lineDirection[i])
      )
    ).toBe(true);
    const seg = regionFit(
      [
        [0, 0],
        [1, 1],
        [3, 3],
      ],
      'Line'
    );
    close((seg.region as { measure(): number }).measure(), 3 * SQRT2);
    const p = regionFit(f.linePoints, 'InfinitePlane');
    close(p.rms, f.planeRms);
    close(
      regionDistanceFunction(p.region as RegionInput)(mean.map((x, i) => x + 2 * f.planeNormal[i])),
      2,
      1e-9
    );
  });

  it('rejects unsuitable points', () => {
    expect(() =>
      regionFit(
        [
          [0, 0],
          [1, 1],
          [2, 2],
        ],
        'Circle'
      )
    ).toThrow(RangeError);
    expect(() =>
      regionFit(
        [
          [0, 0],
          [1, 0],
        ],
        'Circle'
      )
    ).toThrow(RangeError);
    expect(() =>
      regionFit(
        [
          [1, 1],
          [1, 1],
        ],
        'Line'
      )
    ).toThrow(RangeError);
    expect(() => regionFit(f.circlePoints, 'Cylinder')).toThrow(RangeError);
    expect(() => regionFit(f.circlePoints, 'Cone' as never)).toThrow(RangeError);
    expect(() =>
      regionFit(
        [
          [0, NaN],
          [1, 0],
          [1, 1],
        ],
        'Circle'
      )
    ).toThrow();
  });
});

describe('shortestCurveDistance (row 85)', () => {
  it('has closed forms on balls, spheres and rings', () => {
    close(shortestCurveDistance(Ball(), [0, 0, 1], [0, 0, -1]), 2);
    close(shortestCurveDistance(sphere([0, 0, 0], 2), [2, 0, 0], [0, 2, 0]), PI);
    close(shortestCurveDistance(annulus([0, 0], [1, 2]), [2, 0], [-2, 0]), ref.closed.annulusPath);
    close(
      shortestCurveDistance(annulus([0, 0], [1, 2]), [2, 0], [-SQRT2, SQRT2]),
      2 * sqrt(3) + PI / 12
    );
    // The straight line passes the hole.
    close(shortestCurveDistance(annulus([0, 0], [1, 2]), [2, 0], [0, 2]), 2 * SQRT2);
    expect(shortestCurveDistance(Simplex([[0], [1]]), [0], [1])).toBe(1);
  });

  it('bends at the reflex corners of polygons', () => {
    close(shortestCurveDistance(elbow, [2, 0.5], [0.5, 2]), 2 * sqrt(1.25));
    expect(shortestCurveDistance(elbow, [2, 1], [1, 2])).toBe(2);
    const frame = Polygon(
      [
        [0, 0],
        [3, 0],
        [3, 3],
        [0, 3],
      ],
      [
        [
          [1, 1],
          [2, 1],
          [2, 2],
          [1, 2],
        ],
      ]
    );
    close(shortestCurveDistance(frame, [0, 1.5], [3, 1.5]), 1 + 2 * sqrt(1.25));
    // Both ways round are symmetric.
    const r = randomPolygon(20, { seed: 4 });
    const [a, b] = [r.vertices[0], r.vertices[9]];
    close(shortestCurveDistance(r, a, b), shortestCurveDistance(r, b, a));
    const net = createMeshRegion(
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [5, 5],
        [6, 5],
      ],
      {
        1: [
          [0, 1],
          [1, 2],
          [3, 4],
        ],
      },
      'mesh',
      2
    );
    close(shortestCurveDistance(net, [0.5, 0], [1, 0.25]), 0.75);
    expect(shortestCurveDistance(net, [0, 0], [5, 5])).toBe(Infinity);
  });

  it('is exact on polyhedral surfaces', () => {
    const cube = regionBoundary(unitBox);
    close(shortestCurveDistance(cube, [0, 0, 0], [1, 1, 1]), sqrt(5));
    // Dudeney's spider and fly.
    close(
      shortestCurveDistance(
        regionBoundary(rectangle([0, 0, 0], [30, 12, 12])),
        [0, 6, 11],
        [30, 6, 1]
      ),
      40
    );
    const { vertices, faces, upper } = ref.surfacePath;
    const star = createMeshRegion(vertices, { 2: faces }, 'mesh', 3);
    upper.forEach((u, i) => {
      const d = shortestCurveDistance(star, vertices[0], vertices[i]);
      // Paths through the 39 grid points per edge are at most 1 % longer.
      expect(d).toBeLessThanOrEqual(u * (1 + 1e-12));
      expect(d).toBeGreaterThanOrEqual(u * 0.99);
      close(d, shortestCurveDistance(star, vertices[i], vertices[0]));
    });
  });

  it('meshes other surfaces', () => {
    // Lateral points of a cylinder: a straight line on the unrolled side.
    const side = regionProduct(Circle([0, 0], 1), Simplex([[0], [3]]));
    close(shortestCurveDistance(side, [1, 0, 0.5], [0, 1, 2.5]), hypot(PI / 2, 2), 1e-2);
  });

  it('rejects points outside and unsupported solids', () => {
    expect(() => shortestCurveDistance(elbow, [2, 2], [0, 0])).toThrow(RangeError);
    expect(() => shortestCurveDistance(mengerMesh(1), [0, 0, 0], [1, 1, 1])).toThrow(RangeError);
    expect(() => shortestCurveDistance(elbow, [0, 0], [NaN, 0])).toThrow();
  });
});
