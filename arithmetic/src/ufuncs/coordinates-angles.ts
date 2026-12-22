/**
 * Coordinate conversions, vector/planar/polygon/dihedral/solid/polyhedron angles,
 * Euler & Roll-Pitch-Yaw rotation matrices, angle paths, circle points, and triangle constructions
 * (Mathematica parity).
 *
 * @packageDocumentation
 */

import { isComplex, type Complex } from '@danielsimonjr/mathts-core';
import { isUfuncMatrixLike, toNumberVector, wrapMatrixResult } from './helpers.js';

type Vec = number[];
type Mat3 = [[number, number, number], [number, number, number], [number, number, number]];

// =============================================================================
// Internal vector & 3x3 matrix helpers
// =============================================================================

function vecSub(a: readonly number[], b: readonly number[]): Vec {
  const out = new Array<number>(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i] - b[i];
  return out;
}

function vecAdd(a: readonly number[], b: readonly number[]): Vec {
  const out = new Array<number>(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i] + b[i];
  return out;
}

function vecScale(a: readonly number[], s: number): Vec {
  const out = new Array<number>(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i] * s;
  return out;
}

function vecDot(a: readonly number[], b: readonly number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

function vecNorm(a: readonly number[]): number {
  let maxAbs = 0;
  for (const x of a) {
    if (Number.isNaN(x)) return NaN;
    const ax = Math.abs(x);
    if (ax > maxAbs) maxAbs = ax;
  }
  if (maxAbs === 0) return 0;
  if (!Number.isFinite(maxAbs)) return Infinity;
  let sumSq = 0;
  for (const x of a) {
    const r = x / maxAbs;
    sumSq += r * r;
  }
  return maxAbs * Math.sqrt(sumSq);
}

function vecCross3(a: readonly number[], b: readonly number[]): [number, number, number] {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function assertPointDim(p: readonly number[], dim: number, fnName: string): void {
  if (p.length !== dim) {
    throw new RangeError(`${fnName}: expected ${dim}-D point (got length ${p.length})`);
  }
}

function mapPointOrList(
  input: unknown,
  dim: number,
  fnName: string,
  transform: (pt: number[]) => number[]
): unknown {
  const raw = isUfuncMatrixLike(input) ? input.toArray() : input;
  if (!Array.isArray(raw)) {
    throw new TypeError(`${fnName}: expected a ${dim}-D point or array of points`);
  }
  if (raw.length === 0) return isUfuncMatrixLike(input) ? wrapMatrixResult(input, []) : [];
  if (typeof raw[0] === 'number') {
    const pt = toNumberVector(raw, fnName);
    assertPointDim(pt, dim, fnName);
    const out = transform(pt);
    return isUfuncMatrixLike(input) ? wrapMatrixResult(input, out) : out;
  }
  const mapped = raw.map((entry) => {
    const pt = toNumberVector(entry, fnName);
    assertPointDim(pt, dim, fnName);
    return transform(pt);
  });
  return isUfuncMatrixLike(input) ? wrapMatrixResult(input, mapped) : mapped;
}

// =============================================================================
// Polar & Spherical Coordinate Conversions
// =============================================================================

/**
 * Convert polar coordinates `[r, theta]` to Cartesian coordinates `[x, y]`
 * (Mathematica `FromPolarCoordinates`).
 *
 * Accepts a single 2-D point `[r, theta]` or an array/Matrix of polar points.
 *
 * @param coords - `[r, theta]` or array/Matrix of `[r, theta]` points.
 * @returns Cartesian `[x, y]` or array/Matrix of `[x, y]` points.
 */
export function fromPolarCoordinates(coords: unknown): unknown {
  return mapPointOrList(coords, 2, 'fromPolarCoordinates', ([r, theta]) => [
    r * Math.cos(theta),
    r * Math.sin(theta),
  ]);
}

/**
 * Convert Cartesian coordinates `[x, y]` to polar coordinates `[r, theta]` with `theta in (-pi, pi]`
 * (Mathematica `ToPolarCoordinates`).
 *
 * @param coords - `[x, y]` or array/Matrix of `[x, y]` points.
 * @returns Polar `[r, theta]` or array/Matrix of `[r, theta]` points.
 */
export function toPolarCoordinates(coords: unknown): unknown {
  return mapPointOrList(coords, 2, 'toPolarCoordinates', ([x, y]) => {
    const r = Math.hypot(x, y);
    const theta = x === 0 && y === 0 ? 0 : Math.atan2(y, x);
    return [r, theta];
  });
}

/**
 * Convert spherical coordinates `[r, theta, phi]` (polar angle `theta` from `+z`, azimuth `phi`
 * from `+x`) to Cartesian `[x, y, z]` (Mathematica `FromSphericalCoordinates`).
 *
 * @param coords - `[r, theta, phi]` or array/Matrix of spherical points.
 * @returns Cartesian `[x, y, z]` or array/Matrix of Cartesian points.
 */
export function fromSphericalCoordinates(coords: unknown): unknown {
  return mapPointOrList(coords, 3, 'fromSphericalCoordinates', ([r, theta, phi]) => {
    const sinT = Math.sin(theta);
    return [r * sinT * Math.cos(phi), r * sinT * Math.sin(phi), r * Math.cos(theta)];
  });
}

/**
 * Convert Cartesian coordinates `[x, y, z]` to spherical coordinates `[r, theta, phi]`
 * with `theta in [0, pi]` and `phi in (-pi, pi]` (Mathematica `ToSphericalCoordinates`).
 *
 * @param coords - `[x, y, z]` or array/Matrix of Cartesian points.
 * @returns Spherical `[r, theta, phi]` or array/Matrix of spherical points.
 */
export function toSphericalCoordinates(coords: unknown): unknown {
  return mapPointOrList(coords, 3, 'toSphericalCoordinates', ([x, y, z]) => {
    const r = Math.hypot(x, y, z);
    const theta = r === 0 ? 0 : Math.acos(Math.max(-1, Math.min(1, z / r)));
    const phi = x === 0 && y === 0 ? 0 : Math.atan2(y, x);
    return [r, theta, phi];
  });
}

// =============================================================================
// Vector, Planar, Polygon, Dihedral, Solid, and Polyhedron Angles
// =============================================================================

/**
 * Compute the angle in `[0, pi]` between two n-dimensional real or complex vectors
 * (Mathematica `VectorAngle`).
 *
 * Uses Kahan's numerically stable `2 * atan2(||u/||u|| - v/||v||||, ||u/||u|| + v/||v||||)` formula
 * for real vectors and the Hermitian inner product for complex vectors.
 *
 * @param uInput - First vector (`Array`, `Float64Array`, or 1-D `Matrix`).
 * @param vInput - Second vector of equal length.
 * @returns Angle in radians in `[0, pi]` (or `NaN` for zero vectors or NaN components).
 * @throws RangeError when vector lengths differ or are zero.
 */
export function vectorAngle(uInput: unknown, vInput: unknown): number {
  const rawU = isUfuncMatrixLike(uInput)
    ? uInput.toArray()
    : uInput instanceof Float64Array || uInput instanceof Float32Array
      ? Array.from(uInput)
      : uInput;
  const rawV = isUfuncMatrixLike(vInput)
    ? vInput.toArray()
    : vInput instanceof Float64Array || vInput instanceof Float32Array
      ? Array.from(vInput)
      : vInput;
  if (!Array.isArray(rawU) || !Array.isArray(rawV)) {
    throw new TypeError('vectorAngle: expected two 1-D vectors');
  }
  if (rawU.length === 0 || rawU.length !== rawV.length) {
    throw new RangeError(
      `vectorAngle: vectors must be non-empty and have equal length (${rawU.length} vs ${rawV.length})`
    );
  }
  const hasComplex = rawU.some(isComplex) || rawV.some(isComplex);
  if (hasComplex) {
    const toC = (v: unknown): [number, number] => {
      if (isComplex(v)) return [(v as Complex).re, (v as Complex).im];
      if (typeof v === 'number') return [v, 0];
      throw new TypeError('vectorAngle: elements must be numbers or Complex');
    };
    let dotRe = 0;
    let dotIm = 0;
    let nU2 = 0;
    let nV2 = 0;
    for (let i = 0; i < rawU.length; i++) {
      const [ur, ui] = toC(rawU[i]);
      const [vr, vi] = toC(rawV[i]);
      // Conjugate(u) * v = (ur - i*ui)(vr + i*vi)
      dotRe += ur * vr + ui * vi;
      dotIm += ur * vi - ui * vr;
      nU2 += ur * ur + ui * ui;
      nV2 += vr * vr + vi * vi;
    }
    const denom = Math.sqrt(nU2) * Math.sqrt(nV2);
    if (denom === 0) return NaN;
    const cosVal = Math.hypot(dotRe, dotIm) / denom;
    return Math.acos(Math.max(0, Math.min(1, cosVal)));
  }

  const u = toNumberVector(rawU, 'vectorAngle');
  const v = toNumberVector(rawV, 'vectorAngle');
  const nu = vecNorm(u);
  const nv = vecNorm(v);
  if (Number.isNaN(nu) || Number.isNaN(nv) || nu === 0 || nv === 0) return NaN;
  const uh = vecScale(u, 1 / nu);
  const vh = vecScale(v, 1 / nv);
  return 2 * Math.atan2(vecNorm(vecSub(uh, vh)), vecNorm(vecAdd(uh, vh)));
}

/** Orientation mode for {@link planarAngle}. */
export type PlanarAngleOrientation = 'unsigned' | 'counterclockwise' | 'clockwise';

/**
 * Compute the planar angle `< q1 p q2` at vertex `p` (Mathematica `PlanarAngle`).
 *
 * - `'unsigned'` (default, 2-D/3-D/n-D): angle in `[0, pi]`.
 * - `'counterclockwise'` (2-D): directed angle in `[0, 2*pi)` from ray `p -> q1` to `p -> q2`.
 * - `'clockwise'` (2-D): clockwise angle in `[0, 2*pi)` from ray `p -> q1` to `p -> q2`.
 *
 * @param p - Vertex point.
 * @param q1 - First ray point.
 * @param q2 - Second ray point.
 * @param orientation - Optional orientation (`'unsigned'`, `'counterclockwise'`, or `'clockwise'`).
 * @returns Planar angle in radians.
 */
export function planarAngle(
  p: unknown,
  q1: unknown,
  q2: unknown,
  orientation: PlanarAngleOrientation = 'unsigned'
): number {
  const pv = toNumberVector(p, 'planarAngle');
  const a = toNumberVector(q1, 'planarAngle');
  const b = toNumberVector(q2, 'planarAngle');
  if (pv.length !== a.length || pv.length !== b.length || pv.length < 2) {
    throw new RangeError('planarAngle: points must share the same dimension >= 2');
  }
  const u = vecSub(a, pv);
  const v = vecSub(b, pv);
  if (orientation === 'unsigned') return vectorAngle(u, v);
  if (pv.length !== 2) {
    throw new RangeError(`planarAngle: orientation '${orientation}' requires 2-D points`);
  }
  if (vecNorm(u) === 0 || vecNorm(v) === 0) return NaN;
  const det = u[0] * v[1] - u[1] * v[0];
  const dot = u[0] * v[0] + u[1] * v[1];
  if (orientation === 'counterclockwise') {
    const ang = Math.atan2(det, dot);
    return ang < 0 ? ang + 2 * Math.PI : ang === 0 ? 0 : ang;
  }
  if (orientation === 'clockwise') {
    const ang = Math.atan2(-det, dot);
    return ang < 0 ? ang + 2 * Math.PI : ang === 0 ? 0 : ang;
  }
  throw new RangeError(`planarAngle: invalid orientation "${String(orientation)}"`);
}

/** Options for {@link polygonAngle}. */
export interface PolygonAngleOptions {
  /** `'interior'` (default) or `'exterior'`. */
  type?: 'interior' | 'exterior';
  /** Optional 0-based vertex index to query a single vertex angle. */
  vertex?: number;
}

/**
 * Compute interior (or exterior) angles at the vertices of a simple 2-D polygon
 * (Mathematica `PolygonAngle`).
 *
 * Automatically detects clockwise vs. counter-clockwise vertex ordering and handles both
 * convex and reflex vertices.
 *
 * @param vertices - Ordered 2-D polygon vertices `[[x0, y0], ...]` (at least 3 vertices).
 * @param options - Optional `{ type, vertex }`.
 * @returns Array of vertex angles in radians, or a single angle if `options.vertex` is given.
 */
export function polygonAngle(vertices: unknown, options?: PolygonAngleOptions): number[] | number {
  const raw = isUfuncMatrixLike(vertices) ? vertices.toArray() : vertices;
  if (!Array.isArray(raw) || raw.length < 3) {
    throw new RangeError('polygonAngle: polygon must have at least 3 vertices');
  }
  const pts = raw.map((v) => {
    const p = toNumberVector(v, 'polygonAngle');
    assertPointDim(p, 2, 'polygonAngle');
    return p;
  });
  const n = pts.length;
  let signedArea2 = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    signedArea2 += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1];
  }
  const ccw = signedArea2 >= 0;
  const kind = options?.type ?? 'interior';
  if (kind !== 'interior' && kind !== 'exterior') {
    throw new RangeError(
      `polygonAngle: type must be 'interior' or 'exterior' (got "${String(kind)}")`
    );
  }
  const angles = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const interior = ccw
      ? planarAngle(curr, next, prev, 'counterclockwise')
      : planarAngle(curr, prev, next, 'counterclockwise');
    angles[i] = kind === 'interior' ? interior : Math.PI - interior;
  }
  if (options?.vertex !== undefined) {
    const idx = options.vertex;
    if (!Number.isInteger(idx) || idx < 0 || idx >= n) {
      throw new RangeError(`polygonAngle: vertex index ${idx} out of range [0, ${n - 1}]`);
    }
    return angles[idx];
  }
  return angles;
}

