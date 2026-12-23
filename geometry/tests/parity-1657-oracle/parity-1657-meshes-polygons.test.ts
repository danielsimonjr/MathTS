/**
 * Issue #1657, meshes, polygons and polyhedra. Expected values come from
 * `parity-1657-ref.py` (SciPy Delaunay and hulls); counts and measures of
 * the fractals, curves and decompositions are checked against their formulas.
 */
import { describe, it, expect } from 'vitest';
import {
  Circle,
  Polygon,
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
  nearestMeshCells,
  octahedron,
  outerPolygon,
  outerPolyhedron,
  parallelepiped,
  parallelogram,
  peanoCurve,
  polygonCoordinates,
  polyhedronCoordinates,
  polyhedronDecomposition,
  polyhedronGenus,
  prism,
  pyramid,
  randomPolygon,
  randomPolyhedron,
  reconstructionMesh,
  rectangle,
  refineMesh,
  regionBoundary,
  regionMoment,
  regionSymmetricDifference,
  remesh,
  repairMesh,
  ripleyRassonRegion,
  sierpinskiCurve,
  sierpinskiMesh,
  simplePolygonQ,
  simplePolyhedronQ,
  simplifyMesh,
  sphere,
} from '../../src/index';
import { createMeshRegion } from '../../src/regions/meshes-polyhedra';
import ref from './parity-1657-ref.json';

function close(a: number, b: number, tol = 1e-12): void {
  expect(Math.abs(a - b)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(b)));
}
const closeAll = (a: readonly number[], b: readonly number[], tol?: number): void => {
  expect(a.length).toBe(b.length);
  b.forEach((x, i) => close(a[i], x, tol));
};
const sum = (a: readonly number[]): number => a.reduce((s, x) => s + x, 0);
const distance = (a: readonly number[], b: readonly number[]): number =>
  Math.hypot(...a.map((x, i) => x - b[i]));

const flat = createMeshRegion(ref.mesh2.points, { 2: ref.mesh2.cells }, 'mesh', 2);
const solid = createMeshRegion(ref.mesh3.points, { 3: ref.mesh3.cells }, 'mesh', 3);

/** Square frame: a unit hole in a 3 x 3 square. */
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

/** Triangulated box with outward faces. */
function box(
  lo: readonly number[],
  hi: readonly number[],
  inward = false
): { vertices: number[][]; faces: number[][] } {
  const vertices = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [
    k & 1 ? hi[0] : lo[0],
    k & 2 ? hi[1] : lo[1],
    k & 4 ? hi[2] : lo[2],
  ]);
  const faces = [
    [0, 2, 3, 1],
    [4, 5, 7, 6],
    [0, 1, 5, 4],
    [2, 6, 7, 3],
    [0, 4, 6, 2],
    [1, 3, 7, 5],
  ];
  return { vertices, faces: inward ? faces.map((f) => [...f].reverse()) : faces };
}

/** Square ring (a polyhedral torus) of volume 8. */
function ring(): { vertices: number[][]; faces: number[][] } {
  const loops = [
    [
      [0, 0],
      [3, 0],
      [3, 3],
      [0, 3],
    ],
    [
      [1, 1],
      [2, 1],
      [2, 2],
      [1, 2],
    ],
  ];
  const vertices = [0, 1].flatMap((z) => loops.flatMap((l) => l.map(([x, y]) => [x, y, z])));
  const faces: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    faces.push(
      [i, i + 4, j + 4, j],
      [i + 8, j + 8, j + 12, i + 12],
      [i, j, j + 8, i + 8],
      [i + 4, i + 12, j + 12, j + 4]
    );
  }
  return { vertices, faces };
}

