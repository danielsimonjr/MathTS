/**
 * Geometry rows of issue #1669: shapes, booleans, transforms, multi-cell solids,
 * solids of revolution, nearest entities, geometry files, and their meshes.
 *
 * Expected values come from `gen_pde_1669_reference.py` (NumPy, SciPy, GNU Octave) or
 * from the closed form next to the assertion. Numbers of faces, edges and vertices
 * are counted by hand on the solid.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  type PDEGeometry,
  FEMesh,
  addCell,
  decsg,
  fegeometry,
  generateMesh,
  geometryFromEdges,
  geometryIntersect,
  geometryRotate,
  geometryScale,
  geometrySubtract,
  geometryTranslate,
  geometryUnion,
  geometryVolume,
  mergeCells,
  multicuboid,
  multicylinder,
  multisphere,
  nearestEdge,
  nearestFace,
  pdearcl,
  pdecirc,
  pdeellip,
  pdepoly,
  pderect,
  revolve,
  triangulation,
  wgeom,
} from '../../../src/index.js';
import reference from './pde-1669-reference.json' with { type: 'json' };

const ref = reference.geometry;
const { PI } = Math;

const relative = (actual: number, expected: number): number =>
  Math.abs(actual - expected) / Math.abs(expected);

/** Call with arguments that the types reject. */
const callWith = (fn: (...args: never[]) => unknown, ...args: unknown[]): unknown =>
  (fn as (...a: unknown[]) => unknown)(...args);

const topology = (g: PDEGeometry): number[] => [g.NumCells, g.NumFaces, g.NumEdges, g.NumVertices];

const circle = (x: number, y: number, r: number): PDEGeometry =>
  geometryFromEdges(decsg(pdecirc(x, y, r).gd).dl);
const rectangle = (...xy: number[]): PDEGeometry => geometryFromEdges(decsg(pderect(xy).gd).dl);
const box = (lo: number, hi: number): PDEGeometry =>
  fegeometry({ shape: 'cuboid', x: [lo, hi], y: [lo, hi], z: [lo, hi] });

/**
 * Check that a mesh is conforming (each inner element face joins two elements, and the
 * rest are the boundary faces) and that each boundary triangle has a face ID.
 */
function expectConforming(g: PDEGeometry, mesh: FEMesh): void {
  const count = new Map<string, number>();
  for (let e = 1; e <= mesh.NumElements; e++) {
    const nodes = mesh.elementNodeIds(e).slice(0, 4);
    for (let k = 0; k < 4; k++) {
      const key = nodes
        .filter((_, i) => i !== k)
        .sort((a, b) => a - b)
        .join();
      count.set(key, (count.get(key) ?? 0) + 1);
    }
  }
  expect(Math.max(...count.values())).toBe(2);
  const boundary = [...count.values()].filter((c) => c === 1).length;
  expect(mesh.BoundaryFaces.length).toBe(boundary);
  // Each outer face of the geometry has mesh triangles, and no inner face has
  const outer = g.Faces.filter((f) => f.cells.length === 1).map((f) => f.id);
  expect([...new Set(mesh.BoundaryFaces.map((f) => f.faceID))].sort((a, b) => a - b)).toEqual(
    outer
  );
  expect(Math.min(...mesh.elementQuality())).toBeGreaterThan(0.05);
}

