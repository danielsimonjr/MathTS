/**
 * Mesh and reduction rows of issue #1669: `meshQuality`, `meshToPet`, `refinemesh`,
 * `romInterface`.
 *
 * Expected values come from `gen_pde_1669_reference.py` (NumPy, SciPy) or from the
 * closed form or conservation law next to the assertion.
 */

import { describe, expect, it } from 'vitest';
import {
  FEMesh,
  type ReducedStructuralModel,
  type ReducedThermalModel,
  applyBoundaryCondition,
  createpde,
  decsg,
  fegeometry,
  generateMesh,
  geometryFromEdges,
  initmesh,
  meshQuality,
  meshToPet,
  multicuboid,
  pdecirc,
  pderect,
  reducePDEModel,
  refinemesh,
  romInterface,
  specifyCoefficients,
} from '../../../src/index.js';
import reference from './pde-1669-reference.json' with { type: 'json' };

const ref = reference.mesh;
const { PI } = Math;

/** Call with arguments that the types reject. */
const callWith = (fn: (...args: never[]) => unknown, ...args: unknown[]): unknown =>
  (fn as (...a: unknown[]) => unknown)(...args);

const relative = (actual: number, expected: number): number =>
  Math.abs(actual - expected) / Math.abs(expected);

/** Mesh whose elements share no nodes. */
const looseMesh = (dimension: 2 | 3, simplices: number[][][]): FEMesh => {
  const points = simplices.flat();
  const corners = dimension + 1;
  return new FEMesh({
    dimension,
    nodes: Array.from({ length: dimension }, (_, d) => points.map((p) => p[d])),
    elements: Array.from({ length: corners }, (_, k) =>
      simplices.map((_, e) => e * corners + k + 1)
    ),
    geometricOrder: 'linear',
    maxElementSize: 1,
    minElementSize: 1,
    elementRegions: simplices.map(() => 1),
  });
};

/** Number of elements at each edge of a triangle matrix, by node pair. */
const edgeCounts = (t: number[][]): Map<string, number> => {
  const count = new Map<string, number>();
  t[0].forEach((_, i) => {
    for (const [a, b] of [
      [t[0][i], t[1][i]],
      [t[1][i], t[2][i]],
      [t[2][i], t[0][i]],
    ]) {
      const key = `${Math.min(a, b)},${Math.max(a, b)}`;
      count.set(key, (count.get(key) ?? 0) + 1);
    }
  });
  return count;
};

const signedAreas = (p: number[][], t: number[][]): number[] =>
  t[0].map((_, i) => {
    const [a, b, c] = [t[0][i] - 1, t[1][i] - 1, t[2][i] - 1];
    const [x, y] = p;
    return 0.5 * ((x[b] - x[a]) * (y[c] - y[a]) - (x[c] - x[a]) * (y[b] - y[a]));
  });

const sum = (x: readonly number[]): number => x.reduce((s, v) => s + v, 0);

describe('meshQuality', () => {
  it('agrees with both measures computed by NumPy', () => {
    for (const [dimension, { corners, quality }] of [
      [2, ref.triangles],
      [3, ref.tetrahedra],
    ] as const) {
      const mesh = looseMesh(dimension, corners);
      const shape = meshQuality(mesh);
      const aspect = meshQuality(mesh, 'aspect-ratio');
      quality.forEach(([q1, q2], i) => {
        expect(relative(shape[i], q1)).toBeLessThan(1e-12);
        expect(relative(aspect[i], q2)).toBeLessThan(1e-12);
      });
      // The first element is equilateral
      expect(shape[0]).toBeCloseTo(1, 13);
      expect(aspect[0]).toBeCloseTo(1, 13);
      expect(meshQuality(mesh, [3, 1], 'aspect-ratio')).toEqual([aspect[2], aspect[0]]);
      expect(meshQuality(mesh, [2])).toEqual([shape[1]]);
      expect(meshQuality(mesh, [])).toEqual([]);
    }
  });

  it('is 0 for a flat element and rejects wrong input', () => {
    const flat = looseMesh(2, [
      [
        [0, 0],
        [1, 1],
        [2, 2],
      ],
    ]);
    expect(meshQuality(flat, 'aspect-ratio')).toEqual([0]);
    expect(meshQuality(flat)).toEqual([0]);
    const inverted = looseMesh(2, [ref.triangles.corners[0].slice().reverse()]);
    expect(meshQuality(inverted, 'aspect-ratio')).toEqual([0]);
    expect(() => meshQuality(flat, [2])).toThrow(RangeError);
    expect(() => meshQuality(flat, [0])).toThrow();
    expect(() => callWith(meshQuality, flat, 'size')).toThrow(TypeError);
    expect(() => callWith(meshQuality, [[0, 1]])).toThrow(TypeError);
  });
});

