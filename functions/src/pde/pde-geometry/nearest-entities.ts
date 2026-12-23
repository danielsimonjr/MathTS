/**
 * Closest edges and faces of a geometry ({@link nearestEdge}, {@link nearestFace}).
 * Distances to lines, circles, ellipses, planar faces and surfaces of revolution
 * are exact.
 *
 * @packageDocumentation
 */

import { assertFiniteNumberArray } from '../pde-core/validation.js';
import {
  applyAffine,
  applyAffineInverse,
  type PDEConicArc,
  type PDECurvedSurface,
  type PDEGeometry,
  type PDEGeometryEdge,
  type PDEGeometryFace,
} from './geometry-base.js';
import { assertGeometry } from './geometry-ops.js';

const TURN = 2 * Math.PI;

/** Distance from a point to a line segment, in any dimension. */
export function distanceToSegment(
  p: readonly number[],
  a: readonly number[],
  b: readonly number[]
): number {
  let along = 0;
  let square = 0;
  for (let i = 0; i < p.length; i++) {
    along += (p[i] - a[i]) * (b[i] - a[i]);
    square += (b[i] - a[i]) ** 2;
  }
  const t = square > 0 ? Math.min(1, Math.max(0, along / square)) : 0;
  return Math.hypot(...p.map((x, i) => x - a[i] - t * (b[i] - a[i])));
}

/** Distance from a point to a conic arc, in any dimension. */
export function distanceToConicArc(p: readonly number[], arc: PDEConicArc): number {
  const at = (t: number): number =>
    Math.hypot(
      ...p.map((x, i) => x - arc.center[i] - arc.u[i] * Math.cos(t) - arc.v[i] * Math.sin(t))
    );
  // The squared distance is a trigonometric polynomial of degree 2: at most two minima
  const n = 48;
  const step = (arc.to - arc.from) / n;
  const samples = Array.from({ length: n + 1 }, (_, i) => at(arc.from + i * step));
  let best = Math.min(samples[0], samples[n]);
  for (let i = 0; i <= n; i++) {
    if (samples[i] > (samples[i - 1] ?? Infinity) || samples[i] > (samples[i + 1] ?? Infinity)) {
      continue;
    }
    // Zero of the derivative of half the squared distance, by bisection
    const slope = (t: number): number => {
      const [c, s] = [Math.cos(t), Math.sin(t)];
      return p.reduce(
        (sum, x, k) =>
          sum + (arc.center[k] + arc.u[k] * c + arc.v[k] * s - x) * (arc.v[k] * c - arc.u[k] * s),
        0
      );
    };
    let lo = Math.max(arc.from, arc.from + (i - 1) * step);
    let hi = Math.min(arc.to, arc.from + (i + 1) * step);
    if (slope(lo) >= 0) hi = lo;
    if (slope(hi) <= 0) lo = hi;
    for (let k = 0; k < 60 && hi > lo; k++) {
      const mid = 0.5 * (lo + hi);
      if (slope(mid) > 0) hi = mid;
      else lo = mid;
    }
    best = Math.min(best, at(0.5 * (lo + hi)));
  }
  return best;
}

/** Distance from a point to a triangle in 3-D. */
export function distanceToTriangle(
  p: readonly number[],
  a: readonly number[],
  b: readonly number[],
  c: readonly number[]
): number {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const w = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const nx = u[1] * v[2] - u[2] * v[1];
  const ny = u[2] * v[0] - u[0] * v[2];
  const nz = u[0] * v[1] - u[1] * v[0];
  const nn = nx * nx + ny * ny + nz * nz;
  if (nn > 0) {
    // Barycentric coordinates of the foot of the perpendicular
    const beta =
      ((w[1] * v[2] - w[2] * v[1]) * nx +
        (w[2] * v[0] - w[0] * v[2]) * ny +
        (w[0] * v[1] - w[1] * v[0]) * nz) /
      nn;
    const gamma =
      ((u[1] * w[2] - u[2] * w[1]) * nx +
        (u[2] * w[0] - u[0] * w[2]) * ny +
        (u[0] * w[1] - u[1] * w[0]) * nz) /
      nn;
    if (beta >= 0 && gamma >= 0 && beta + gamma <= 1) {
      return Math.abs(w[0] * nx + w[1] * ny + w[2] * nz) / Math.sqrt(nn);
    }
  }
  return Math.min(
    distanceToSegment(p, a, b),
    distanceToSegment(p, b, c),
    distanceToSegment(p, c, a)
  );
}