describe('CSG shape columns', () => {
  it('pdecirc, pdeellip, pdepoly and pderect give the documented columns', () => {
    expect(pdecirc(1, 2, 3)).toEqual({ gd: [1, 1, 2, 3], label: 'C1' });
    expect(pdeellip(1, 2, 3, 4, 0.5, 'EL')).toEqual({ gd: [4, 1, 2, 3, 4, 0.5], label: 'EL' });
    expect(pdepoly([0, 1, 1], [0, 0, 2])).toEqual({ gd: [2, 3, 0, 1, 1, 0, 0, 2], label: 'P1' });
    const r = { gd: [3, 4, -1, 2, 2, -1, 0, 0, 5, 5], label: 'R1' };
    expect(pderect([-1, 2, 0, 5])).toEqual(r);
    expect(pderect([2, -1, 5, 0])).toEqual(r);
  });

  it('decsg accepts the columns', () => {
    expect(circle(1, 1, 2).area()).toBeCloseTo(4 * PI, 12);
    const ellipse = geometryFromEdges(decsg(pdeellip(0, 0, 3, 2, 0.4).gd).dl);
    expect(ellipse.area()).toBeCloseTo(6 * PI, 12);
    // Exact extremes of the turned ellipse: sqrt(a² cos² φ + b² sin² φ)
    const [[, xMax], [, yMax]] = ellipse.bounds();
    expect(xMax).toBeCloseTo(Math.hypot(3 * Math.cos(0.4), 2 * Math.sin(0.4)), 12);
    expect(yMax).toBeCloseTo(Math.hypot(3 * Math.sin(0.4), 2 * Math.cos(0.4)), 12);
    const triangle = decsg(pdepoly([0, 4, 0], [0, 0, 3]).gd);
    expect(geometryFromEdges(triangle.dl).area()).toBeCloseTo(6, 13);
  });

  it('decsg splits curves at an ellipse', () => {
    const shapes = [pdeellip(0, 0, 2, 1, 0, 'A'), pdeellip(0, 0, 1, 2, 0, 'B')];
    const gd = shapes[0].gd.map((_, i) => shapes.map((s) => s.gd[i]));
    const both = decsg(gd, 'A*B', ['A', 'B']);
    const area = geometryFromEdges(both.dl).area();
    expect(relative(area, ref.planar.ellipses)).toBeLessThan(1e-9);
  });

  it('reject wrong input', () => {
    expect(() => pdecirc(0, 0, 0)).toThrow(RangeError);
    expect(() => pdecirc(NaN, 0, 1)).toThrow();
    expect(() => pdeellip(0, 0, 1, Infinity)).toThrow();
    expect(() => pdecirc(0, 0, 1, '1 bad')).toThrow(TypeError);
    expect(() => pdepoly([0, 1], [0, 1])).toThrow(RangeError);
    expect(() => pdepoly([0, 1, 2], [0, 1])).toThrow(RangeError);
    expect(() => pderect([0, 0, 1, 2])).toThrow(RangeError);
    expect(() => pderect([0, 1, 2])).toThrow(RangeError);
    expect(() => callWith(pderect, 'R1')).toThrow(TypeError);
  });

  it('pdearcl agrees with interp1 on the polyline length (GNU Octave)', () => {
    const p = Array.from({ length: 25 }, (_, i) => (2 * PI * i) / 24);
    const xy = [p.map((t) => 2 * Math.cos(t)), p.map(Math.sin)];
    pdearcl(p, xy, ref.pdearcl.s, 0, 4).forEach((v, i) =>
      expect(v).toBeCloseTo(ref.pdearcl.p[i], 12)
    );
    // A reversed scale counts from the other end
    expect(
      pdearcl(
        [0, 1],
        [
          [0, 2],
          [0, 0],
        ],
        [1],
        4,
        0
      )
    ).toEqual([0.75]);
    expect(
      pdearcl(
        [0, 1],
        [
          [0, 2],
          [0, 0],
        ],
        [],
        0,
        1
      )
    ).toEqual([]);
    expect(() =>
      pdearcl(
        [0, 1],
        [
          [0, 2],
          [0, 0],
        ],
        [5],
        0,
        4
      )
    ).toThrow(RangeError);
    expect(() =>
      pdearcl(
        [1, 0],
        [
          [0, 2],
          [0, 0],
        ],
        [1],
        0,
        4
      )
    ).toThrow(RangeError);
    expect(() =>
      pdearcl(
        [0, 1],
        [
          [0, 0],
          [0, 0],
        ],
        [1],
        0,
        4
      )
    ).toThrow(RangeError);
    expect(() => callWith(pdearcl, [0, 1], [0, 2], [1], 0, 4)).toThrow(TypeError);
  });
});