/**
 * Compute the dihedral angle in `[0, pi]` between two planes or two half-planes
 * (Mathematica `DihedralAngle`).
 *
 * - `dihedralAngle(n1, n2)`: angle between two planes given by normal vectors `n1`, `n2`.
 * - `dihedralAngle(p1, p2, q1, q2)`: angle between two half-planes sharing edge `p1 -> p2`
 *   and containing points `q1` and `q2` respectively.
 *
 * @param a - First plane normal (2-arg form) or edge start `p1` (4-arg form).
 * @param b - Second plane normal (2-arg form) or edge end `p2` (4-arg form).
 * @param c - Optional point `q1` in the first half-plane.
 * @param d - Optional point `q2` in the second half-plane.
 * @returns Dihedral angle in radians in `[0, pi]`.
 */
export function dihedralAngle(a: unknown, b: unknown, c?: unknown, d?: unknown): number {
  if (c === undefined && d === undefined) {
    return vectorAngle(a, b);
  }
  if (c === undefined || d === undefined) {
    throw new TypeError('dihedralAngle: expected either (n1, n2) or (p1, p2, q1, q2)');
  }
  const p1 = toNumberVector(a, 'dihedralAngle');
  const p2 = toNumberVector(b, 'dihedralAngle');
  const q1 = toNumberVector(c, 'dihedralAngle');
  const q2 = toNumberVector(d, 'dihedralAngle');
  assertPointDim(p1, 3, 'dihedralAngle');
  assertPointDim(p2, 3, 'dihedralAngle');
  assertPointDim(q1, 3, 'dihedralAngle');
  assertPointDim(q2, 3, 'dihedralAngle');
  const edge = vecSub(p2, p1);
  const edgeLen = vecNorm(edge);
  if (edgeLen === 0) return NaN;
  const eh = vecScale(edge, 1 / edgeLen);
  const v1 = vecSub(q1, p1);
  const v2 = vecSub(q2, p1);
  const u1 = vecSub(v1, vecScale(eh, vecDot(v1, eh)));
  const u2 = vecSub(v2, vecScale(eh, vecDot(v2, eh)));
  return vectorAngle(u1, u2);
}

