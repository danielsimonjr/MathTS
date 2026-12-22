/**
 * Differential oracle tests for Mathematica-style Regions, Platonic solids,
 * boolean region combinators, seeded random sampling, and geometric scenes
 * against pinned SymPy 1.14 / mpmath 1.3 fixtures.
 */

import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  Region,
  RegionDimension,
  SignedRegionDistance,
  Circle,
  Disk,
  Ball,
  HalfLine,
  InfiniteLine,
  Triangle,
  SASTriangle,
  RegularPolygon,
  Polygon,
  Simplex,
  ImplicitRegion,
  MeshRegion,
  Polyhedron,
  Hexahedron,
  Dodecahedron,
  Icosahedron,
  RegionUnion,
  RegionDifference,
  BooleanRegion,
  TransformedRegion,
  AffineTransform,
  ScalingTransform,
  TranslationTransform,
  Rotation,
  RandomPoint,
  RandomPointConfiguration,
  GeometricScene,
  FindGeometricConjectures,
  surfaceArea,
  volume,
  polyshape,
} from '../src/index.js';

interface SympyFixture {
  sympyExact: {
    dodecahedron: { volume: number; surfaceArea: number };
    icosahedron: { volume: number; surfaceArea: number };
    ballUnitVolume: Record<string, number>;
    sasTriangle: { a: number; gamma: number; b: number; area: number; perimeter: number };
    regularPolygon: { n: number; radius: number; area: number; perimeter: number };
  };
}

const fixture: SympyFixture = JSON.parse(
  readFileSync(
    new URL(
      '../../functions/tests/fixtures/geometry-parity-1655/geometry-parity-1655-ref.json',
      import.meta.url
    ),
    'utf8'
  )
);