function distanceToProfile(p: readonly number[], curve: PDECurvedSurface['curve']): number {
  return 'from' in curve ? distanceToConicArc(p, curve) : distanceToSegment(p, curve[0], curve[1]);
}

/** Point of the plane curve of a surface at `s` in `[0, 1]`. */
function profilePoint(curve: PDECurvedSurface['curve'], s: number): number[] {
  if (!('from' in curve)) return curve[0].map((x, i) => x + s * (curve[1][i] - x));
  const t = curve.from + s * (curve.to - curve.from);
  return curve.center.map((x, i) => x + curve.u[i] * Math.cos(t) + curve.v[i] * Math.sin(t));
}

/** Scale of a similarity matrix, or `0` for another matrix. */
function uniformScale(m: readonly (readonly number[])[]): number {
  const dot = (i: number, j: number): number =>
    m[0][i] * m[0][j] + m[1][i] * m[1][j] + m[2][i] * m[2][j];
  const square = dot(0, 0);
  const off = Math.abs(dot(0, 1)) + Math.abs(dot(0, 2)) + Math.abs(dot(1, 2));
  const spread = Math.abs(dot(1, 1) - square) + Math.abs(dot(2, 2) - square);
  return off + spread <= 1e-10 * square ? Math.sqrt(square) : 0;
}

/** Distance from a point to a surface of revolution. */
export function distanceToSurface(p: readonly number[], surface: PDECurvedSurface): number {
  const { curve, angle, frame } = surface;
  const scale = frame ? uniformScale(frame.matrix) : 1;
  if (scale > 0) {
    const [x, y, z] = frame ? applyAffineInverse(frame, p) : p;
    const rho = Math.hypot(x, y);
    const theta = ((Math.atan2(y, x) % TURN) + TURN) % TURN;
    if (theta <= angle) return scale * distanceToProfile([rho, z], curve);
    // Beyond the ends, the closest point lies on the nearer end curve
    return (
      scale *
      Math.min(
        ...[0, angle].map((t) => {
          const inPlane = x * Math.cos(t) + y * Math.sin(t);
          const across = y * Math.cos(t) - x * Math.sin(t);
          return Math.hypot(across, distanceToProfile([inPlane, z], curve));
        })
      )
    );
  }
  // Stretched surface: minimize over both parameters from the best sample, with
  // a search window that shrinks by half each step
  const at = (s: number, t: number): number => {
    const [r, z] = profilePoint(curve, s);
    const q = applyAffine(frame ?? identityMap, [r * Math.cos(t), r * Math.sin(t), z]);
    return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  };
  const n = 24;
  let best = { d: Infinity, s: 0, t: 0 };
  const search = (s0: number, t0: number, ds: number, dt: number, half: number): void => {
    for (let i = -half; i <= half; i++) {
      for (let j = -half; j <= half; j++) {
        const s = Math.min(1, Math.max(0, s0 + (i * ds) / half));
        const t = Math.min(angle, Math.max(0, t0 + (j * dt) / half));
        const d = at(s, t);
        if (d < best.d) best = { d, s, t };
      }
    }
  };
  search(0.5, angle / 2, 0.5, angle / 2, n);
  for (let k = 1; k < 45; k++) search(best.s, best.t, 2 ** -k, angle * 2 ** -k, 4);
  return best.d;
}