describe('geometry booleans', () => {
  it('2-D results have exact areas, curved edges included', () => {
    const { lens, strip } = ref.planar;
    const c0 = circle(0, 0, 1);
    const c1 = circle(1, 0, 1);
    const r = rectangle(0, 2, -0.5, 0.5);
    expect(geometryIntersect(c0, c1).area()).toBeCloseTo(lens, 12);
    expect(geometryUnion(c0, c1).area()).toBeCloseTo(2 * PI - lens, 12);
    expect(geometrySubtract(c0, c1).area()).toBeCloseTo(PI - lens, 12);
    expect(geometryIntersect(c0, r).area()).toBeCloseTo(strip, 12);
    expect(geometryUnion(c0, r).area()).toBeCloseTo(PI + 2 - strip, 12);
    expect(geometrySubtract(r, c0).area()).toBeCloseTo(2 - strip, 12);
  });

  it('2-D results have the right faces', () => {
    const c0 = circle(0, 0, 1);
    const inner = circle(0, 0, 0.5);
    expect(geometryUnion(c0, inner).NumFaces).toBe(1);
    const kept = geometryUnion(c0, inner, { KeepBoundaries: true });
    expect(kept.Faces.map((f) => f.faceArea).sort((a, b) => a - b)).toEqual([
      expect.closeTo(PI / 4, 12),
      expect.closeTo((3 * PI) / 4, 12),
    ]);
    const ring = geometrySubtract(c0, inner);
    expect(ring.containsPoint([0, 0])).toBe(false);
    expect(ring.containsPoint([0.75, 0])).toBe(true);
    // Two separate faces stay separate; an empty intersection has none
    expect(geometryUnion(c0, circle(5, 0, 1)).NumFaces).toBe(2);
    expect(geometryIntersect(c0, circle(5, 0, 1)).NumFaces).toBe(0);
    expect(geometrySubtract(c0, c0).NumFaces).toBe(0);
    // Neighbours along an edge become one rectangle with 4 corners
    const joined = geometryUnion(rectangle(0, 1, 0, 1), rectangle(1, 3, 0, 1));
    expect(joined.area()).toBeCloseTo(3, 13);
    expect(joined.NumFaces).toBe(1);
    // The faces of the first operand stay in a difference
    const halves = geometryUnion(rectangle(0, 1, 0, 1), rectangle(1, 2, 0, 1), {
      KeepBoundaries: true,
    });
    expect(geometrySubtract(halves, circle(1, 0.5, 0.25)).NumFaces).toBe(2);
  });

  it('3-D results of planar solids are exact', () => {
    const { angle, axis, center, half, intersection, union, difference } = ref.boxes;
    const a = box(-1, 1);
    const plain = fegeometry({
      shape: 'cuboid',
      x: [-half[0], half[0]],
      y: [-half[1], half[1]],
      z: [-half[2], half[2]],
    });
    const b = geometryTranslate(geometryRotate(plain, angle, [0, 0, 0], axis), center);
    expect(relative(geometryIntersect(a, b).volume(), intersection)).toBeLessThan(1e-9);
    expect(relative(geometryUnion(a, b).volume(), union)).toBeLessThan(1e-9);
    expect(relative(geometrySubtract(a, b).volume(), difference)).toBeLessThan(1e-9);
  });

  it('3-D results have only true faces, edges and corners', () => {
    const [a, b] = [box(0, 2), box(1, 3)];
    // Two overlapping cubes: 6 + 6 faces, 20 corners, and 30 edges by Euler's formula
    const union = geometryUnion(a, b);
    expect(union.volume()).toBeCloseTo(15, 12);
    expect(topology(union)).toEqual([1, 12, 30, 20]);
    // A cube without one corner: 9 faces, 14 corners, 21 edges
    const notched = geometrySubtract(a, b);
    expect(notched.volume()).toBeCloseTo(7, 12);
    expect(topology(notched)).toEqual([1, 9, 21, 14]);
    expect(topology(geometryIntersect(a, b))).toEqual([1, 6, 12, 8]);
    const kept = geometryUnion(a, b, { KeepBoundaries: true });
    expect(kept.Cells.map((c) => kept.volume(c.id))).toEqual([
      expect.closeTo(7, 12),
      expect.closeTo(1, 12),
      expect.closeTo(7, 12),
    ]);
    // A cavity belongs to the cell around it
    const hollow = geometrySubtract(box(0, 4), box(1, 2));
    expect(hollow.volume()).toBeCloseTo(63, 12);
    expect(topology(hollow)).toEqual([1, 12, 24, 16]);
    expect(hollow.containsPoint([1.5, 1.5, 1.5])).toBe(false);
    // A cut into two parts gives two cells
    const slab = fegeometry({ shape: 'cuboid', x: [0.5, 1], y: [-1, 3], z: [-1, 3] });
    expect(geometrySubtract(a, slab).NumCells).toBe(2);
  });

  it('spheres converge to the exact volume with Segments', () => {
    // Half a ball of radius 1/2: the error of an inscribed polyhedron falls with 1/n²
    const ball = fegeometry({ shape: 'sphere', center: [2, 1, 1], radius: 0.5 });
    const errors = [12, 24, 48].map((Segments) =>
      Math.abs(geometryIntersect(box(0, 2), ball, { Segments }).volume() - PI / 12)
    );
    expect(errors[0] / errors[1]).toBeGreaterThan(3.5);
    expect(errors[1] / errors[2]).toBeGreaterThan(3.5);
    expect(errors[2] / (PI / 12)).toBeLessThan(0.02);
  });

  it('prisms stay prisms with a conforming mesh', () => {
    const drill = fegeometry({ shape: 'cylinder', center: [1, 1], radius: 0.5, height: 2 });
    const drilled = geometrySubtract(box(0, 2), drill, { Segments: 16 });
    // Area of the regular 16-gon with circumradius 1/2
    const hole = 0.5 * 16 * 0.25 * Math.sin(PI / 8);
    expect(drilled.volume()).toBeCloseTo(2 * (4 - hole), 12);
    const mesh = generateMesh(drilled, { Hmax: 0.6 });
    expect(mesh.volume()).toBeCloseTo(drilled.volume(), 10);
    expectConforming(drilled, mesh);
  });

  it('mergeCells joins stacked, nested and planar neighbours', () => {
    const stack = multicuboid(5, 10, [1, 2, 3], { ZOffset: [0, 1, 3] });
    const two = mergeCells(stack, [1, 2]);
    expect(two.Cells.map((c) => two.volume(c.id)).sort((a, b) => a - b)).toEqual([
      expect.closeTo(150, 10),
      expect.closeTo(150, 10),
    ]);
    expect(two.Cells.map((c) => c.id)).toEqual([1, 2]);
    expect(topology(mergeCells(stack))).toEqual([1, 6, 12, 8]);
    const nested = mergeCells(multicuboid([2, 4], [2, 4], 3));
    expect(nested.volume()).toBeCloseTo(48, 10);
    expect(topology(nested)).toEqual([1, 6, 12, 8]);
    const rods = mergeCells(multicylinder(1, [1, 2], { ZOffset: [0, 1] }));
    expect(rods.volume()).toBeCloseTo(3 * PI, 12);
    const halves = geometryUnion(rectangle(0, 1, 0, 1), rectangle(1, 2, 0, 1), {
      KeepBoundaries: true,
    });
    expect(mergeCells(halves, [1, 2]).NumFaces).toBe(1);
  });

  it('reject wrong input', () => {
    const a = box(0, 1);
    expect(() => geometryUnion(a, circle(0, 0, 1))).toThrow(RangeError);
    expect(() => callWith(geometryUnion, a, 3)).toThrow(TypeError);
    expect(() => callWith(geometryUnion, a, a, { KeepBoundaries: 1 })).toThrow(TypeError);
    expect(() => geometrySubtract(a, a, { Segments: 4 })).toThrow(RangeError);
    expect(() => geometrySubtract(a, a, { Segments: 1000 })).toThrow(RangeError);
    const stack = multicuboid(1, 1, [1, 1, 1], { ZOffset: [0, 1, 2] });
    expect(() => mergeCells(stack, [1, 3])).toThrow(RangeError);
    expect(() => mergeCells(stack, [1, 9])).toThrow(RangeError);
    expect(() => mergeCells(stack, [1])).toThrow(RangeError);
    expect(() => callWith(mergeCells, 'stack')).toThrow(TypeError);
  });
});