function triangleSolidAngleSigned(a: Vec, b: Vec, c: Vec): number {
  const na = vecNorm(a);
  const nb = vecNorm(b);
  const nc = vecNorm(c);
  if (na === 0 || nb === 0 || nc === 0) return NaN;
  const num = vecDot(a, vecCross3(b, c));
  const den = na * nb * nc + vecDot(a, b) * nc + vecDot(b, c) * na + vecDot(c, a) * nb;
  return 2 * Math.atan2(num, den);
}

/**
 * Compute the solid angle (in steradians) subtended at `apex` by a spherical triangle or polygon
 * defined by ordered 3-D boundary points (Mathematica `SolidAngle`).
 *
 * Uses the Van Oosterom-Strackee formula summed over a fan triangulation from `points[0]`.
 *
 * @param apex - 3-D apex point `[x, y, z]`.
 * @param points - Ordered 3-D points `[q0, q1, ..., q_{k-1}]` (`k >= 3`).
 * @returns Solid angle in steradians in `[0, 4*pi)`.
 */
export function solidAngle(apex: unknown, points: unknown): number {
  const p = toNumberVector(apex, 'solidAngle');
  assertPointDim(p, 3, 'solidAngle');
  const raw = isUfuncMatrixLike(points) ? points.toArray() : points;
  if (!Array.isArray(raw) || raw.length < 3) {
    throw new RangeError('solidAngle: requires at least 3 boundary points');
  }
  const rays = raw.map((q) => {
    const v = toNumberVector(q, 'solidAngle');
    assertPointDim(v, 3, 'solidAngle');
    return vecSub(v, p);
  });
  let total = 0;
  for (let i = 1; i < rays.length - 1; i++) {
    total += triangleSolidAngleSigned(rays[0], rays[i], rays[i + 1]);
  }
  return Math.abs(total);
}