describe('mesh cells', () => {
  it('counts, lists and indexes cells (rows 4, 6, 11, 14)', () => {
    const n = ref.mesh2.cells.length;
    expect(meshCellCount(flat)).toEqual([12, ref.mesh2.edgeCount, n]);
    expect(meshCellCount(flat, 1)).toBe(ref.mesh2.edgeCount);
    expect(meshCells(flat, 2)).toEqual(ref.mesh2.cells);
    expect(meshCells(flat, [2, 3])).toEqual(ref.mesh2.cells[3]);
    expect(meshCoordinates(flat)).toEqual(ref.mesh2.points);
    expect(meshCellIndex(flat, [2, 'All'])).toHaveLength(n);
    expect(meshCellIndex(flat, { vertices: [...ref.mesh2.cells[5]].reverse() })).toEqual([[2, 5]]);
    expect(meshCellIndex(flat, { vertices: [0] })).toEqual([[0, 0]]);
    const [v, e, f, c] = meshCellCount(solid);
    // Euler characteristic of a ball.
    expect([v - e + f - c, c]).toEqual([1, ref.mesh3.cells.length]);
    expect(() => meshCells(flat, [2, 999])).toThrow(RangeError);
    expect(meshCellCount(flat, 3)).toBe(0);
    expect(() => meshCellCount(flat, 4)).toThrow(RangeError);
    expect(() => meshCells(3 as never)).toThrow(TypeError);
  });

  it('measures cells (rows 1, 3, 9, 10)', () => {
    closeAll(meshCellMeasure(flat), ref.mesh2.area);
    closeAll(meshCellMeasure(solid), ref.mesh3.volume);
    closeAll(meshCellCentroid(flat).flat(), ref.mesh2.centroid.flat());
    closeAll(meshCellQuality(flat), ref.mesh2.quality);
    close(maxCellMeasure(flat), Math.max(...ref.mesh2.area));
    close(maxCellMeasure(solid, 3), Math.max(...ref.mesh3.volume));
    const [i, j] = meshCells(flat, [1, 0]);
    close(meshCellMeasure(flat, [1, 0]), distance(ref.mesh2.points[i], ref.mesh2.points[j]));
    expect(meshCellMeasure(flat, [0, 0])).toBe(1);
    const regular = createMeshRegion(
      [
        [1, 1, 1],
        [1, -1, -1],
        [-1, 1, -1],
        [-1, -1, 1],
      ],
      { 3: [[0, 1, 2, 3]] },
      'mesh',
      3
    );
    close(meshCellQuality(regular, [3, 0]), 1);
    close(
      meshCellMeasure(
        createMeshRegion(
          [
            [0, 0],
            [2, 0],
            [2, 1],
            [0, 1],
          ],
          { 2: [[0, 1, 2, 3]] },
          'mesh',
          2
        ),
        [2, 0]
      ),
      2
    );
  });

  it('gives primitives and nearest cells (rows 15, 22)', () => {
    const p = meshPrimitives(flat, [2, 1]);
    expect(p).toEqual({
      type: 'Triangle',
      points: ref.mesh2.cells[1].map((i) => ref.mesh2.points[i]),
    });
    expect(meshPrimitives(solid)[0].type).toBe('Tetrahedron');
    expect(meshPrimitives(flat, 1).every((e) => e.type === 'Line' && e.points.length === 2)).toBe(
      true
    );
    ref.mesh2.find.points.forEach((q, i) => expect(nearestMeshCells(flat, q)).toEqual([[2, i]]));
    const unit = createMeshRegion(
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
      {
        2: [
          [0, 1, 2],
          [0, 2, 3],
        ],
      },
      'mesh',
      2
    );
    // A point of the shared diagonal is equally near to both triangles.
    expect(nearestMeshCells(unit, [0.5, 0.5])).toEqual([
      [2, 0],
      [2, 1],
    ]);
    expect(nearestMeshCells(unit, [2, -1], 0)).toEqual([[0, 1]]);
    expect(() => nearestMeshCells(unit, [NaN, 0])).toThrow();
  });

  it('meshRegionQ (row 18)', () => {
    expect([flat, solid, regionBoundary(rectangle([0, 0, 0], [1, 1, 1]))].map(meshRegionQ)).toEqual(
      [true, true, true]
    );
    expect([rectangle(), null, 3, {}, { kind: 'mesh' }].map(meshRegionQ)).toEqual([
      false,
      false,
      false,
      false,
      false,
    ]);
  });

  it('annotates cells (rows 5, 7, 8, 12, 13)', () => {
    const labelled = meshCellLabel(flat, [
      { cells: 2, value: 'Measure' },
      { cells: [2, 1], value: 'corner' },
      { cells: 0, value: ({ cell }) => cell[1] * 10 },
    ]);
    close(meshCellLabel(labelled, [2, 0]) as number, ref.mesh2.area[0]);
    expect(meshCellLabel(labelled, [2, 1])).toBe('corner');
    expect(meshCellLabel(labelled, [0, 4])).toBe(40);
    expect(meshCellLabel(labelled, [1, 0])).toBeUndefined();
    expect(meshCellLabel(labelled)).toHaveLength(12 + ref.mesh2.cells.length);
    // The input mesh stays as it was.
    expect(meshCellLabel(flat)).toEqual([]);

    const marked = meshCellMarker(flat, [{ cells: [2, [0, 2]], value: 7 }]);
    expect(meshCellMarker(marked).slice(0, 4)).toEqual([7, 0, 7, 0]);
    expect(meshCellMarker(marked, [1, 0])).toBe(0);
    expect(() => meshCellMarker(flat, [{ cells: 2, value: 1.5 }])).toThrow();

    const styled = meshCellStyle(flat, [
      { cells: 2, value: { fill: 'red', opacity: 0.5 } },
      { cells: [2, 0], value: { fill: 'blue' } },
    ]);
    expect(meshCellStyle(styled, [2, 0])).toEqual({ fill: 'blue', opacity: 0.5 });
    expect(meshCellStyle(styled, [2, 1])).toEqual({ fill: 'red', opacity: 0.5 });
    const lit = meshCellHighlight(styled, [{ cells: [2, 0], value: { stroke: 'gold' } }]);
    expect(meshCellHighlight(lit, [2, 0])).toEqual({ fill: 'blue', opacity: 0.5, stroke: 'gold' });
    expect(meshCellHighlight(lit, [2, 1])).toBeUndefined();
    expect(meshCellHighlight(lit)).toHaveLength(1);

    const drawn = meshCellShapeFunction(flat, [
      { cells: 2, value: (pts: number[][]) => `poly:${pts.length}` },
    ]);
    expect(meshCellShapeFunction(drawn, [2, 0])).toBe('poly:3');
    expect(meshCellShapeFunction(drawn, [0, 0])).toEqual(meshPrimitives(flat, [0, 0]));
  });
});