describe('geometry transforms and volume', () => {
  it('geometryRotate, geometryTranslate and geometryScale move points as SciPy does', () => {
    const { points, degrees, p1, p2, images } = ref.rotation;
    const cube = box(-3, 3);
    const turned = geometryRotate(cube, degrees, p1, p2);
    points.forEach((p, i) => {
      expect(cube.containsPoint(p)).toBe(true);
      expect(turned.containsPoint(images[i])).toBe(true);
    });
    const tetra = generateMesh(turned, { Hmax: 10 });
    expect(tetra.volume()).toBeCloseTo(216, 9);
    expect(turned.volume()).toBeCloseTo(216, 10);
    expect(turned.area()).toBeCloseTo(216, 10);
    expectConforming(turned, tetra);
  });

  it('2-D transforms keep circles and give ellipses exact axes', () => {
    const c = circle(1, 0, 1);
    expect(geometryTranslate(c, [2, 3]).bounds().flat()).toEqual(
      [2, 4, 2, 4].map((x) => expect.closeTo(x, 12))
    );
    expect(geometryRotate(c, 90).bounds().flat()).toEqual(
      [-1, 1, 0, 2].map((x) => expect.closeTo(x, 12))
    );
    expect(geometryRotate(c, 90, [1, 1]).bounds().flat()).toEqual(
      [1, 3, 0, 2].map((x) => expect.closeTo(x, 12))
    );
    const e = geometryScale(c, [3, 2]);
    expect(e.area()).toBeCloseTo(6 * PI, 12);
    expect(e.bounds().flat()).toEqual([0, 6, -2, 2].map((x) => expect.closeTo(x, 12)));
    expect(e.Edges.every((edge) => edge.curveType === 'ellipse')).toBe(true);
    // Back to a circle
    const back = geometryScale(e, [1 / 3, 1 / 2]);
    expect(back.Edges.every((edge) => edge.curveType === 'arc')).toBe(true);
    // About a fixed point
    expect(geometryScale(c, 2, [2, 0]).bounds().flat()).toEqual(
      [-2, 2, -2, 2].map((x) => expect.closeTo(x, 12))
    );
  });

  it('3-D scaling has exact volumes and curved areas', () => {
    const ellipsoid = geometryScale(multisphere(1), [1, 2, 3]);
    expect(ellipsoid.volume()).toBeCloseTo(8 * PI, 11);
    expect(relative(ellipsoid.area(), ref.ellipsoidArea)).toBeLessThan(1e-9);
    expect(ellipsoid.bounds().flat()).toEqual(
      [-1, 1, -2, 2, -3, 3].map((x) => expect.closeTo(x, 12))
    );
    const rod = geometryScale(multicylinder(1, 2), [1, 2, 1]);
    expect(relative(rod.area(3), ref.ellipticSide)).toBeLessThan(1e-9);
    expect(rod.area(1)).toBeCloseTo(2 * PI, 12);
    const mesh = generateMesh(rod, { Hmax: 0.8 });
    expectConforming(rod, mesh);
    // Turning a sheared solid keeps its volume
    expect(geometryRotate(rod, 33, [0, 0, 0], [1, 1, 1]).volume()).toBeCloseTo(4 * PI, 11);
  });

  it('geometryVolume sums cells and elements', () => {
    const stack = multicuboid(2, 3, [1, 4], { ZOffset: [0, 1] });
    expect(geometryVolume(stack)).toBeCloseTo(30, 12);
    expect(geometryVolume(stack, 2)).toBeCloseTo(24, 12);
    expect(geometryVolume(multisphere(3))).toBeCloseTo(36 * PI, 11);
    const mesh = generateMesh(stack, { Hmax: 2 });
    const all = Array.from({ length: mesh.NumElements }, (_, i) => i + 1);
    expect(geometryVolume(mesh)).toBeCloseTo(30, 11);
    const upper = all.filter((e) => mesh.ElementRegions[e - 1] === 2);
    expect(geometryVolume(mesh, upper)).toBeCloseTo(24, 11);
  });

  it('reject wrong input', () => {
    const c = circle(0, 0, 1);
    expect(() => geometryTranslate(c, [1, 2, 3])).toThrow(RangeError);
    expect(() => geometryTranslate(c, [1, NaN])).toThrow();
    expect(() => geometryScale(c, 0)).toThrow(RangeError);
    expect(() => geometryScale(c, [1, -1])).toThrow(RangeError);
    expect(() => callWith(geometryRotate, c, '90')).toThrow(TypeError);
    expect(() => geometryRotate(c, 90, [0, 0], [1, 0])).toThrow(TypeError);
    expect(() => geometryRotate(box(0, 1), 90, [1, 1, 1], [1, 1, 1])).toThrow(RangeError);
    expect(() => geometryVolume(c)).toThrow(TypeError);
    expect(() => geometryVolume(box(0, 1), 2)).toThrow(RangeError);
    expect(() => callWith(geometryVolume, null)).toThrow(TypeError);
  });
});

