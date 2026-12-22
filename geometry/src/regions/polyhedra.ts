/**
 * 3-D polyhedra and Platonic solids: `Polyhedron`, `Hexahedron`,
 * `Dodecahedron`, and `Icosahedron` (Mathematica parity).
 *
 * Supports BOTH convex and non-convex closed 3-D polyhedra:
 * - Exact volume via signed-tetrahedron divergence theorem.
 * - Exact surface area via triangulated face sum.
 * - Exact interior containment via van Oosterom–Strackee generalized solid-angle
 *   winding number (immune to ray-edge/vertex degeneracies and valid for
 *   arbitrary non-convex meshes).
 * - Exact signed Euclidean distance via Ericson's Voronoi-region point-to-triangle
 *   distance.
 *
 * @packageDocumentation
 */

import { type SeededRng } from '@danielsimonjr/mathts-core';
import { nativeMatrixRows, type NativeMatrixInput } from '../native-matrix-rows.js';
import { type RegionBounds, type RegionObject } from './region-base.js';

/** Extended region interface exposed by 3-D polyhedra. */
export interface PolyhedronRegion extends RegionObject {
  /** Vertex coordinates (`n x 3`). */
  readonly vertices: readonly [number, number, number][];
  /** Polygonal face index arrays (outward CCW). */
  readonly faces: readonly (readonly number[])[];
  /** Fan-triangulated face index triples. */
  readonly triangles: readonly [number, number, number][];
}

/** Options accepted by {@link Dodecahedron} and {@link Icosahedron}. */
export interface PlatonicSolidOptions {
  /** Center position `[cx, cy, cz]` (default `[0, 0, 0]`). */
  center?: readonly [number, number, number];
  /** Edge length `a > 0` (default `1`, matching Mathematica `Dodecahedron[]` / `Icosahedron[]`). */
  edgeLength?: number;
  /** Circumradius `R > 0` (mutually exclusive with `edgeLength`). */
  radius?: number;
}

/**
 * Exact 3-D Euclidean distance from point `p` to triangle `(a, b, c)`
 * (Ericson, *Real-Time Collision Detection*, Section 5.1.5).
 */
export function pointTriangleDistance3D(
  p: readonly number[],
  a: readonly number[],
  b: readonly number[],
  c: readonly number[]
): number {
  const abx = b[0]! - a[0]!;
  const aby = b[1]! - a[1]!;
  const abz = b[2]! - a[2]!;
  const acx = c[0]! - a[0]!;
  const acy = c[1]! - a[1]!;
  const acz = c[2]! - a[2]!;
  const apx = p[0]! - a[0]!;
  const apy = p[1]! - a[1]!;
  const apz = p[2]! - a[2]!;

  const d1 = abx * apx + aby * apy + abz * apz;
  const d2 = acx * apx + acy * apy + acz * apz;
  if (d1 <= 0 && d2 <= 0) return Math.hypot(apx, apy, apz);

  const bpx = p[0]! - b[0]!;
  const bpy = p[1]! - b[1]!;
  const bpz = p[2]! - b[2]!;
  const d3 = abx * bpx + aby * bpy + abz * bpz;
  const d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return Math.hypot(bpx, bpy, bpz);

  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const v = d1 / (d1 - d3);
    return Math.hypot(apx - v * abx, apy - v * aby, apz - v * abz);
  }

  const cpx = p[0]! - c[0]!;
  const cpy = p[1]! - c[1]!;
  const cpz = p[2]! - c[2]!;
  const d5 = abx * cpx + aby * cpy + abz * cpz;
  const d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return Math.hypot(cpx, cpy, cpz);

  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const w = d2 / (d2 - d6);
    return Math.hypot(apx - w * acx, apy - w * acy, apz - w * acz);
  }

  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const w = (d4 - d3) / (d4 - d3 + (d5 - d6));
    const bcx = c[0]! - b[0]!;
    const bcy = c[1]! - b[1]!;
    const bcz = c[2]! - b[2]!;
    return Math.hypot(bpx - w * bcx, bpy - w * bcy, bpz - w * bcz);
  }

  const denom = 1 / (va + vb + vc);
  const v = vb * denom;
  const w = vc * denom;
  return Math.hypot(apx - v * abx - w * acx, apy - v * aby - w * acy, apz - v * abz - w * acz);
}