describe('mesh refinement (rows 1, 16, 17)', () => {
  const shape = Polygon([
    [0, 0],
    [4, 0],
    [4, 1],
    [1, 1],
    [1, 3],
    [0, 3],
  ]);

  it('reaches bounds in the plane and keeps the area', () => {
    const m = refineMesh(shape, { maxCellMeasure: 0.05 });
    expect(maxCellMeasure(m)).toBeLessThanOrEqual(0.05 * (1 + 1e-12));
    close(sum(meshCellMeasure(m)), 6);
    const q = meshQualityGoal(shape, 0.6);
    expect(Math.min(...meshCellQuality(q))).toBeGreaterThanOrEqual(0.6);
    close(sum(meshCellMeasure(q)), 6);
    const near = meshRefinementFunction(
      shape,
      (v, a) => a > 0.01 && v[0][0] + v[1][0] + v[2][0] < 3
    );
    expect(meshCellCount(near, 2)).toBeGreaterThan(200);
    meshCellCentroid(near).forEach((c, i) => {
      if (c[0] < 1) expect(meshCellMeasure(near, [2, i])).toBeLessThanOrEqual(0.01);
    });
    expect(maxCellMeasure(near)).toBeGreaterThan(0.1);
  });

  it('refines tetrahedra, surfaces and curves conformingly', () => {
    const cube = refineMesh(rectangle([0, 0, 0], [1, 1, 1]), { maxCellMeasure: 0.02 });
    expect(maxCellMeasure(cube)).toBeLessThanOrEqual(0.02);
    close(sum(meshCellMeasure(cube)), 1);
    const [v, e, f, c] = meshCellCount(cube);
    expect(v - e + f - c).toBe(1);
    const line = refineMesh(createMeshRegion([[0], [3]], { 1: [[0, 1]] }, 'mesh', 1), {
      maxCellMeasure: 0.5,
    });
    expect(maxCellMeasure(line)).toBeLessThanOrEqual(0.5);
    close(sum(meshCellMeasure(line)), 3);
  });

  it('rejects impossible or invalid criteria', () => {
    expect(() => refineMesh(shape, { maxCellMeasure: 1e-6, maxCells: 1000 })).toThrow(RangeError);
    expect(() => meshQualityGoal(shape, 1)).toThrow(RangeError);
    expect(() => refineMesh(shape, { maxCellMeasure: -1 })).toThrow(RangeError);
    expect(() => refineMesh(shape, { maxCellMeasure: NaN })).toThrow();
    expect(() => meshRefinementFunction(shape, 3 as never)).toThrow(TypeError);
  });
});