describe('multi-cell solids', () => {
  it('multicuboid builds nested, stacked and hollow cells with shared faces', () => {
    expect(topology(multicuboid(2, 3, 5))).toEqual([1, 6, 12, 8]);
    // Nested boxes: 4 caps and 8 sides
    const nested = multicuboid([6, 10], [6, 10], 10);
    expect(topology(nested)).toEqual([2, 12, 24, 16]);
    expect([nested.volume(1), nested.volume(2)]).toEqual([
      expect.closeTo(360, 11),
      expect.closeTo(640, 11),
    ]);
    // The void loses its two caps
    const hollow = multicuboid([6, 10], [6, 10], 10, { Void: [true, false] });
    expect(topology(hollow)).toEqual([1, 10, 24, 16]);
    expect(hollow.containsPoint([0, 0, 5])).toBe(false);
    // Four layers: 5 levels and 4 x 4 sides
    const stack = multicuboid(5, 10, [1, 2, 3, 4], { ZOffset: [0, 1, 3, 6] });
    expect(topology(stack)).toEqual([4, 21, 36, 20]);
    expect(stack.bounds()).toEqual([
      [-2.5, 2.5],
      [-5, 5],
      [0, 10],
    ]);
    expect(stack.Faces.filter((f) => f.cells.length === 2).length).toBe(3);
  });

  it('multicylinder and multisphere have exact curved faces', () => {
    const rod = multicylinder(2, 5);
    expect(topology(rod)).toEqual([1, 3, 2, 2]);
    expect(rod.volume()).toBeCloseTo(20 * PI, 12);
    expect(rod.area()).toBeCloseTo(28 * PI, 12);
    const tubes = multicylinder([1, 2, 3], 5);
    expect(topology(tubes)).toEqual([3, 9, 6, 6]);
    expect(tubes.volume(3)).toBeCloseTo(25 * PI, 12);
    const balls = multisphere([1, 2, 3]);
    expect(topology(balls)).toEqual([3, 3, 0, 0]);
    expect(balls.volume(2)).toBeCloseTo((28 / 3) * PI, 12);
    expect(balls.findCellPoint([0, 0, 2.5])).toBe(3);
    const shell = multisphere([1, 2], { Void: [true, false] });
    expect(topology(shell)).toEqual([1, 2, 0, 0]);
    expect(shell.containsPoint([0, 0, 0.5])).toBe(false);
  });

  it('meshes follow the faces between the cells', () => {
    const cases: Array<[PDEGeometry, number, number]> = [
      // Planar solids are filled exactly
      [multicuboid([2, 4], [2, 4], 2), 1.5, 1e-12],
      [multicuboid(2, 2, [1, 3], { ZOffset: [0, 1] }), 1.5, 1e-12],
      // Flat elements cut the curved faces: 2.6 % (cylinder) and 6.7 % (inner ball) here
      [multicylinder([1, 2], 2), 0.8, 0.03],
      [multisphere([1, 2]), 0.6, 0.07],
      [multisphere([1, 2], { Void: [true, false] }), 0.6, 0.07],
    ];
    for (const [g, Hmax, tolerance] of cases) {
      const mesh = generateMesh(g, { Hmax });
      expectConforming(g, mesh);
      for (const { id } of g.Cells) {
        const elements = mesh.ElementRegions.flatMap((r, i) => (r === id ? [i + 1] : []));
        expect(relative(geometryVolume(mesh, elements), g.volume(id))).toBeLessThan(tolerance);
      }
    }
  });

  it('cells added side by side get one conforming mesh', () => {
    const pair = addCell(box(0, 1), { x: [1, 2], y: [0, 1], z: [0, 1] });
    const mesh = generateMesh(pair, { Hmax: 0.6 });
    expect(mesh.volume()).toBeCloseTo(2, 12);
    const onInterface = mesh.Nodes[0].filter((x) => Math.abs(x - 1) < 1e-12).length;
    const keys = new Set(
      mesh.Nodes[0].map((x, i) => [x, mesh.Nodes[1][i], mesh.Nodes[2][i]].join())
    );
    expect(onInterface).toBeGreaterThan(3);
    expect(keys.size).toBe(mesh.NumNodes);
  });

  it('reject wrong input', () => {
    expect(() => multicuboid(1, 1, 0)).toThrow(RangeError);
    expect(() => multicuboid([1, 2], [1, 2, 3], 1)).toThrow(RangeError);
    expect(() => multicuboid([1, 2], [2, 1], 1)).toThrow(RangeError);
    expect(() => multicuboid([1, 2], [1, 2], [1, 2])).toThrow(RangeError);
    expect(() => multicuboid(1, 1, [2, 2], { ZOffset: [0, 1] })).toThrow(RangeError);
    expect(() => multicuboid(1, 1, 1, { Void: true })).toThrow(RangeError);
    expect(() => callWith(multicuboid, 1, 1, 1, { Void: 'yes' })).toThrow(TypeError);
    expect(() => callWith(multicylinder, '1', 1)).toThrow(TypeError);
    expect(() => multicylinder([], 1)).toThrow(RangeError);
    expect(() => multisphere([1, 1])).toThrow(RangeError);
    expect(() => multisphere(NaN)).toThrow();
  });
});