/**
 * Computes the exact generalized 3-D winding number `W(p) = (1 / 4pi) sum Omega_t`
 * of a closed oriented triangle mesh about point `p` using the van Oosterom–Strackee
 * solid-angle formula. Returns `±1` strictly inside and `0` strictly outside.
 */
export function generalizedWindingNumber3D(
  p: readonly number[],
  vertices: readonly (readonly number[])[],
  triangles: readonly (readonly [number, number, number])[]
): number {
  const px = p[0]!;
  const py = p[1]!;
  const pz = p[2]!;
  let omegaSum = 0;

  for (const [ia, ib, ic] of triangles) {
    const a = vertices[ia]!;
    const b = vertices[ib]!;
    const c = vertices[ic]!;
    const ax = a[0]! - px;
    const ay = a[1]! - py;
    const az = a[2]! - pz;
    const bx = b[0]! - px;
    const by = b[1]! - py;
    const bz = b[2]! - pz;
    const cx = c[0]! - px;
    const cy = c[1]! - py;
    const cz = c[2]! - pz;

    const la = Math.hypot(ax, ay, az);
    const lb = Math.hypot(bx, by, bz);
    const lc = Math.hypot(cx, cy, cz);
    if (la === 0 || lb === 0 || lc === 0) return 0.5;

    const det = ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
    const ab = ax * bx + ay * by + az * bz;
    const bc = bx * cx + by * cy + bz * cz;
    const ca = cx * ax + cy * ay + cz * az;
    const denom = la * lb * lc + ab * lc + bc * la + ca * lb;
    omegaSum += 2 * Math.atan2(det, denom);
  }
  return omegaSum / (4 * Math.PI);
}

/**
 * Constructs a closed 3-D {@link PolyhedronRegion} (Mathematica `Polyhedron` parity).
 *
 * Works for BOTH convex and non-convex closed polyhedra with arbitrary polygonal faces.
 *
 * @param verticesInput - `n x 3` vertex coordinates.
 * @param facesInput - Array of polygonal faces (each a list of `>= 3` 0-based vertex indices).
 * @param kind - Optional kind label (default `'Polyhedron'`).
 */