const identityMap = {
  matrix: [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  offset: [0, 0, 0],
};

/** The curved edge as a conic arc, or `null` for a straight edge. */
function edgeArc(gm: PDEGeometry, edge: PDEGeometryEdge): PDEConicArc | null {
  if (edge.arc) return edge.arc;
  if (edge.curveType === 'line' || !edge.center || !edge.radius) return null;
  const a = edge.radius;
  const isEllipse = edge.curveType === 'ellipse';
  const b = isEllipse ? (edge.radiusB ?? a) : a;
  const [c, s] = isEllipse ? [Math.cos(edge.rotation ?? 0), Math.sin(edge.rotation ?? 0)] : [1, 0];
  const center = edge.center;
  const angleOf = (vertex: number): number => {
    const [x, y] = gm.Vertices[vertex - 1];
    const dx = x - center[0];
    const dy = y - center[1];
    return Math.atan2((dy * c - dx * s) / b, (dx * c + dy * s) / a);
  };
  const from = angleOf(edge.startVertex);
  let to = angleOf(edge.endVertex);
  if (to <= from + 1e-10) to += TURN;
  return { center: [...center], u: [a * c, a * s], v: [-b * s, b * c], from, to };
}

/** Distance from a point to an edge. */
export function distanceToEdge(
  p: readonly number[],
  gm: PDEGeometry,
  edge: PDEGeometryEdge
): number {
  const arc = edgeArc(gm, edge);
  if (arc) return distanceToConicArc(p, arc);
  return distanceToSegment(p, gm.Vertices[edge.startVertex - 1], gm.Vertices[edge.endVertex - 1]);
}

/** Distance from a point to a face; a 2-D face contains its interior. */
export function distanceToFace(
  p: readonly number[],
  gm: PDEGeometry,
  face: PDEGeometryFace
): number {
  if (gm.Dimension === 2) {
    if (gm.findCellPoint([...p]) === face.id) return 0;
    const own = gm.Edges.filter((e) => face.edges.includes(e.id));
    return Math.min(...own.map((e) => distanceToEdge(p, gm, e)));
  }
  if (face.surface) return distanceToSurface(p, face.surface);
  const { Vertices } = gm;
  return (face.triangles ?? []).reduce(
    (best, [a, b, c]) =>
      Math.min(best, distanceToTriangle(p, Vertices[a], Vertices[b], Vertices[c])),
    Infinity
  );
}

/** Validate one point or a list of points. */
function queryPoints(
  fn: string,
  points: unknown,
  dim: number
): { list: number[][]; single: boolean } {
  if (!Array.isArray(points)) throw new TypeError(`${fn}: points must be an array`);
  const single = points.length > 0 && !Array.isArray(points[0]);
  const list = (single ? [points] : points).map((p, i) => {
    const q = assertFiniteNumberArray(fn, single ? 'points' : `points[${i}]`, p, dim);
    if (q.length !== dim) throw new RangeError(`${fn}: a point must have ${dim} coordinates`);
    return q;
  });
  return { list, single };
}

function nearest<T extends { readonly id: number }>(
  fn: string,
  gm: PDEGeometry,
  points: unknown,
  entities: readonly T[],
  distance: (p: readonly number[], entity: T) => number
): number | number[] {
  const { list, single } = queryPoints(fn, points, gm.Dimension);
  if (entities.length === 0) throw new RangeError(`${fn}: the geometry has no such entities`);
  const ids = list.map((p) => {
    let id = 0;
    let best = Infinity;
    for (const entity of entities) {
      const d = distance(p, entity);
      // Rounding must not decide between entities at one distance: the first one wins
      if (d < best - 1e-12 * (1 + d)) {
        best = d;
        id = entity.id;
      }
    }
    return id;
  });
  return single ? ids[0] : ids;
}

/**
 * IDs of the edges closest to points (MATLAB `nearestEdge(gm, coord)`). On equal
 * distance the smallest ID wins.
 *
 * @param points - One point, or a list of points
 * @returns One 1-based edge ID for a single point, else an array
 */
export function nearestEdge(gm: PDEGeometry, points: readonly number[]): number;
export function nearestEdge(gm: PDEGeometry, points: ReadonlyArray<readonly number[]>): number[];
export function nearestEdge(
  gm: PDEGeometry,
  points: readonly number[] | ReadonlyArray<readonly number[]>
): number | number[] {
  const g = assertGeometry('nearestEdge', gm);
  return nearest('nearestEdge', g, points, g.Edges, (p, e) => distanceToEdge(p, g, e));
}

/**
 * IDs of the faces closest to points (MATLAB `nearestFace(gm, coord)`). On equal
 * distance the smallest ID wins. The distance to a 2-D face is zero inside it.
 *
 * @param points - One point, or a list of points
 * @returns One 1-based face ID for a single point, else an array
 */
export function nearestFace(gm: PDEGeometry, points: readonly number[]): number;
export function nearestFace(gm: PDEGeometry, points: ReadonlyArray<readonly number[]>): number[];
export function nearestFace(
  gm: PDEGeometry,
  points: readonly number[] | ReadonlyArray<readonly number[]>
): number | number[] {
  const g = assertGeometry('nearestFace', gm);
  return nearest('nearestFace', g, points, g.Faces, (p, f) => distanceToFace(p, g, f));
}