describe('revolve', () => {
  it('has the volume and the areas of Pappus and Guldin', () => {
    const tube = revolve(rectangle(1, 2, 0, 3));
    expect(topology(tube)).toEqual([1, 4, 4, 4]);
    expect(tube.volume()).toBeCloseTo(9 * PI, 11);
    expect(tube.area()).toBeCloseTo(2 * PI * (3 + 6) + 2 * 3 * PI, 11);
    const wedge = revolve(rectangle(0, 2, 0, 3), 90);
    // On the axis: no face, one edge
    expect(topology(wedge)).toEqual([1, 5, 9, 6]);
    expect(wedge.volume()).toBeCloseTo(3 * PI, 12);
    // Right-handed about +y: x turns towards -z
    expect(wedge.containsPoint([1, 1, -1])).toBe(true);
    expect(wedge.containsPoint([1, 1, 1])).toBe(false);
    const ellipse = geometryFromEdges(decsg(pdeellip(3, 1, 2, 1).gd).dl);
    const ring = revolve(ellipse);
    expect(relative(ring.volume(), ref.revolvedEllipse.volume)).toBeLessThan(1e-12);
    expect(relative(ring.area(), ref.revolvedEllipse.area)).toBeLessThan(1e-9);
  });

  it('turns about any axis in the plane', () => {
    // Centroid at distance 3.5 from the line x = 5, and 2.5 from y = -1
    const profile = rectangle(1, 2, 0, 3);
    expect(
      revolve(profile, 360, [
        [5, 0],
        [5, 1],
      ]).volume()
    ).toBeCloseTo(2 * PI * 3.5 * 3, 11);
    const about = revolve(profile, 360, [
      [0, -1],
      [1, -1],
    ]);
    expect(about.volume()).toBeCloseTo(2 * PI * 2.5 * 3, 11);
    expect(about.bounds().flat()).toEqual([1, 2, -5, 3, -4, 4].map((x) => expect.closeTo(x, 12)));
    expect(
      revolve(circle(3, 0, 1), 360, [
        [6, 0],
        [6, 1],
      ]).volume()
    ).toBeCloseTo(6 * PI * PI, 10);
  });

  it('keeps faces between subdomains and meshes them', () => {
    const profile = geometryUnion(rectangle(0, 1, 0, 1), rectangle(1, 2, 0, 1), {
      KeepBoundaries: true,
    });
    for (const angle of [360, 120]) {
      const solid = revolve(profile, angle);
      expect(solid.NumCells).toBe(2);
      expect(solid.volume()).toBeCloseTo((4 * PI * angle) / 360, 11);
      const mesh = generateMesh(solid, { Hmax: 0.6 });
      expectConforming(solid, mesh);
      expect(relative(mesh.volume(), solid.volume())).toBeLessThan(0.05);
    }
  });

  it('rejects wrong input', () => {
    const c = circle(0, 0, 1);
    expect(() => revolve(c)).toThrow(RangeError);
    expect(() => revolve(circle(3, 0, 1), 0)).toThrow(RangeError);
    expect(() => revolve(circle(3, 0, 1), 400)).toThrow(RangeError);
    expect(() =>
      revolve(circle(3, 0, 1), 90, [
        [1, 1],
        [1, 1],
      ])
    ).toThrow(RangeError);
    expect(() => revolve(box(0, 1))).toThrow(TypeError);
  });
});