/** Edge dihedral angle entry returned by {@link polyhedronAngle} in `'dihedral'` mode. */
export interface PolyhedronEdgeAngle {
  readonly edge: [number, number];
  readonly angle: number;
}

/**
 * Compute edge dihedral angles or vertex solid angles of a closed 3-D polyhedron mesh
 * (Mathematica `PolyhedronAngle`).
 *
 * @param vertices - Array of 3-D vertex coordinates `[[x, y, z], ...]`.
 * @param faces - Array of face vertex-index lists (each face having `>= 3` vertex indices).
 * @param mode - `'dihedral'` (default, returns `{ edge, angle }[]`) or `'solid'` (returns solid angle per vertex).
 * @returns Edge dihedral angles or vertex solid angles in radians / steradians.
 */
export function polyhedronAngle(
  vertices: unknown,
  faces: unknown,
  mode: 'dihedral' | 'solid' = 'dihedral'
): PolyhedronEdgeAngle[] | number[] {
  const rawVerts = isUfuncMatrixLike(vertices) ? vertices.toArray() : vertices;
  const rawFaces = isUfuncMatrixLike(faces) ? faces.toArray() : faces;
  if (!Array.isArray(rawVerts) || rawVerts.length < 4) {
    throw new RangeError('polyhedronAngle: polyhedron must have at least 4 vertices');
  }
  if (!Array.isArray(rawFaces) || rawFaces.length < 4) {
    throw new RangeError('polyhedronAngle: polyhedron must have at least 4 faces');
  }
  const verts = rawVerts.map((v) => {
    const pt = toNumberVector(v, 'polyhedronAngle');
    assertPointDim(pt, 3, 'polyhedronAngle');
    return pt;
  });
  const faceList: number[][] = rawFaces.map((f) => {
    if (!Array.isArray(f) || f.length < 3) {
      throw new RangeError('polyhedronAngle: every face must have at least 3 vertex indices');
    }
    return f.map((idx) => {
      if (typeof idx !== 'number' || !Number.isInteger(idx) || idx < 0 || idx >= verts.length) {
        throw new RangeError(`polyhedronAngle: invalid vertex index ${String(idx)}`);
      }
      return idx;
    });
  });

  // Compute polyhedron centroid to orient face normals outward.
  const center: Vec = [0, 0, 0];
  for (const v of verts) {
    center[0] += v[0];
    center[1] += v[1];
    center[2] += v[2];
  }
  center[0] /= verts.length;
  center[1] /= verts.length;
  center[2] /= verts.length;

  const normals: Vec[] = faceList.map((f) => {
    const e1 = vecSub(verts[f[1]], verts[f[0]]);
    const e2 = vecSub(verts[f[2]], verts[f[0]]);
    let n: Vec = vecCross3(e1, e2);
    const fCenter: Vec = [0, 0, 0];
    for (const idx of f) {
      fCenter[0] += verts[idx][0];
      fCenter[1] += verts[idx][1];
      fCenter[2] += verts[idx][2];
    }
    fCenter[0] /= f.length;
    fCenter[1] /= f.length;
    fCenter[2] /= f.length;
    if (vecDot(n, vecSub(fCenter, center)) < 0) n = vecScale(n, -1);
    return n;
  });

  if (mode === 'dihedral') {
    const edgeFaces = new Map<string, { edge: [number, number]; faces: number[] }>();
    for (let fi = 0; fi < faceList.length; fi++) {
      const f = faceList[fi];
      for (let k = 0; k < f.length; k++) {
        const u = f[k];
        const v = f[(k + 1) % f.length];
        const a = Math.min(u, v);
        const b = Math.max(u, v);
        const key = `${a},${b}`;
        const rec = edgeFaces.get(key);
        if (rec) rec.faces.push(fi);
        else edgeFaces.set(key, { edge: [a, b], faces: [fi] });
      }
    }
    const result: PolyhedronEdgeAngle[] = [];
    for (const { edge, faces: adj } of edgeFaces.values()) {
      if (adj.length === 2) {
        const ang = Math.PI - vectorAngle(normals[adj[0]], normals[adj[1]]);
        result.push({ edge, angle: ang });
      }
    }
    return result;
  }

  if (mode === 'solid') {
    const out = new Array<number>(verts.length);
    for (let vi = 0; vi < verts.length; vi++) {
      // Collect directed neighbor pairs around vertex `vi` and order neighbors cyclically.
      const neighbors = new Set<number>();
      let avgNormal: Vec = [0, 0, 0];
      for (let fi = 0; fi < faceList.length; fi++) {
        const f = faceList[fi];
        const pos = f.indexOf(vi);
        if (pos === -1) continue;
        neighbors.add(f[(pos - 1 + f.length) % f.length]);
        neighbors.add(f[(pos + 1) % f.length]);
        const nLen = vecNorm(normals[fi]);
        if (nLen > 0) avgNormal = vecAdd(avgNormal, vecScale(normals[fi], 1 / nLen));
      }
      const axisLen = vecNorm(avgNormal);
      const axis = vecScale(avgNormal, 1 / axisLen);
      // Build orthonormal tangent basis (t1, t2) orthogonal to `axis`.
      const ref: Vec = Math.abs(axis[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
      const t1Raw = vecCross3(axis, ref);
      const t1 = vecScale(t1Raw, 1 / vecNorm(t1Raw));
      const t2 = vecCross3(axis, t1);
      const ordered = Array.from(neighbors).sort((u, w) => {
        const du = vecSub(verts[u], verts[vi]);
        const dw = vecSub(verts[w], verts[vi]);
        return (
          Math.atan2(vecDot(du, t2), vecDot(du, t1)) - Math.atan2(vecDot(dw, t2), vecDot(dw, t1))
        );
      });
      out[vi] = solidAngle(
        verts[vi],
        ordered.map((idx) => verts[idx])
      );
    }
    return out;
  }

  throw new RangeError(
    `polyhedronAngle: mode must be 'dihedral' or 'solid' (got "${String(mode)}")`
  );
}

// =============================================================================
// Rotation Matrices: EulerMatrix & RollPitchYawMatrix
// =============================================================================

function axisRotation(axis: number, theta: number): Mat3 {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  if (axis === 1) {
    return [
      [1, 0, 0],
      [0, c, -s],
      [0, s, c],
    ];
  }
  if (axis === 2) {
    return [
      [c, 0, s],
      [0, 1, 0],
      [-s, 0, c],
    ];
  }
  if (axis === 3) {
    return [
      [c, -s, 0],
      [s, c, 0],
      [0, 0, 1],
    ];
  }
  throw new RangeError(`Invalid rotation axis ${axis} (expected 1, 2, or 3)`);
}

function mulMat3(A: Mat3, B: Mat3): Mat3 {
  const out: Mat3 = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      out[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
    }
  }
  return out;
}

/**
 * Construct a 3x3 Euler rotation matrix `R_a(alpha) * R_b(beta) * R_c(gamma)`
 * (Mathematica `EulerMatrix`).
 *
 * Defaults to the ZYZ convention `axes = [3, 2, 3]` matching Mathematica `EulerMatrix[{a, b, g}]`.
 *
 * @param angles - Triple `[alpha, beta, gamma]` in radians.
 * @param axes - Axis indices `[a, b, c]` with each in `{1, 2, 3}` (default `[3, 2, 3]`).
 * @returns 3x3 orthogonal rotation matrix.
 */
export function eulerMatrix(
  angles: readonly [number, number, number] | number[],
  axes: readonly [number, number, number] | number[] = [3, 2, 3]
): Mat3 {
  const ang = toNumberVector(angles, 'eulerMatrix');
  const ax = toNumberVector(axes, 'eulerMatrix');
  assertPointDim(ang, 3, 'eulerMatrix');
  assertPointDim(ax, 3, 'eulerMatrix');
  const R1 = axisRotation(ax[0], ang[0]);
  const R2 = axisRotation(ax[1], ang[1]);
  const R3 = axisRotation(ax[2], ang[2]);
  return mulMat3(mulMat3(R1, R2), R3);
}

/**
 * Construct a 3x3 Roll-Pitch-Yaw rotation matrix (Mathematica `RollPitchYawMatrix`).
 *
 * Matches Mathematica's definition:
 * `rollPitchYawMatrix([alpha, beta, gamma], [a, b, c]) === eulerMatrix([gamma, beta, alpha], [c, b, a])`,
 * defaulting to fixed-axis `[1, 2, 3]` (`R_z(gamma) * R_y(beta) * R_x(alpha)`).
 *
 * @param angles - Triple `[alpha, beta, gamma]` (roll, pitch, yaw) in radians.
 * @param axes - Optional axis triple `[a, b, c]` (default `[1, 2, 3]`).
 * @returns 3x3 orthogonal rotation matrix.
 */
export function rollPitchYawMatrix(
  angles: readonly [number, number, number] | number[],
  axes: readonly [number, number, number] | number[] = [1, 2, 3]
): Mat3 {
  const ang = toNumberVector(angles, 'rollPitchYawMatrix');
  const ax = toNumberVector(axes, 'rollPitchYawMatrix');
  assertPointDim(ang, 3, 'rollPitchYawMatrix');
  assertPointDim(ax, 3, 'rollPitchYawMatrix');
  return eulerMatrix([ang[2], ang[1], ang[0]], [ax[2], ax[1], ax[0]]);
}

// =============================================================================
// AngleVector, AnglePath, AnglePath3D, AngleBisector, CirclePoints
// =============================================================================

/**
 * Construct a 2-D vector from an angle (and optional radius and base point; Mathematica `AngleVector`).
 *
 * Forms:
 * - `angleVector(theta)` -> `[cos(theta), sin(theta)]`
 * - `angleVector(r, theta)` -> `[r * cos(theta), r * sin(theta)]`
 * - `angleVector([x0, y0], theta)` -> `[x0 + cos(theta), y0 + sin(theta)]`
 * - `angleVector([x0, y0], [r, theta])` -> `[x0 + r * cos(theta), y0 + r * sin(theta)]`
 *
 * @param a - Angle `theta`, radius `r`, or base point `[x0, y0]`.
 * @param b - Optional angle `theta` or `[r, theta]` pair.
 * @returns 2-D point/vector `[x, y]`.
 */
export function angleVector(a: number | number[], b?: number | [number, number]): [number, number] {
  if (typeof a === 'number') {
    if (b === undefined) return [Math.cos(a), Math.sin(a)];
    if (typeof b === 'number') return [a * Math.cos(b), a * Math.sin(b)];
    throw new TypeError('angleVector: second argument must be a number when first is a number');
  }
  const origin = toNumberVector(a, 'angleVector');
  assertPointDim(origin, 2, 'angleVector');
  if (typeof b === 'number') {
    return [origin[0] + Math.cos(b), origin[1] + Math.sin(b)];
  }
  if (Array.isArray(b)) {
    const rt = toNumberVector(b, 'angleVector');
    assertPointDim(rt, 2, 'angleVector');
    return [origin[0] + rt[0] * Math.cos(rt[1]), origin[1] + rt[0] * Math.sin(rt[1])];
  }
  throw new TypeError('angleVector: expected angle or [r, theta] as second argument');
}

/** Options for {@link anglePath}. */
export interface AnglePathOptions {
  /** Starting 2-D point (default `[0, 0]`). */
  origin?: [number, number];
  /** Initial heading angle in radians (default `0`). */
  initialAngle?: number;
}

/**
 * Generate a 2-D path by taking consecutive steps with relative turn angles
 * (Mathematica `AnglePath`).
 *
 * Each step is either a turn angle `dtheta` (step length `1`) or a pair `[length, dtheta]`.
 *
 * @param steps - Sequence of turn angles or `[length, dtheta]` pairs.
 * @param options - Optional `{ origin, initialAngle }`.
 * @returns Array of `steps.length + 1` points `[[x0, y0], ...]`.
 */
export function anglePath(
  steps: readonly (number | readonly [number, number])[],
  options?: AnglePathOptions
): [number, number][] {
  if (!Array.isArray(steps)) throw new TypeError('anglePath: steps must be an array');
  const origin = options?.origin ?? [0, 0];
  let x = origin[0];
  let y = origin[1];
  let heading = options?.initialAngle ?? 0;
  const path: [number, number][] = [[x, y]];
  for (const step of steps) {
    let r: number;
    let dtheta: number;
    if (typeof step === 'number') {
      r = 1;
      dtheta = step;
    } else if (Array.isArray(step) && step.length === 2) {
      r = step[0];
      dtheta = step[1];
    } else {
      throw new TypeError('anglePath: each step must be a number or [length, dtheta] pair');
    }
    heading += dtheta;
    x += r * Math.cos(heading);
    y += r * Math.sin(heading);
    path.push([x, y]);
  }
  return path;
}

/** Options for {@link anglePath3D}. */
export interface AnglePath3DOptions {
  /** Starting 3-D point (default `[0, 0, 0]`). */
  origin?: [number, number, number];
}

/**
 * Generate a 3-D turtle path from consecutive Euler yaw-pitch-roll rotations
 * (Mathematica `AnglePath3D`).
 *
 * Each step is `[yaw, pitch, roll]` (unit step along the updated local x-axis) or
 * `[length, yaw, pitch, roll]`.
 *
 * @param steps - Array of `[yaw, pitch, roll]` or `[length, yaw, pitch, roll]` steps.
 * @param options - Optional `{ origin }`.
 * @returns Array of `steps.length + 1` 3-D points.
 */
export function anglePath3D(
  steps: readonly (readonly number[])[],
  options?: AnglePath3DOptions
): [number, number, number][] {
  if (!Array.isArray(steps)) throw new TypeError('anglePath3D: steps must be an array');
  const origin = options?.origin ?? [0, 0, 0];
  let x = origin[0];
  let y = origin[1];
  let z = origin[2];
  let frame: Mat3 = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  const path: [number, number, number][] = [[x, y, z]];
  for (const step of steps) {
    if (!Array.isArray(step) || (step.length !== 3 && step.length !== 4)) {
      throw new TypeError(
        'anglePath3D: each step must be [yaw, pitch, roll] or [length, yaw, pitch, roll]'
      );
    }
    const len = step.length === 4 ? step[0] : 1;
    const yaw = step.length === 4 ? step[1] : step[0];
    const pitch = step.length === 4 ? step[2] : step[1];
    const roll = step.length === 4 ? step[3] : step[2];
    frame = mulMat3(frame, eulerMatrix([yaw, pitch, roll], [3, 2, 1]));
    // Advance along the local x-axis (column 0 of `frame`).
    x += len * frame[0][0];
    y += len * frame[1][0];
    z += len * frame[2][0];
    path.push([x, y, z]);
  }
  return path;
}

/** Ray representation returned by {@link angleBisector} and triangle bisectors. */
export interface GeometricRay {
  readonly origin: number[];
  readonly direction: number[];
}

/**
 * Compute the interior or exterior angle bisector ray of angle `< p1 q p2` at vertex `q`
 * (Mathematica `AngleBisector`).
 *
 * @param p1 - First ray point.
 * @param q - Vertex point.
 * @param p2 - Second ray point.
 * @param kind - `'interior'` (default) or `'exterior'`.
 * @returns `{ origin, direction }` with unit-length `direction`.
 */
export function angleBisector(
  p1: unknown,
  q: unknown,
  p2: unknown,
  kind: 'interior' | 'exterior' = 'interior'
): GeometricRay {
  const a = toNumberVector(p1, 'angleBisector');
  const v = toNumberVector(q, 'angleBisector');
  const b = toNumberVector(p2, 'angleBisector');
  if (a.length !== v.length || b.length !== v.length || v.length < 2) {
    throw new RangeError('angleBisector: points must share the same dimension >= 2');
  }
  const u1 = vecSub(a, v);
  const u2 = vecSub(b, v);
  const n1 = vecNorm(u1);
  const n2 = vecNorm(u2);
  if (n1 === 0 || n2 === 0) {
    throw new RangeError('angleBisector: degenerate zero-length ray');
  }
  const e1 = vecScale(u1, 1 / n1);
  const e2 = vecScale(u2, 1 / n2);
  if (kind !== 'interior' && kind !== 'exterior') {
    throw new RangeError(
      `angleBisector: kind must be 'interior' or 'exterior' (got "${String(kind)}")`
    );
  }
  const combined = kind === 'interior' ? vecAdd(e1, e2) : vecSub(e1, e2);
  const cn = vecNorm(combined);
  if (cn < 1e-14) {
    if (v.length === 2) {
      return { origin: v.slice(), direction: [e1[1] === 0 ? 0 : -e1[1], e1[0]] };
    }
    throw new RangeError('angleBisector: collinear rays do not define a unique bisector in >2D');
  }
  return { origin: v.slice(), direction: vecScale(combined, 1 / cn) };
}

/** Options for {@link circlePoints}. */
export interface CirclePointsOptions {
  /** Circle radius (default `1`). */
  radius?: number;
  /** Starting angle in radians (default `-pi/2 + pi/n`, matching Mathematica `CirclePoints[n]`). */
  startAngle?: number;
  /** Center `[cx, cy]` (default `[0, 0]`). */
  center?: [number, number];
}

/**
 * Generate `n` equally spaced points on a circle (Mathematica `CirclePoints`).
 *
 * Uses Mathematica's default phase `-pi/2 + pi/n` so regular polygons sit flat on a horizontal base.
 *
 * @param n - Non-negative integer number of points.
 * @param options - Optional `{ radius, startAngle, center }`.
 * @returns Array of `n` 2-D points `[x, y]`.
 */
export function circlePoints(n: number, options?: CirclePointsOptions): [number, number][] {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`circlePoints: n must be a non-negative integer (got ${n})`);
  }
  if (n === 0) return [];
  const r = options?.radius ?? 1;
  const start = options?.startAngle ?? -Math.PI / 2 + Math.PI / n;
  const [cx, cy] = options?.center ?? [0, 0];
  const step = (2 * Math.PI) / n;
  const pts: [number, number][] = new Array(n);
  for (let k = 0; k < n; k++) {
    const theta = start + k * step;
    pts[k] = [cx + r * Math.cos(theta), cy + r * Math.sin(theta)];
  }
  return pts;
}