describe('Region primitives (Circle, Disk, Ball, HalfLine, InfiniteLine, Triangle, SASTriangle, RegularPolygon, Polygon, Simplex)', () => {
  it('evaluates Circle, Disk, and N-D Ball measures, bounds, contains, and SignedRegionDistance', () => {
    const c = Circle([1, 2], 3);
    expect(RegionDimension(c)).toBe(1);
    expect(c.measure()).toBeCloseTo(6 * Math.PI, 12);
    expect(c.contains([4, 2])).toBe(true);
    expect(c.contains([1, 2])).toBe(false);
    expect(SignedRegionDistance(c, [1, 2])).toBeCloseTo(3, 12);
    expect(SignedRegionDistance(c)([5, 2])).toBeCloseTo(1, 12);

    const d = Disk([1, 2], 3);
    expect(RegionDimension(d)).toBe(2);
    expect(d.measure()).toBeCloseTo(9 * Math.PI, 12);
    expect(d.boundaryMeasure()).toBeCloseTo(6 * Math.PI, 12);
    expect(d.contains([2, 2])).toBe(true);
    expect(d.contains([5, 2])).toBe(false);
    expect(SignedRegionDistance(d, [1, 2])).toBeCloseTo(-3, 12);
    expect(SignedRegionDistance(d, [4, 2])).toBeCloseTo(0, 12);
    expect(SignedRegionDistance(d, [6, 2])).toBeCloseTo(2, 12);

    // Exact N-D unit ball volumes pinned against mpmath 1.3.
    for (const dim of [2, 3, 4, 5]) {
      const b = Ball(new Array<number>(dim).fill(0), 1);
      expect(RegionDimension(b)).toBe(dim);
      expect(b.measure()).toBeCloseTo(fixture.sympyExact.ballUnitVolume[String(dim)]!, 12);
    }
    const ball3 = Ball([0, 0, 0], 2);
    expect(volume(ball3)).toBeCloseTo((4 / 3) * Math.PI * 8, 12);
    expect(surfaceArea(ball3)).toBeCloseTo(4 * Math.PI * 4, 12);
    expect(SignedRegionDistance(ball3, [0, 0, 0])).toBeCloseTo(-2, 12);
    expect(SignedRegionDistance(ball3, [3, 0, 0])).toBeCloseTo(1, 12);
  });

  it('evaluates HalfLine and InfiniteLine containment and exact distances', () => {
    const ray = HalfLine([1, 0], [1, 0]);
    expect(RegionDimension(ray)).toBe(1);
    expect(ray.measure()).toBe(Infinity);
    expect(ray.contains([5, 0])).toBe(true);
    expect(ray.contains([0, 0])).toBe(false);
    expect(SignedRegionDistance(ray, [0, 0])).toBeCloseTo(1, 12);
    expect(SignedRegionDistance(ray, [3, 4])).toBeCloseTo(4, 12);

    const line = InfiniteLine([
      [0, 0],
      [1, 1],
    ]);
    expect(RegionDimension(line)).toBe(1);
    expect(line.contains([-5, -5])).toBe(true);
    expect(SignedRegionDistance(line, [1, 0])).toBeCloseTo(Math.SQRT1_2, 12);
  });

  it('evaluates Triangle (2-D & 3-D), SASTriangle, RegularPolygon, Polygon (with holes), and Simplex', () => {
    const sas = fixture.sympyExact.sasTriangle;
    const tSas = SASTriangle(sas.a, sas.gamma, sas.b);
    expect(RegionDimension(tSas)).toBe(2);
    expect(tSas.measure()).toBeCloseTo(sas.area, 12);
    expect(tSas.boundaryMeasure()).toBeCloseTo(sas.perimeter, 12);
    expect(tSas.contains([1, 0.5])).toBe(true);
    expect(SignedRegionDistance(tSas, [1, 0.5])).toBeLessThan(0);

    const tri3 = Triangle([
      [0, 0, 0],
      [2, 0, 0],
      [0, 3, 0],
    ]);
    expect(tri3.dimension).toBe(2);
    expect(tri3.embeddingDimension).toBe(3);
    expect(surfaceArea(tri3)).toBeCloseTo(3, 12);
    expect(SignedRegionDistance(tri3, [0.5, 0.5, 2])).toBeCloseTo(2, 12);

    const rpSpec = fixture.sympyExact.regularPolygon;
    const rp = RegularPolygon(rpSpec.n, rpSpec.radius);
    expect(rp.measure()).toBeCloseTo(rpSpec.area, 12);
    expect(rp.boundaryMeasure()).toBeCloseTo(rpSpec.perimeter, 12);

    const polyHole = Polygon(
      [
        [0, 0],
        [4, 0],
        [4, 4],
        [0, 4],
      ],
      [
        [
          [1, 1],
          [3, 1],
          [3, 3],
          [1, 3],
        ],
      ]
    );
    expect(polyHole.measure()).toBeCloseTo(12, 12);
    expect(polyHole.contains([0.5, 0.5])).toBe(true);
    expect(polyHole.contains([2, 2])).toBe(false);
    expect(SignedRegionDistance(polyHole, [2, 2])).toBeCloseTo(1, 12);

    // 4-D standard simplex: volume = 1/24.
    const simp4 = Simplex([
      [0, 0, 0, 0],
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ]);
    expect(RegionDimension(simp4)).toBe(4);
    expect(simp4.measure()).toBeCloseTo(1 / 24, 12);
    expect(simp4.contains([0.1, 0.1, 0.1, 0.1])).toBe(true);
    expect(simp4.contains([0.5, 0.5, 0.5, 0.5])).toBe(false);

    // Region() wraps Polyshape transparently.
    const wrapped = Region(
      polyshape([
        [0, 0],
        [3, 0],
        [3, 2],
        [0, 2],
      ])
    );
    expect(wrapped.measure()).toBeCloseTo(6, 12);
    expect(wrapped.contains([1.5, 1])).toBe(true);
  });
});