describe('nearestEdge and nearestFace', () => {
  it('agree with brute force and closed-form distances', () => {
    // A quarter disk; put the edges in the order radius, arc, radius
    const sector = geometryIntersect(circle(0, 0, 1), rectangle(0, 2, 0, 2));
    const kind = (id: number): number => {
      const e = sector.Edges[id - 1];
      if (e.curveType === 'arc') return 1;
      const other = [e.startVertex, e.endVertex].map((v) => sector.Vertices[v - 1]);
      return other.some(([x]) => x > 0.5) ? 0 : 2;
    };
    expect(sector.NumEdges).toBe(3);
    const { points, edge } = ref.nearestEdge;
    expect(nearestEdge(sector, points).map(kind)).toEqual(edge);
    const rod = multicylinder(2, 5);
    expect(nearestFace(rod, ref.nearestFace.points)).toEqual(ref.nearestFace.face);
    // The same after a similarity, and for the inscribed prism with 3 kinds of faces
    const moved = geometryTranslate(geometryScale(rod, 2), [1, 1, 1]);
    const movedPoints = ref.nearestFace.points.map((p) => p.map((x) => 2 * x + 1));
    expect(nearestFace(moved, movedPoints)).toEqual(ref.nearestFace.face);
  });

  it('handle single points, planes and stretched surfaces', () => {
    const cube = multicuboid(2, 2, 2);
    expect(nearestFace(cube, [0, 0, 5])).toBe(2);
    expect(
      nearestFace(cube, [
        [0, 0, -1],
        [3, 0, 1],
      ])
    ).toEqual([1, 4]);
    expect(nearestEdge(cube, [0, -1, 0])).toBe(1);
    expect(nearestFace(rectangle(0, 1, 0, 1), [0.5, 0.5])).toBe(1);
    const shells = geometryScale(multisphere([1, 2]), [1, 2, 3]);
    expect(
      nearestFace(shells, [
        [0, 0, 3.2],
        [0, 0, 5.5],
      ])
    ).toEqual([1, 2]);
    expect(nearestEdge(cube, [])).toEqual([]);
  });

  it('reject wrong input', () => {
    const cube = multicuboid(2, 2, 2);
    expect(() => nearestFace(cube, [1, 2])).toThrow(RangeError);
    expect(() => nearestFace(cube, [[1, 2, NaN]])).toThrow();
    expect(() => callWith(nearestEdge, cube, 'x')).toThrow(TypeError);
    expect(() => callWith(nearestEdge, {}, [1, 2, 3])).toThrow(TypeError);
    expect(() => nearestEdge(multisphere(1), [0, 0, 0])).toThrow(RangeError);
  });
});