describe('mesh surgery (rows 45, 74, 75, 90)', () => {
  it('remesh gives even cells of the same region', () => {
    const m = remesh(flat, { maxCellMeasure: 0.004 });
    close(sum(meshCellMeasure(m)), ref.hull.area2);
    expect(maxCellMeasure(m)).toBeLessThanOrEqual(0.004 * (1 + 1e-12));
    const cube = regionBoundary(rectangle([0, 0, 0], [1, 1, 1]));
    const s = remesh(cube, { maxCellMeasure: 0.03 });
    // The creases of the cube are kept, so its area and volume do not change.
    close(sum(meshCellMeasure(s)), 6, 1e-9);
    const [v, e, f] = meshCellCount(s);
    expect(v - e + f).toBe(2);
  });

  it('simplifyMesh collapses flat detail without error', () => {
    const fine = refineMesh(regionBoundary(rectangle([0, 0, 0], [1, 1, 1])), {
      maxCellMeasure: 0.02,
    });
    expect(meshCellCount(fine, 2)).toBeGreaterThan(200);
    const s = simplifyMesh(fine);
    expect(meshCellCount(s)).toEqual([8, 18, 12]);
    close(sum(meshCellMeasure(s)), 6);
    const ball = refineMesh(sphere([0, 0, 0], 1));
    const few = simplifyMesh(ball, { maxCellCount: 200, tolerance: 1 });
    expect(meshCellCount(few, 2)).toBeLessThanOrEqual(200);
    // A 200-face polyhedron close to the unit sphere: within 5 % of its area 4 pi.
    close(sum(meshCellMeasure(few)) / (4 * Math.PI), 1, 0.05);
    expect(() => simplifyMesh(ball, { tolerance: -1 })).toThrow(RangeError);
  });

  it('repairMesh merges vertices, drops bad cells and orients faces', () => {
    const { vertices, faces } = box([0, 0, 0], [1, 1, 1]);
    // Triangle soup with its own vertices per face, random winding, a repeat and a sliver.
    const soup = faces.flatMap((f) => [
      [f[0], f[1], f[2]],
      [f[0], f[2], f[3]],
    ]);
    const points = soup.flatMap((t) => t.map((i) => vertices[i].map((x) => x + 1e-13 * i)));
    const cells = soup.map((_, i) =>
      i % 3 === 0 ? [3 * i + 1, 3 * i, 3 * i + 2] : [3 * i, 3 * i + 1, 3 * i + 2]
    );
    const broken = createMeshRegion(
      [...points, [9, 9, 9]],
      { 2: [...cells, cells[0], [0, 0, 1]] },
      'mesh',
      3
    );
    const fixed = repairMesh(broken);
    expect(meshCellCount(fixed)).toEqual([8, 18, 12]);
    const volume = (m: typeof fixed): number =>
      sum(
        meshCells(m, 2).map((c) => {
          const [a, b, d] = c.map((i) => meshCoordinates(m)[i]);
          return (
            (a[0] * (b[1] * d[2] - b[2] * d[1]) -
              a[1] * (b[0] * d[2] - b[2] * d[0]) +
              a[2] * (b[0] * d[1] - b[1] * d[0])) /
            6
          );
        })
      );
    close(volume(fixed), 1, 1e-9);
    const open = createMeshRegion(vertices, { 2: soup.slice(2) }, 'mesh', 3);
    close(volume(repairMesh(open, { fillHoles: true })), 1);
    expect(() => repairMesh(open, { tolerance: -1 })).toThrow(RangeError);
  });

  it('reconstructionMesh joins samples of a curve or surface', () => {
    const n = 40;
    // Samples in shuffled order (7 is coprime to 40).
    const circle = Array.from({ length: n }, (_, i) => {
      const t = (2 * Math.PI * ((7 * i) % n)) / n;
      return [2 * Math.cos(t), Math.sin(t)];
    });
    const c = reconstructionMesh(circle);
    expect(meshCellCount(c)).toEqual([n, n]);
    const place = ([x, y]: number[]): number =>
      Math.round((n * Math.atan2(y, x / 2)) / (2 * Math.PI) + n) % n;
    for (const e of meshPrimitives(c, 1)) {
      expect([1, n - 1]).toContain(Math.abs(place(e.points[0]) - place(e.points[1])));
    }
    // Samples of a convex surface give the convex hull.
    const s = reconstructionMesh(ref.hull.spherePoints);
    expect(meshCellCount(s)).toEqual([150, 444, 296]);
    const vol = sum(
      meshCells(s, 2).map((t) => {
        const [a, b, d] = t.map((i) => meshCoordinates(s)[i]);
        return (
          (a[0] * (b[1] * d[2] - b[2] * d[1]) -
            a[1] * (b[0] * d[2] - b[2] * d[0]) +
            a[2] * (b[0] * d[1] - b[1] * d[0])) /
          6
        );
      })
    );
    close(vol, ref.hull.sphereVolume);
    expect(() =>
      reconstructionMesh([
        [0, 0],
        [1, 1],
      ])
    ).toThrow(RangeError);
  });
});