describe('meshToPet', () => {
  const ring = decsg(
    [
      [1, 1],
      [0, 0],
      [0, 0],
      [1, 0.5],
    ],
    'C1+C2',
    ['C1', 'C2']
  );

  it('gives nodes, boundary edges with parameters, and triangles with faces', () => {
    const geometry = geometryFromEdges(ring.dl);
    const mesh = generateMesh(geometry, { Hmax: 0.3, GeometricOrder: 'linear' });
    const [p, e, t] = meshToPet(mesh);
    expect(p).toEqual(mesh.Nodes);
    expect([e.length, t.length]).toEqual([7, 4]);
    expect(new Set(t[3])).toEqual(new Set([1, 2]));
    e[0].forEach((_, i) => {
      const id = e[4][i];
      const { radius = 0 } = geometry.Edges[id - 1];
      const [xa, ya, xb, yb] = [e[0][i], e[1][i]].flatMap((n) => [p[0][n - 1], p[1][n - 1]]);
      // Both nodes lie on the circle, and the parameters give their angle on the quarter circle
      expect(Math.hypot(xa, ya)).toBeCloseTo(radius, 12);
      const chord = Math.hypot(xb - xa, yb - ya);
      expect(2 * radius * Math.sin((Math.abs(e[3][i] - e[2][i]) * PI) / 4)).toBeCloseTo(chord, 12);
    });
    // On each geometric edge the parameters cover [0, 1] once
    for (const { id } of geometry.Edges) {
      const spans = e[0].flatMap((_, i) => (e[4][i] === id ? [Math.abs(e[3][i] - e[2][i])] : []));
      expect(sum(spans)).toBeCloseTo(1, 12);
    }
  });

  it('has 7 rows of t for a quadratic mesh', () => {
    const square = geometryFromEdges(decsg(pderect([0, 1, 0, 1]).gd).dl);
    const mesh = generateMesh(square, { Hmax: 0.5, GeometricOrder: 'quadratic' });
    const [p, , t] = meshToPet(mesh);
    expect(t.length).toBe(7);
    expect(t[6].every((f) => f === 1)).toBe(true);
    // Row 4 holds the middle of the nodes in rows 1 and 2
    t[3].forEach((mid, i) => {
      expect(p[0][mid - 1]).toBeCloseTo((p[0][t[0][i] - 1] + p[0][t[1][i] - 1]) / 2, 13);
    });
  });

  it('rejects wrong input', () => {
    const solid = generateMesh(multicuboid(1, 1, 1), { Hmax: 1 });
    expect(() => meshToPet(solid)).toThrow(TypeError);
    expect(() => callWith(meshToPet, null)).toThrow(TypeError);
  });
});