describe('Platonic solids, Polyhedron (convex & non-convex), MeshRegion, and ImplicitRegion', () => {
  it('matches SymPy 1.14 exact volume and surfaceArea for Hexahedron, Dodecahedron, and Icosahedron', () => {
    const hex = Hexahedron();
    expect(RegionDimension(hex)).toBe(3);
    expect(volume(hex)).toBeCloseTo(1, 12);
    expect(surfaceArea(hex)).toBeCloseTo(6, 12);
    expect(hex.contains([0, 0, 0])).toBe(true);
    expect(hex.contains([1, 0, 0])).toBe(false);
    expect(SignedRegionDistance(hex, [0, 0, 0])).toBeCloseTo(-0.5, 12);
    expect(SignedRegionDistance(hex, [1.5, 0, 0])).toBeCloseTo(1, 12);

    const dod = Dodecahedron();
    expect(dod.vertices.length).toBe(20);
    expect(dod.faces.length).toBe(12);
    expect(volume(dod)).toBeCloseTo(fixture.sympyExact.dodecahedron.volume, 11);
    expect(surfaceArea(dod)).toBeCloseTo(fixture.sympyExact.dodecahedron.surfaceArea, 11);
    expect(dod.contains([0, 0, 0])).toBe(true);
    expect(dod.contains([5, 5, 5])).toBe(false);

    const ico = Icosahedron();
    expect(ico.vertices.length).toBe(12);
    expect(ico.faces.length).toBe(20);
    expect(volume(ico)).toBeCloseTo(fixture.sympyExact.icosahedron.volume, 11);
    expect(surfaceArea(ico)).toBeCloseTo(fixture.sympyExact.icosahedron.surfaceArea, 11);
    expect(ico.contains([0, 0, 0])).toBe(true);
    expect(SignedRegionDistance(ico, [0, 0, 0])).toBeLessThan(0);

    // Custom center & radius.
    const icoScaled = Icosahedron({ center: [10, 0, 0], edgeLength: 2 });
    expect(volume(icoScaled)).toBeCloseTo(fixture.sympyExact.icosahedron.volume * 8, 10);
    expect(icoScaled.contains([10, 0, 0])).toBe(true);
  });

  it('computes exact volume, surfaceArea, containment, and signedDistance for a NON-CONVEX L-prism Polyhedron', () => {
    // Extrude 2-D L-shape ([0,0],[2,0],[2,1],[1,1],[1,2],[0,2]) from z=0 to z=2.
    // Area of base = 3, height = 2 => exact volume = 6, perimeter = 8 => surfaceArea = 2*3 + 8*2 = 22.
    const base = [
      [0, 0],
      [2, 0],
      [2, 1],
      [1, 1],
      [1, 2],
      [0, 2],
    ];
    const verts: number[][] = [
      ...base.map(([x, y]) => [x!, y!, 0]),
      ...base.map(([x, y]) => [x!, y!, 2]),
    ];
    // Triangulated bottom (CW looking from +z => outward -z) & top (CCW => outward +z) + 6 side quads.
    const faces: number[][] = [
      // Bottom (z=0, normal -z): two rectangles [0,1,2,3] & [0,3,4,5] reversed
      [0, 3, 2, 1],
      [0, 5, 4, 3],
      // Top (z=2, normal +z)
      [6, 7, 8, 9],
      [6, 9, 10, 11],
      // Side walls (outward CCW)
      [0, 1, 7, 6],
      [1, 2, 8, 7],
      [2, 3, 9, 8],
      [3, 4, 10, 9],
      [4, 5, 11, 10],
      [5, 0, 6, 11],
    ];
    const lPrism = Polyhedron(verts, faces);
    expect(volume(lPrism)).toBeCloseTo(6, 12);
    expect(surfaceArea(lPrism)).toBeCloseTo(22, 12);
    expect(lPrism.contains([0.5, 0.5, 1])).toBe(true);
    expect(lPrism.contains([1.5, 0.5, 1])).toBe(true);
    // Point inside the concave cutout [1.5, 1.5, 1] MUST be outside!
    expect(lPrism.contains([1.5, 1.5, 1])).toBe(false);
    expect(SignedRegionDistance(lPrism, [1.5, 1.5, 1])).toBeCloseTo(0.5, 11);
    expect(SignedRegionDistance(lPrism, [0.5, 0.5, 1])).toBeCloseTo(-0.5, 11);
  });

  it('evaluates MeshRegion (2-D & 3-D) and ImplicitRegion accurately', () => {
    const mesh2 = MeshRegion(
      [
        [0, 0],
        [2, 0],
        [2, 2],
        [0, 2],
      ],
      [
        [0, 1, 2],
        [0, 2, 3],
      ]
    );
    expect(mesh2.measure()).toBeCloseTo(4, 12);
    expect(mesh2.boundaryMeasure()).toBeCloseTo(8, 12);
    expect(mesh2.contains([1, 1])).toBe(true);
    expect(mesh2.signedDistance([1, 1])).toBeCloseTo(-1, 12);
    expect(mesh2.signedDistance([3, 1])).toBeCloseTo(1, 12);

    const imp = ImplicitRegion(
      ([x, y]) => x! * x! + y! * y! <= 1,
      [
        [-1, 1],
        [-1, 1],
      ]
    );
    expect(imp.contains([0.5, 0.5])).toBe(true);
    expect(imp.contains([0.9, 0.9])).toBe(false);
    expect(imp.measure()).toBeCloseTo(Math.PI, 1);
  });
});