describe('wgeom', () => {
  const shapes = [pderect([1, 5, -3, 3]).gd, [...pdeellip(1, 0, 2, 1, 0.5).gd, 0, 0, 0, 0]];
  const { dl } = decsg(
    shapes[0].map((_, i) => shapes.map((s) => s[i])),
    'E1*R1',
    ['R1', 'E1']
  );

  it('writes the geometry function that GNU Octave ran for the reference', () => {
    const text = readFileSync(new URL('./ref_geometry.m', import.meta.url), 'utf8');
    expect(wgeom(dl, 'ref_geometry')).toBe(text);
    expect(wgeom(geometryFromEdges(dl), 'ref_geometry')).toBe(text);
    // Octave's end points of each edge are the vertices in dl
    expect(ref.wgeom.edges).toBe(dl[0].length);
    ref.wgeom.points.forEach(([x, y], i) => {
      expect([x[0], x[3], y[0], y[3]]).toEqual(
        [1, 2, 3, 4].map((row) => expect.closeTo(dl[row][i], 12))
      );
      expect(ref.wgeom.ranges[i]).toEqual([0, 1, dl[5][i], dl[6][i]]);
    });
  });

  it('rejects wrong input', () => {
    expect(() => wgeom(dl, 'not a name')).toThrow(TypeError);
    expect(() => wgeom(box(0, 1))).toThrow(TypeError);
    expect(() => callWith(wgeom, 7)).toThrow(TypeError);
  });
});

describe('triangulation', () => {
  it('row 33: the object takes a given connectivity list', () => {
    // Two triangles of the unit square: 5 edges, 4 of them free
    const tri = triangulation(
      [
        [0, 1, 2],
        [0, 2, 3],
      ],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]
    );
    expect(tri.edges().length).toBe(5);
    expect(tri.freeBoundary().length).toBe(4);
  });
});