export function Polyhedron(
  verticesInput: NativeMatrixInput<number[][]>,
  facesInput: readonly (readonly number[])[],
  kind = 'Polyhedron'
): PolyhedronRegion {
  const rawVerts = nativeMatrixRows(verticesInput);
  if (!Array.isArray(rawVerts) || rawVerts.length < 4) {
    throw new TypeError(`${kind}: requires at least 4 3-D vertices`);
  }
  if (!Array.isArray(facesInput) || facesInput.length < 4) {
    throw new TypeError(`${kind}: requires at least 4 polygonal faces`);
  }

  const vertices: [number, number, number][] = rawVerts.map((v) => {
    if (!Array.isArray(v) || v.length !== 3) {
      throw new TypeError(`${kind}: every vertex must be a 3-D [x, y, z] coordinate`);
    }
    if (!Number.isFinite(v[0]!) || !Number.isFinite(v[1]!) || !Number.isFinite(v[2]!)) {
      throw new RangeError(`${kind}: vertex coordinates must be finite`);
    }
    return [v[0]!, v[1]!, v[2]!];
  });

  const faces: number[][] = facesInput.map((f) => {
    if (!Array.isArray(f) || f.length < 3) {
      throw new RangeError(`${kind}: every face must have at least 3 vertex indices`);
    }
    return f.map((idx) => {
      if (!Number.isInteger(idx) || idx < 0 || idx >= vertices.length) {
        throw new RangeError(`${kind}: face vertex index ${String(idx)} out of range`);
      }
      return idx;
    });
  });

  const triangles: [number, number, number][] = [];
  for (const f of faces) {
    for (let k = 1; k + 1 < f.length; k++) {
      triangles.push([f[0]!, f[k]!, f[k + 1]!]);
    }
  }

  // Exact signed volume and surface area.
  let vol6 = 0;
  let surfArea = 0;
  for (const [ia, ib, ic] of triangles) {
    const a = vertices[ia]!;
    const b = vertices[ib]!;
    const c = vertices[ic]!;
    vol6 +=
      a[0] * (b[1] * c[2] - b[2] * c[1]) -
      a[1] * (b[0] * c[2] - b[2] * c[0]) +
      a[2] * (b[0] * c[1] - b[1] * c[0]);
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = c[0] - a[0];
    const vy = c[1] - a[1];
    const vz = c[2] - a[2];
    surfArea += 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
  }
  const vol = Math.abs(vol6) / 6;

  // Compute bounding box.
  const minPt = [vertices[0]![0], vertices[0]![1], vertices[0]![2]];
  const maxPt = [vertices[0]![0], vertices[0]![1], vertices[0]![2]];
  for (let i = 1; i < vertices.length; i++) {
    const v = vertices[i]!;
    if (v[0] < minPt[0]!) minPt[0] = v[0];
    if (v[1] < minPt[1]!) minPt[1] = v[1];
    if (v[2] < minPt[2]!) minPt[2] = v[2];
    if (v[0] > maxPt[0]!) maxPt[0] = v[0];
    if (v[1] > maxPt[1]!) maxPt[1] = v[1];
    if (v[2] > maxPt[2]!) maxPt[2] = v[2];
  }

  const minBoundaryDist = (p: readonly number[]): number => {
    let best = Infinity;
    for (const [ia, ib, ic] of triangles) {
      const d = pointTriangleDistance3D(p, vertices[ia]!, vertices[ib]!, vertices[ic]!);
      if (d < best) best = d;
    }
    return best;
  };

  const contains = (point: readonly number[]): boolean => {
    if (!Array.isArray(point) || point.length !== 3) {
      throw new RangeError(`${kind}.contains: expected a 3-D point`);
    }
    if (!Number.isFinite(point[0]!) || !Number.isFinite(point[1]!) || !Number.isFinite(point[2]!)) {
      return false;
    }
    if (
      point[0]! < minPt[0]! - 1e-11 ||
      point[0]! > maxPt[0]! + 1e-11 ||
      point[1]! < minPt[1]! - 1e-11 ||
      point[1]! > maxPt[1]! + 1e-11 ||
      point[2]! < minPt[2]! - 1e-11 ||
      point[2]! > maxPt[2]! + 1e-11
    ) {
      return false;
    }
    if (minBoundaryDist(point) <= 1e-11) return true;
    const w = generalizedWindingNumber3D(point, vertices, triangles);
    return Math.abs(w) >= 0.5;
  };

  const signedDistance = (point: readonly number[]): number => {
    if (!Array.isArray(point) || point.length !== 3) {
      throw new RangeError(`${kind}.signedDistance: expected a 3-D point`);
    }
    if (!Number.isFinite(point[0]!) || !Number.isFinite(point[1]!) || !Number.isFinite(point[2]!)) {
      return NaN;
    }
    const d = minBoundaryDist(point);
    if (d <= 1e-12) return 0;
    const w = generalizedWindingNumber3D(point, vertices, triangles);
    return Math.abs(w) >= 0.5 ? -d : d;
  };

  return {
    kind,
    dimension: 3,
    embeddingDimension: 3,
    vertices,
    faces,
    triangles,
    contains,
    signedDistance,
    bounds(): RegionBounds {
      return { min: minPt.slice(), max: maxPt.slice() };
    },
    measure(): number {
      return vol;
    },
    boundaryMeasure(): number {
      return surfArea;
    },
    sample(rng: SeededRng): number[] {
      const sx = maxPt[0]! - minPt[0]!;
      const sy = maxPt[1]! - minPt[1]!;
      const sz = maxPt[2]! - minPt[2]!;
      for (let attempt = 0; attempt < 200_000; attempt++) {
        const pt = [
          minPt[0]! + rng.next() * sx,
          minPt[1]! + rng.next() * sy,
          minPt[2]! + rng.next() * sz,
        ];
        if (contains(pt)) return pt;
      }
      return [
        (minPt[0]! + maxPt[0]!) / 2,
        (minPt[1]! + maxPt[1]!) / 2,
        (minPt[2]! + maxPt[2]!) / 2,
      ];
    },
  };
}

/**
 * Constructs a 3-D hexahedron (Mathematica `Hexahedron` parity).
 *
 * With no arguments, returns the canonical unit cube centered at the origin
 * `[-0.5, 0.5]^3` (edge length `1`, volume `1`, surface area `6`).
 * When 8 vertices are passed (`[p0..p3]` bottom face, `[p4..p7]` top face),
 * constructs the corresponding hexahedral polyhedron.
 *
 * @param vertices - Optional 8 vertices in bottom-then-top quad ordering.
 */