describe('fractals and space-filling curves (rows 2, 32, 86, 87)', () => {
  it('mengerMesh', () => {
    const carpet = mengerMesh(2, 2);
    expect(meshCellCount(carpet, 2)).toBe(64);
    close(sum(meshCellMeasure(carpet)), (8 / 9) ** 2);
    const sponge = mengerMesh(1);
    // 20 cubes have 120 faces; 24 pairs coincide, and the other 72 are on the surface.
    expect(meshCellCount(sponge)).toEqual([64, 144, 96, 20]);
    close(sum(meshCellMeasure(sponge)), 20 / 27);
    close(regionMoment(regionBoundary(sponge), [0, 0, 0]), 8);
    expect(meshCellCount(mengerMesh(2), 3)).toBe(400);
    expect(() => mengerMesh(-1)).toThrow(RangeError);
    expect(() => mengerMesh(1, 4)).toThrow(RangeError);
  });

  it('sierpinskiMesh', () => {
    const m = sierpinskiMesh(3);
    // Vertices (3^(n + 1) + 3) / 2, edges 3^(n + 1).
    expect(meshCellCount(m)).toEqual([42, 81, 27]);
    close(sum(meshCellMeasure(m)), (Math.sqrt(3) / 4) * (3 / 4) ** 3);
    const t = sierpinskiMesh(2, 3);
    // Vertices 2 * 4^n + 2, tetrahedra 4^n.
    expect([meshCellCount(t, 0), meshCellCount(t, 3)]).toEqual([34, 16]);
    close(sum(meshCellMeasure(t)), 2 ** -2 / (6 * Math.SQRT2));
    expect(() => sierpinskiMesh(1.5)).toThrow();
  });

  it('peanoCurve visits every grid point once in unit steps', () => {
    for (const [n, d] of [
      [1, 2],
      [3, 2],
      [2, 3],
    ]) {
      const p = peanoCurve(n, d);
      const side = 3 ** n - 1;
      expect(new Set(p.map((x) => x.map((t) => Math.round(t * side)).join())).size).toBe(
        3 ** (d * n)
      );
      for (let i = 1; i < p.length; i++) close(distance(p[i], p[i - 1]) * side, 1, 1e-10);
      expect([p[0], p[p.length - 1]]).toEqual([new Array(d).fill(0), new Array(d).fill(1)]);
    }
    expect(() => peanoCurve(0)).toThrow(RangeError);
  });

  it('sierpinskiCurve is a closed simple curve of the known length', () => {
    for (const n of [1, 2, 4]) {
      const p = sierpinskiCurve(n);
      expect(p).toHaveLength(4 ** (n + 1));
      const length = sum(p.map((q, i) => distance(q, p[(i + 1) % p.length])));
      // Length (2/3)(1 + sqrt 2) 2^n - (1/3)(2 - sqrt 2) 2^-n, scaled to touch the unit square.
      const scale = 2 ** (n + 2) / (2 ** (n + 2) - 2);
      close(
        length,
        ((2 / 3) * (1 + Math.SQRT2) * 2 ** n - ((2 - Math.SQRT2) / 3) * 2 ** -n) * scale
      );
      expect(simplePolygonQ(p)).toBe(true);
      expect(Math.min(...p.flat())).toBe(0);
      expect(Math.max(...p.flat())).toBe(1);
    }
  });
});