describe('refinemesh', () => {
  const disk = decsg(pdecirc(0, 0, 1).gd).dl;
  const { p, e, t } = initmesh(disk, { Hmax: 0.5 });

  it("'regular' divides each triangle into 4", () => {
    const fine = refinemesh(disk, p, e, t);
    const edges = edgeCounts(t).size;
    expect(fine.t[0].length).toBe(4 * t[0].length);
    expect(fine.p[0].length).toBe(p[0].length + edges);
    expect(fine.e[0].length).toBe(2 * e[0].length);
    expect(Math.min(...signedAreas(fine.p, fine.t))).toBeGreaterThan(0);
    // The old nodes stay first; new boundary nodes lie on the circle
    expect(fine.p[0].slice(0, p[0].length)).toEqual(p[0]);
    for (const n of fine.e.slice(0, 2).flat()) {
      expect(Math.hypot(fine.p[0][n - 1], fine.p[1][n - 1])).toBeCloseTo(1, 12);
    }
    // Inscribed polygon with twice the sides: 3/4 of the area error is gone
    const loss = PI - sum(signedAreas(p, t));
    expect((PI - sum(signedAreas(fine.p, fine.t))) / loss).toBeCloseTo(0.25, 1);
  });

  it("'longest' bisects the longest edge", () => {
    // One right triangle: its hypotenuse is halved
    const square = decsg(pderect([0, 1, 0, 1]).gd).dl;
    const p2 = [
      [0, 1, 1, 0],
      [0, 0, 1, 1],
    ];
    const t2 = [
      [1, 1],
      [2, 3],
      [3, 4],
      [1, 1],
    ];
    // The four sides in the order of the decomposed geometry, as edges between corners
    const nodeOf = (x: number, y: number): number =>
      p2[0].findIndex((px, i) => px === x && p2[1][i] === y) + 1;
    const sides = square[0].map((_, i) => i);
    const e2 = [
      sides.map((i) => nodeOf(square[1][i], square[3][i])),
      sides.map((i) => nodeOf(square[2][i], square[4][i])),
      sides.map(() => 0),
      sides.map(() => 1),
      sides.map((i) => i + 1),
      square[5],
      square[6],
    ];
    const first = refinemesh(square, p2, e2, t2, { Method: 'longest', Triangles: 1 });
    expect(first.p[0].length).toBe(5);
    expect([first.p[0][4], first.p[1][4]]).toEqual([0.5, 0.5]);
    // The neighbour shares the hypotenuse, so it is divided too
    expect(first.t[0].length).toBe(4);
    expect(signedAreas(first.p, first.t)).toEqual([0.25, 0.25, 0.25, 0.25]);
  });

  it('local refinement leaves no hanging node and keeps the area', () => {
    for (const Method of ['regular', 'longest'] as const) {
      const square = decsg(pderect([0, 2, 0, 1]).gd).dl;
      const coarse = initmesh(square, { Hmax: 0.5 });
      const fine = refinemesh(square, coarse.p, coarse.e, coarse.t, { Method, Triangles: [1, 5] });
      const added = fine.t[0].length - coarse.t[0].length;
      expect(added).toBeGreaterThan(1);
      expect(added).toBeLessThan(3 * coarse.t[0].length);
      const areas = signedAreas(fine.p, fine.t);
      expect(Math.min(...areas)).toBeGreaterThan(0);
      expect(sum(areas)).toBeCloseTo(2, 12);
      const count = edgeCounts(fine.t);
      expect(Math.max(...count.values())).toBe(2);
      // Euler: V - E + F = 1 fails when a node hangs on an edge
      expect(fine.p[0].length - count.size + fine.t[0].length).toBe(1);
      const boundary = [...count.values()].filter((c) => c === 1).length;
      expect(fine.e[0].length).toBe(boundary);
    }
  });

  it('interpolates U linearly and selects subdomains', () => {
    const square = decsg(pderect([0, 2, 0, 1]).gd).dl;
    const coarse = initmesh(square, { Hmax: 0.7 });
    const plane = (q: number[][]): number[] => q[0].map((x, i) => 3 * x - 2 * q[1][i] + 1);
    const one = refinemesh(square, coarse.p, coarse.e, coarse.t, { U: plane(coarse.p) });
    plane(one.p).forEach((v, i) => expect((one.u as number[])[i]).toBeCloseTo(v, 12));
    const two = refinemesh(square, coarse.p, coarse.e, coarse.t, {
      U: [plane(coarse.p), coarse.p[0]],
      Method: 'longest',
    });
    two.p[0].forEach((v, i) => expect((two.u as number[][])[1][i]).toBeCloseTo(v, 12));

    const nested = decsg(
      [
        [1, 1],
        [0, 0],
        [0, 0],
        [1, 0.5],
      ],
      'C1+C2',
      ['C1', 'C2']
    ).dl;
    const both = initmesh(nested, { Hmax: 0.5 });
    const count = (m: number[][], face: number): number => m[3].filter((f) => f === face).length;
    const inner = both.t[3][0];
    const local = refinemesh(nested, both.p, both.e, both.t, { Subdomains: inner });
    expect(count(local.t, inner)).toBe(4 * count(both.t, inner));
    expect(count(local.t, 3 - inner)).toBeLessThan(4 * count(both.t, 3 - inner));
  });

  it('takes an FEMesh and rejects wrong input', () => {
    const geometry = geometryFromEdges(disk);
    const mesh = generateMesh(geometry, { Hmax: 0.6, GeometricOrder: 'linear' });
    const curved = refinemesh(mesh, { Geometry: geometry });
    const straight = refinemesh(mesh);
    expect(curved.NumElements).toBe(4 * mesh.NumElements);
    expect(straight.area()).toBeCloseTo(mesh.area(), 12);
    expect(curved.area()).toBeGreaterThan(mesh.area());
    expect(refinemesh(mesh, { Triangles: [] }).NumElements).toBe(mesh.NumElements);

    expect(() => refinemesh(mesh, { Triangles: 10000 })).toThrow(RangeError);
    expect(() => refinemesh(mesh, { Subdomains: 7 })).toThrow(RangeError);
    expect(() => refinemesh(mesh, { U: [1] })).toThrow(TypeError);
    expect(() => callWith(refinemesh, mesh, { Method: 'red' })).toThrow(TypeError);
    expect(() => refinemesh(disk, p, e, t, { U: [1, 2] })).toThrow(RangeError);
    expect(() => refinemesh(disk, p, e, t.slice(0, 3))).toThrow(TypeError);
    expect(() => refinemesh(disk, [p[0], p[1].map(() => NaN)], e, t)).toThrow(RangeError);
    expect(() => callWith(refinemesh, 'disk')).toThrow(TypeError);
    const quadratic = generateMesh(geometry, { Hmax: 0.6, GeometricOrder: 'quadratic' });
    expect(() => refinemesh(quadratic)).toThrow(RangeError);
  });
});