export function Hexahedron(vertices?: NativeMatrixInput<number[][]>): PolyhedronRegion {
  const defaultVerts: [number, number, number][] = [
    [-0.5, -0.5, -0.5],
    [0.5, -0.5, -0.5],
    [0.5, 0.5, -0.5],
    [-0.5, 0.5, -0.5],
    [-0.5, -0.5, 0.5],
    [0.5, -0.5, 0.5],
    [0.5, 0.5, 0.5],
    [-0.5, 0.5, 0.5],
  ];
  const verts = vertices === undefined ? defaultVerts : nativeMatrixRows(vertices);
  if (!Array.isArray(verts) || verts.length !== 8) {
    throw new TypeError('Hexahedron: expected 8 3-D vertices (or omit for unit cube)');
  }
  // Outward CCW quad faces for bottom [0,1,2,3] and top [4,5,6,7].
  const faces: number[][] = [
    [0, 3, 2, 1], // bottom (-z)
    [4, 5, 6, 7], // top (+z)
    [0, 1, 5, 4], // front (-y)
    [1, 2, 6, 5], // right (+x)
    [2, 3, 7, 6], // back (+y)
    [3, 0, 4, 7], // left (-x)
  ];
  return Polyhedron(verts, faces, 'Hexahedron');
}

const PHI = (1 + Math.sqrt(5)) / 2;
const INV_PHI = 1 / PHI;

const DODECAHEDRON_UNIT_EDGE_VERTS: readonly [number, number, number][] = /* @__PURE__ */ (() => {
  const raw: [number, number, number][] = [];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        raw.push([sx, sy, sz]);
      }
    }
  }
  for (const s1 of [-1, 1]) {
    for (const s2 of [-1, 1]) {
      raw.push([0, s1 * INV_PHI, s2 * PHI]);
      raw.push([s1 * INV_PHI, s2 * PHI, 0]);
      raw.push([s1 * PHI, 0, s2 * INV_PHI]);
    }
  }
  const scale = PHI / 2;
  return raw.map(([x, y, z]): [number, number, number] => [x * scale, y * scale, z * scale]);
})();

const DODECAHEDRON_FACES: readonly (readonly number[])[] = [
  [6, 16, 4, 8, 14],
  [14, 8, 0, 10, 2],
  [13, 10, 0, 9, 1],
  [3, 12, 2, 10, 13],
  [5, 11, 1, 9, 15],
  [15, 9, 0, 8, 4],
  [5, 15, 4, 16, 19],
  [3, 13, 1, 11, 17],
  [17, 11, 5, 19, 7],
  [6, 14, 2, 12, 18],
  [19, 16, 6, 18, 7],
  [18, 12, 3, 17, 7],
];

const ICOSAHEDRON_RAW: readonly [number, number, number][] = [
  [0, 1, PHI],
  [0, -1, PHI],
  [0, 1, -PHI],
  [0, -1, -PHI],
  [1, PHI, 0],
  [-1, PHI, 0],
  [1, -PHI, 0],
  [-1, -PHI, 0],
  [PHI, 0, 1],
  [-PHI, 0, 1],
  [PHI, 0, -1],
  [-PHI, 0, -1],
];

const ICOSAHEDRON_UNIT_EDGE_VERTS: readonly [number, number, number][] =
  /* @__PURE__ */ ICOSAHEDRON_RAW.map(([x, y, z]): [number, number, number] => [
    x * 0.5,
    y * 0.5,
    z * 0.5,
  ]);

const ICOSAHEDRON_FACES: readonly (readonly number[])[] = [
  [1, 6, 8],
  [5, 4, 2],
  [10, 4, 8],
  [10, 8, 6],
  [10, 2, 4],
  [10, 3, 2],
  [10, 6, 3],
  [7, 1, 9],
  [7, 3, 6],
  [7, 6, 1],
  [0, 8, 4],
  [0, 9, 1],
  [0, 1, 8],
  [0, 4, 5],
  [0, 5, 9],
  [11, 2, 3],
  [11, 5, 2],
  [11, 9, 5],
  [11, 3, 7],
  [11, 7, 9],
];

function isCenterTuple(
  v: PlatonicSolidOptions | readonly [number, number, number] | undefined
): v is readonly [number, number, number] {
  return Array.isArray(v);
}