describe('polygons and polyhedra', () => {
  const hollow = (() => {
    const [a, b] = [box([0, 0, 0], [3, 3, 3]), box([1, 1, 1], [2, 2, 2], true)];
    return {
      vertices: [...a.vertices, ...b.vertices],
      faces: [...a.faces, ...b.faces.map((f) => f.map((i) => i + 8))],
    };
  })();

  it('outer parts and coordinates (rows 27, 28, 36, 37)', () => {
    close(outerPolygon(frame).measure(), 9);
    expect(outerPolygon(frame).contains([1.5, 1.5])).toBe(true);
    expect(polygonCoordinates(frame)).toHaveLength(8);
    expect(
      polygonCoordinates([
        [0, 0],
        [1, 0],
        [0, 1],
      ])
    ).toEqual([
      [0, 0],
      [1, 0],
      [0, 1],
    ]);
    close(outerPolyhedron(hollow).measure(), 27);
    expect(outerPolyhedron(hollow).contains([1.5, 1.5, 1.5])).toBe(true);
    expect(polyhedronCoordinates(hollow)).toEqual(hollow.vertices);
    expect(() =>
      outerPolygon([
        [0, 0],
        [1, 1],
      ])
    ).toThrow(RangeError);
    expect(() => polygonCoordinates(Circle([0, 0], 1) as never)).toThrow();
  });

  it('genus and simplicity (rows 39, 88, 89)', () => {
    expect([box([0, 0, 0], [1, 1, 1]), ring(), hollow].map((p) => polyhedronGenus(p))).toEqual([
      0, 1, 0,
    ]);
    expect([box([0, 0, 0], [1, 1, 1]), ring(), hollow].map((p) => simplePolyhedronQ(p))).toEqual([
      true,
      false,
      false,
    ]);
    expect(
      simplePolygonQ([
        [0, 0],
        [2, 0],
        [2, 2],
        [0, 2],
      ])
    ).toBe(true);
    expect(
      simplePolygonQ([
        [0, 0],
        [2, 2],
        [2, 0],
        [0, 2],
      ])
    ).toBe(false);
    expect(
      simplePolygonQ([
        [0, 0],
        [2, 0],
        [1, 0],
        [1, 1],
      ])
    ).toBe(false);
    expect(simplePolygonQ(frame)).toBe(false);
    expect(simplePolygonQ(Circle([0, 0], 1) as never)).toBe(false);
  });

  it('polyhedronDecomposition (row 38)', () => {
    const star = randomPolyhedron(10, { kind: 'starShaped', seed: 3 });
    for (const [p, v] of [
      [ring(), 8],
      [star, star.measure()],
      [hollow, 26],
    ] as const) {
      const parts = polyhedronDecomposition(p);
      close(sum(parts.map((q) => q.measure())), v, 1e-9);
      for (const q of parts) expect(q.convex).toBe(true);
    }
    expect(polyhedronDecomposition(ring())).toHaveLength(4);
    expect(polyhedronDecomposition(box([0, 0, 0], [1, 1, 1]))).toHaveLength(1);
    const tets = polyhedronDecomposition(ring(), { method: 'simplex' });
    expect(tets.every((t) => polyhedronCoordinates(t).length === 4)).toBe(true);
    close(sum(tets.map((q) => q.measure())), 8, 1e-9);
  });

  it('constructors have their textbook volumes (rows 26, 29, 30, 41, 42)', () => {
    close(octahedron(2).measure(), (Math.SQRT2 / 3) * 8);
    close(octahedron(1, { center: [1, 2, 3], angles: [0.3, 1] }).measure(), Math.SQRT2 / 3);
    expect(polyhedronCoordinates(octahedron(Math.SQRT2)).map((v) => Math.hypot(...v))).toEqual(
      new Array(6).fill(expect.closeTo(1, 12))
    );
    // Volume |det| = 25 of the edge vectors; area |cross product| = sqrt(3).
    close(
      parallelepiped(
        [1, 1, 1],
        [
          [3, 1, 0],
          [0, 2, 1],
          [1, 0, 4],
        ]
      ).measure(),
      25
    );
    close(
      parallelepiped(
        [0, 0, 0],
        [
          [1, 1, 0],
          [0, 1, 1],
        ]
      ).measure(),
      Math.sqrt(3)
    );
    close(parallelogram().measure(), 1);
    close(
      parallelogram(
        [1, 1],
        [
          [2, 1],
          [-1, 3],
        ]
      ).measure(),
      7
    );
    close(
      prism([
        [0, 0, 0],
        [2, 0, 0],
        [0, 2, 0],
        [1, 0, 3],
        [3, 0, 3],
        [1, 2, 3],
      ]).measure(),
      6
    );
    close(
      pyramid([
        [0, 0, 0],
        [2, 0, 0],
        [2, 2, 0],
        [0, 2, 0],
        [5, 5, 3],
      ]).measure(),
      4
    );
    expect(() => octahedron(0)).toThrow(RangeError);
    expect(() =>
      parallelepiped(
        [0, 0],
        [
          [1, 1],
          [2, 2],
        ]
      )
    ).toThrow(RangeError);
    expect(() =>
      pyramid([
        [0, 0, 0],
        [2, 0, 0],
        [2, 2, 1],
        [0, 2, 0],
        [5, 5, 3],
      ])
    ).toThrow(RangeError);
    expect(() =>
      prism([
        [0, 0, 0],
        [2, 0, 0],
        [0, 2, 0],
        [1, 0, 3],
        [3, 0, 3],
        [1, 2, NaN],
      ])
    ).toThrow();
  });

  it('ripleyRassonRegion scales the hull to an unbiased content (row 78)', () => {
    const p = ref.mesh2.points;
    close(ripleyRassonRegion(p).measure(), ref.hull.area2 / (1 - ref.hull.count2 / 12));
    const q = ref.nearest.data;
    close(ripleyRassonRegion(q).measure(), ref.hull.volume3 / (1 - ref.hull.count3 / 60), 1e-10);
    expect(() =>
      ripleyRassonRegion([
        [0, 0],
        [1, 0],
        [0, 1],
      ])
    ).toThrow(RangeError);
    expect(() =>
      ripleyRassonRegion([
        [0, 0],
        [1, 1],
        [2, 2],
        [3, 3],
        [4, 4],
      ])
    ).toThrow(RangeError);
  });

  it('random shapes have the requested properties and are reproducible (rows 43, 44)', () => {
    const turn = (a: number[], b: number[], c: number[]): number =>
      (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    for (const seed of [1, 2, 3]) {
      const v = polygonCoordinates(randomPolygon(15, { seed }));
      expect(v).toHaveLength(15);
      // No two edges without a common corner may meet.
      for (let i = 0; i < 15; i++) {
        for (let j = i + 2; j < 15; j++) {
          if (i === 0 && j === 14) continue;
          const [a, b, c, d] = [v[i], v[i + 1], v[j], v[(j + 1) % 15]];
          expect(turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0).toBe(
            false
          );
        }
      }
      const w = polygonCoordinates(randomPolygon(12, { kind: 'convex', seed }));
      expect(w.every((b, i) => turn(w[(i + 11) % 12], b, w[(i + 1) % 12]) > 0)).toBe(true);
      expect(simplePolygonQ(randomPolygon(12, { kind: 'starShaped', seed }))).toBe(true);
      const h = randomPolyhedron(12, { seed });
      expect([polyhedronCoordinates(h).length, h.convex, h.contains([0, 0, 0])]).toEqual([
        12,
        true,
        true,
      ]);
      const s = randomPolyhedron(12, { kind: 'starShaped', seed });
      expect([simplePolyhedronQ(s), s.contains([0, 0, 0])]).toEqual([true, true]);
    }
    expect(polygonCoordinates(randomPolygon(9, { seed: 5 }))).toEqual(
      polygonCoordinates(randomPolygon(9, { seed: 5 }))
    );
    expect(polygonCoordinates(randomPolygon(9, { seed: 5 }))).not.toEqual(
      polygonCoordinates(randomPolygon(9, { seed: 6 }))
    );
    expect(() => randomPolygon(2)).toThrow(RangeError);
    expect(() => randomPolyhedron(3.5)).toThrow();
    expect(() => randomPolygon(5, { kind: 'round' as never })).toThrow();
  });

  it('regionSymmetricDifference of polyhedra is a polyhedron (row 72)', () => {
    const d = regionSymmetricDifference(
      rectangle([0, 0, 0], [2, 2, 2]),
      rectangle([1, 1, 1], [3, 3, 3])
    );
    close(d.measure(), 14);
    expect([
      d.contains([0.5, 0.5, 0.5]),
      d.contains([1.5, 1.5, 1.5]),
      d.contains([2.5, 2.5, 2.5]),
    ]).toEqual([true, false, true]);
  });
});