describe('Boolean & Transformed Regions, RandomPoint, RandomPointConfiguration, GeometricScene, FindGeometricConjectures', () => {
  it('evaluates RegionUnion, RegionDifference, BooleanRegion, and TransformedRegion', () => {
    const sq1 = Polygon([
      [0, 0],
      [2, 0],
      [2, 2],
      [0, 2],
    ]);
    const sq2 = Polygon([
      [1, 1],
      [3, 1],
      [3, 3],
      [1, 3],
    ]);
    const u = RegionUnion(sq1, sq2);
    const diff = RegionDifference(sq1, sq2);
    expect(u.measure()).toBeCloseTo(7, 11);
    expect(diff.measure()).toBeCloseTo(3, 11);
    expect(diff.contains([0.5, 0.5])).toBe(true);
    expect(diff.contains([1.5, 1.5])).toBe(false);

    const xorReg = BooleanRegion((a, b) => a !== b, [sq1, sq2]);
    expect(xorReg.contains([0.5, 0.5])).toBe(true);
    expect(xorReg.contains([1.5, 1.5])).toBe(false);
    expect(xorReg.contains([2.5, 2.5])).toBe(true);

    // TransformedRegion scales measure exactly by |det(A)|.
    const scaledDisk = TransformedRegion(Disk([0, 0], 1), ScalingTransform([2, 3]));
    expect(scaledDisk.measure()).toBeCloseTo(6 * Math.PI, 12);
    expect(scaledDisk.contains([1.5, 0])).toBe(true);
    expect(scaledDisk.contains([0, 2.5])).toBe(true);
    expect(scaledDisk.contains([2.5, 0])).toBe(false);

    const movedBall = TransformedRegion(Ball([0, 0, 0], 1), TranslationTransform([5, 0, 0]));
    expect(movedBall.measure()).toBeCloseTo((4 / 3) * Math.PI, 12);
    expect(movedBall.contains([5, 0, 0])).toBe(true);
    expect(SignedRegionDistance(movedBall, [7, 0, 0])).toBeCloseTo(1, 12);

    const rotCube = TransformedRegion(Hexahedron(), Rotation.from_euler('z', Math.PI / 4));
    expect(volume(rotCube)).toBeCloseTo(1, 12);
    expect(surfaceArea(rotCube)).toBeCloseTo(6, 12);

    const affTri = TransformedRegion(
      Triangle([
        [0, 0],
        [1, 0],
        [0, 1],
      ]),
      AffineTransform(
        [
          [2, 1],
          [0, 3],
        ],
        [1, 1]
      )
    );
    expect(affTri.measure()).toBeCloseTo(3, 12);
  });

  it('draws deterministic seeded samples from RandomPoint and RandomPointConfiguration', () => {
    const d = Disk([1, 2], 3);
    const ptsA = RandomPoint(d, 50, { seed: 12345 });
    const ptsB = RandomPoint(d, 50, { seed: 12345 });
    expect(ptsA).toEqual(ptsB);
    expect(ptsA.length).toBe(50);
    for (const p of ptsA) expect(d.contains(p)).toBe(true);

    const single = RandomPoint(Icosahedron(), undefined, { seed: 9 });
    expect(single.length).toBe(3);
    expect(Icosahedron().contains(single)).toBe(true);

    const pois = RandomPointConfiguration({ type: 'poisson', intensity: 5 }, d, { seed: 7 });
    expect(pois.dimension).toBe(2);
    expect(pois.points.length).toBeGreaterThan(20);
    for (const p of pois.points) expect(d.contains(p)).toBe(true);

    const bin = RandomPointConfiguration({ type: 'binomial', count: 25 }, d, { seed: 7 });
    expect(bin.points.length).toBe(25);

    const hc = RandomPointConfiguration({ type: 'hardcore', intensity: 4, radius: 0.4 }, d, {
      seed: 11,
    });
    for (let i = 0; i < hc.points.length; i++) {
      for (let j = i + 1; j < hc.points.length; j++) {
        const dist = Math.hypot(
          hc.points[i]![0]! - hc.points[j]![0]!,
          hc.points[i]![1]! - hc.points[j]![1]!
        );
        expect(dist).toBeGreaterThanOrEqual(0.4 - 1e-12);
      }
    }

    const thom = RandomPointConfiguration(
      { type: 'thomas', parentIntensity: 1, clusterMean: 4, sigma: 0.2 },
      d,
      { seed: 13 }
    );
    for (const p of thom.points) expect(d.contains(p)).toBe(true);
  });

  it('constructs GeometricScene and discovers conjectures with FindGeometricConjectures', () => {
    // Square ABCD with center M: diagonals perpendicular, M midpoint of AC and BD, ABCD concyclic.
    const scene = GeometricScene(
      {
        A: [0, 0],
        B: [2, 0],
        C: [2, 2],
        D: [0, 2],
        M: [1, 1],
      },
      [
        { type: 'midpoint', point: 'M', segment: ['A', 'C'] },
        {
          type: 'perpendicular',
          lines: [
            ['A', 'C'],
            ['B', 'D'],
          ],
        },
        { type: 'concyclic', points: ['A', 'B', 'C', 'D'] },
      ]
    );
    expect(scene.isValid()).toBe(true);

    const found = FindGeometricConjectures(scene);
    const types = new Set(found.conclusions.map((c) => c.type));
    expect(types.has('Collinear')).toBe(true);
    expect(types.has('Midpoint')).toBe(true);
    expect(types.has('EqualDistance')).toBe(true);
    expect(types.has('Parallel')).toBe(true);
    expect(types.has('Perpendicular')).toBe(true);
    expect(types.has('Concyclic')).toBe(true);

    // Numeric constraint realization from symbolic point names.
    const solved = GeometricScene(
      ['P', 'Q', 'M'],
      [
        { type: 'distance', points: ['P', 'Q'], value: 2 },
        { type: 'midpoint', point: 'M', segment: ['P', 'Q'] },
      ],
      { seed: 42 }
    );
    expect(solved.isValid(1e-4)).toBe(true);
  });
});