// =============================================================================
// TriangleConstruct (Mathematica TriangleConstruct)
// =============================================================================

/** Circle descriptor `{ center, radius }` returned by {@link triangleConstruct}. */
export interface GeometricCircle {
  readonly center: number[];
  readonly radius: number;
}

/** Supported construction names for {@link triangleConstruct}. */
export type TriangleConstructType =
  | 'Circumcenter'
  | 'Circumcircle'
  | 'Incenter'
  | 'Incircle'
  | 'Centroid'
  | 'Orthocenter'
  | 'NinePointCenter'
  | 'NinePointCircle'
  | 'MedialTriangle'
  | 'OrthicTriangle'
  | 'Altitude'
  | 'Median'
  | 'PerpendicularBisector'
  | 'AngleBisector';

function footOfAltitude(vertex: Vec, lineA: Vec, lineB: Vec): Vec {
  const d = vecSub(lineB, lineA);
  const d2 = vecDot(d, d);
  const t = vecDot(vecSub(vertex, lineA), d) / d2;
  return vecAdd(lineA, vecScale(d, t));
}

/**
 * Construct geometric centers, circles, sub-triangles, and lines for a triangle `[A, B, C]`
 * (Mathematica `TriangleConstruct`).
 *
 * Works for both 2-D and 3-D triangles (`PerpendicularBisector` requires 2-D).
 *
 * @param vertices - Three triangle vertices `[A, B, C]`.
 * @param type - Construction name (e.g. `'Circumcenter'`, `'Incircle'`, `'Orthocenter'`, `'Centroid'`).
 * @returns Point, {@link GeometricCircle}, triangle vertices, segments, or {@link GeometricRay}s.
 * @throws RangeError when the triangle is degenerate (collinear) or `type` is unsupported.
 */