function resolvePlatonicParams(
  optionsOrCenter: PlatonicSolidOptions | readonly [number, number, number] | undefined,
  edgeLengthArg: number | undefined,
  unitCircumradius: number,
  fn: string
): { center: [number, number, number]; scale: number } {
  let center: readonly number[] = [0, 0, 0];
  let edgeLength: number | undefined = edgeLengthArg;
  let radius: number | undefined;

  if (isCenterTuple(optionsOrCenter)) {
    center = optionsOrCenter;
  } else if (optionsOrCenter !== undefined) {
    if (typeof optionsOrCenter !== 'object' || optionsOrCenter === null) {
      throw new TypeError(`${fn}: expected a center [x, y, z] or options object`);
    }
    if (optionsOrCenter.center !== undefined) center = optionsOrCenter.center;
    if (optionsOrCenter.edgeLength !== undefined) edgeLength = optionsOrCenter.edgeLength;
    if (optionsOrCenter.radius !== undefined) radius = optionsOrCenter.radius;
  }

  if (!Array.isArray(center) || center.length !== 3 || !center.every((v) => Number.isFinite(v))) {
    throw new RangeError(`${fn}: center must be a finite 3-D point [cx, cy, cz]`);
  }
  if (edgeLength !== undefined && radius !== undefined) {
    throw new RangeError(`${fn}: specify either edgeLength or radius, not both`);
  }
  let scale = 1;
  if (radius !== undefined) {
    if (typeof radius !== 'number' || !Number.isFinite(radius) || radius <= 0) {
      throw new RangeError(`${fn}: radius must be finite and positive`);
    }
    scale = radius / unitCircumradius;
  } else if (edgeLength !== undefined) {
    if (typeof edgeLength !== 'number' || !Number.isFinite(edgeLength) || edgeLength <= 0) {
      throw new RangeError(`${fn}: edgeLength must be finite and positive`);
    }
    scale = edgeLength;
  }
  return { center: [center[0]!, center[1]!, center[2]!], scale };
}

/**
 * Constructs a regular 3-D dodecahedron (Mathematica `Dodecahedron` parity).
 *
 * Defaults to center `[0, 0, 0]` and edge length `1` (20 vertices, 12 regular
 * pentagonal faces, volume `(15 + 7*sqrt(5))/4`, surface area `3*sqrt(25 + 10*sqrt(5))`).
 *
 * @param optionsOrCenter - Optional center `[cx, cy, cz]` or `{ center, edgeLength, radius }`.
 * @param edgeLength - Optional edge length (default `1`).
 */
export function Dodecahedron(
  optionsOrCenter?: PlatonicSolidOptions | readonly [number, number, number],
  edgeLength?: number
): PolyhedronRegion {
  const unitR = (Math.sqrt(3) * PHI) / 2;
  const { center, scale } = resolvePlatonicParams(
    optionsOrCenter,
    edgeLength,
    unitR,
    'Dodecahedron'
  );
  const verts = DODECAHEDRON_UNIT_EDGE_VERTS.map(([x, y, z]) => [
    center[0] + x * scale,
    center[1] + y * scale,
    center[2] + z * scale,
  ]);
  return Polyhedron(verts, DODECAHEDRON_FACES, 'Dodecahedron');
}

/**
 * Constructs a regular 3-D icosahedron (Mathematica `Icosahedron` parity).
 *
 * Defaults to center `[0, 0, 0]` and edge length `1` (12 vertices, 20 equilateral
 * triangular faces, volume `5*(3 + sqrt(5))/12`, surface area `5*sqrt(3)`).
 *
 * @param optionsOrCenter - Optional center `[cx, cy, cz]` or `{ center, edgeLength, radius }`.
 * @param edgeLength - Optional edge length (default `1`).
 */
export function Icosahedron(
  optionsOrCenter?: PlatonicSolidOptions | readonly [number, number, number],
  edgeLength?: number
): PolyhedronRegion {
  const unitR = Math.sqrt(1 + PHI * PHI) / 2;
  const { center, scale } = resolvePlatonicParams(
    optionsOrCenter,
    edgeLength,
    unitR,
    'Icosahedron'
  );
  const verts = ICOSAHEDRON_UNIT_EDGE_VERTS.map(([x, y, z]) => [
    center[0] + x * scale,
    center[1] + y * scale,
    center[2] + z * scale,
  ]);
  return Polyhedron(verts, ICOSAHEDRON_FACES, 'Icosahedron');
}