describe('romInterface and the Craig-Bampton reduction', () => {
  const cb = ref.craigBampton;

  /** Rectangle [0,2] x [0,1] on the mesh of the reference, fixed at x = 0. */
  const rectangleModel = (m: number, d: number) => {
    const model = createpde(1);
    const geometry = geometryFromEdges(decsg(pderect([0, 2, 0, 1]).gd).dl);
    model._attachGeometry(geometry);
    const side = (x: number): number =>
      geometry.Edges.findIndex((edge) =>
        [edge.startVertex, edge.endVertex].every((v) => geometry.Vertices[v - 1][0] === x)
      ) + 1;
    const on = (x: number) => (node: number) => cb.nodes[node - 1][0] === x;
    const boundaryEdges = [0, 2].flatMap((x) => {
      const nodes = cb.nodes.map((_, i) => i + 1).filter(on(x));
      return nodes.slice(1).map((n2, i) => ({
        n1: nodes[i],
        n2,
        edgeID: side(x),
        leftFace: 1,
        rightFace: 0,
      }));
    });
    model._attachMesh(
      new FEMesh({
        dimension: 2,
        nodes: [cb.nodes.map((q) => q[0]), cb.nodes.map((q) => q[1])],
        elements: [0, 1, 2].map((k) => cb.elements.map((tri) => tri[k])),
        geometricOrder: 'linear',
        maxElementSize: 1,
        minElementSize: 1,
        elementRegions: cb.elements.map(() => 1),
        boundaryEdges,
      })
    );
    specifyCoefficients(model, { m, d, c: 1, a: 0, f: 0 });
    applyBoundaryCondition(model, 'dirichlet', 'Edge', side(0), { u: 0 });
    return { model, right: side(2) };
  };

  it('selects the nodes of a region', () => {
    const { model, right } = rectangleModel(1, 0);
    const rom = romInterface(model, 'Edge', right);
    expect(rom).toEqual({
      kind: 'ROMInterface',
      RegionType: 'Edge',
      RegionID: [right],
      Nodes: cb.interface,
    });
    expect(model.Mesh && romInterface(model.Mesh, 'edge', [right]).Nodes).toEqual(cb.interface);
  });

  it('gives the reduced eigenvalues of SciPy', () => {
    const { model, right } = rectangleModel(1, 0);
    const Interfaces = romInterface(model, 'Edge', right);
    for (const [modes, expected] of Object.entries(cb.reduced)) {
      const NumModes = Number(modes);
      const rom = reducePDEModel(model, { Interfaces, NumModes }) as ReducedStructuralModel;
      expect(rom.NumModes).toBe(cb.interface.length + NumModes);
      const { eigenvalues } = rom.solveModal();
      expected.forEach((v, i) => {
        expect(relative(eigenvalues[i], v)).toBeLessThan(1e-9);
        expect(relative(rom.NaturalFrequencies[i], Math.sqrt(v))).toBeLessThan(1e-9);
      });
      // The first coordinates are the interface values
      const q = [2, -1, 3, 0.5, ...new Array<number>(NumModes).fill(7)];
      const u = rom.reconstruct(q);
      expect(cb.interface.map((n) => u[n - 1])).toEqual(
        q.slice(0, 4).map((x) => expect.closeTo(x, 12))
      );
    }
  });

  it('is exact with all modes, for thermal models too', () => {
    const { model, right } = rectangleModel(0, 1);
    const { Nodes } = romInterface(model, 'Edge', right);
    const inner = cb.full.length - Nodes.length;
    const rom = reducePDEModel(model, { InterfaceNodes: [...Nodes], NumModes: inner }) as
      ReducedStructuralModel | ReducedThermalModel;
    const values =
      rom.kind === 'ReducedThermalModel'
        ? rom.Eigenvalues
        : rom.NaturalFrequencies.map((w) => w * w);
    expect(values.length).toBe(cb.full.length);
    cb.full.forEach((v, i) => expect(relative(values[i], v)).toBeLessThan(1e-9));
  });

  it('rejects wrong input', () => {
    const { model, right } = rectangleModel(1, 0);
    expect(() => callWith(romInterface, 3, 'Edge', 1)).toThrow(TypeError);
    expect(() => callWith(romInterface, model, 'Side', 1)).toThrow();
    expect(() => romInterface(model, 'Edge', 0)).toThrow();
    expect(() => romInterface(model, 'Edge', 99)).toThrow(RangeError);
    expect(() => romInterface(createpde(1), 'Edge', 1)).toThrow(/Mesh/);
    expect(() => reducePDEModel(model, { InterfaceNodes: [9999] })).toThrow(RangeError);
    // Every node of the fixed side has a prescribed value
    const Interfaces = romInterface(model, 'Edge', right === 4 ? 2 : 4);
    expect(() => reducePDEModel(model, { Interfaces })).toThrow(RangeError);
    const cube = fegeometry({ shape: 'cuboid', x: [0, 1], y: [0, 1], z: [0, 1] });
    const mesh = generateMesh(cube, { Hmax: 0.6, GeometricOrder: 'linear' });
    // Face 1 of the cube is z = 0
    const { Nodes } = romInterface(mesh, 'Face', 1);
    expect(Nodes.every((n) => mesh.Nodes[2][n - 1] === 0)).toBe(true);
    expect(Nodes.length).toBe(mesh.Nodes[2].filter((z) => z === 0).length);
  });
});