export function triangleConstruct(
  vertices: unknown,
  type: TriangleConstructType
): number[] | GeometricCircle | number[][] | number[][][] | GeometricRay[] {
  const raw = isUfuncMatrixLike(vertices) ? vertices.toArray() : vertices;
  if (!Array.isArray(raw) || raw.length !== 3) {
    throw new RangeError('triangleConstruct: expected 3 triangle vertices [A, B, C]');
  }
  const A = toNumberVector(raw[0], 'triangleConstruct');
  const B = toNumberVector(raw[1], 'triangleConstruct');
  const C = toNumberVector(raw[2], 'triangleConstruct');
  const dim = A.length;
  if (B.length !== dim || C.length !== dim || (dim !== 2 && dim !== 3)) {
    throw new RangeError(
      'triangleConstruct: vertices must be 2-D or 3-D points of equal dimension'
    );
  }

  const a = vecNorm(vecSub(B, C));
  const b = vecNorm(vecSub(C, A));
  const c = vecNorm(vecSub(A, B));
  const p = a + b + c;
  const s = p / 2;
  const areaSq = s * (s - a) * (s - b) * (s - c);
  const area = areaSq > 0 ? Math.sqrt(areaSq) : 0;

  if (type === 'Centroid') {
    return vecScale(vecAdd(vecAdd(A, B), C), 1 / 3);
  }
  const mA = vecScale(vecAdd(B, C), 0.5);
  const mB = vecScale(vecAdd(C, A), 0.5);
  const mC = vecScale(vecAdd(A, B), 0.5);
  if (type === 'MedialTriangle') return [mA, mB, mC];
  if (type === 'Median') {
    return [
      [A.slice(), mA],
      [B.slice(), mB],
      [C.slice(), mC],
    ];
  }

  if (area <= 1e-14 * p * p) {
    throw new RangeError(`triangleConstruct: degenerate (collinear) triangle for '${type}'`);
  }

  if (type === 'Incenter' || type === 'Incircle') {
    const center = vecScale(vecAdd(vecAdd(vecScale(A, a), vecScale(B, b)), vecScale(C, c)), 1 / p);
    if (type === 'Incenter') return center;
    return { center, radius: area / s };
  }

  // Exact barycentric circumcenter (valid in both 2-D and 3-D).
  const a2 = a * a;
  const b2 = b * b;
  const c2 = c * c;
  const wA = a2 * (b2 + c2 - a2);
  const wB = b2 * (c2 + a2 - b2);
  const wC = c2 * (a2 + b2 - c2);
  const wSum = wA + wB + wC;
  const circumcenter = vecScale(
    vecAdd(vecAdd(vecScale(A, wA), vecScale(B, wB)), vecScale(C, wC)),
    1 / wSum
  );
  const circumradius = (a * b * c) / (4 * area);

  if (type === 'Circumcenter') return circumcenter;
  if (type === 'Circumcircle') return { center: circumcenter, radius: circumradius };

  // Euler identity: H = A + B + C - 2 * O.
  const orthocenter = vecSub(vecAdd(vecAdd(A, B), C), vecScale(circumcenter, 2));
  if (type === 'Orthocenter') return orthocenter;

  if (type === 'NinePointCenter' || type === 'NinePointCircle') {
    const center = vecScale(vecAdd(circumcenter, orthocenter), 0.5);
    if (type === 'NinePointCenter') return center;
    return { center, radius: circumradius / 2 };
  }

  if (type === 'OrthicTriangle' || type === 'Altitude') {
    const hA = footOfAltitude(A, B, C);
    const hB = footOfAltitude(B, C, A);
    const hC = footOfAltitude(C, A, B);
    if (type === 'OrthicTriangle') return [hA, hB, hC];
    return [
      [A.slice(), hA],
      [B.slice(), hB],
      [C.slice(), hC],
    ];
  }

  if (type === 'AngleBisector') {
    return [angleBisector(B, A, C), angleBisector(C, B, A), angleBisector(A, C, B)];
  }

  if (type === 'PerpendicularBisector') {
    if (dim !== 2) {
      throw new RangeError('triangleConstruct: PerpendicularBisector requires 2-D vertices');
    }
    const sideBisector = (p1: Vec, p2: Vec): GeometricRay => {
      const mid = vecScale(vecAdd(p1, p2), 0.5);
      const d = vecSub(p2, p1);
      const len = vecNorm(d);
      return { origin: mid, direction: [-d[1] / len, d[0] / len] };
    };
    return [sideBisector(B, C), sideBisector(C, A), sideBisector(A, B)];
  }

  throw new RangeError(`triangleConstruct: unknown construction type "${String(type)}"`);
}
