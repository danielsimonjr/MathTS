/**
 * Least-squares fitting of geometric shapes to points, matching Mathematica `RegionFit`.
 *
 * @packageDocumentation
 */

import { makeCircleRegion, makeSphereRegion } from '../triangles-spheres-predicates.js';
import { InfiniteLine, Simplex } from '../primitives.js';
import type { RegionObject } from '../region-base.js';
import { cylinder, ellipsoid, hyperplane } from '../region-primitives.js';
import {
  cross3,
  orthonormalBasis,
  solveRegionLinearSystem,
  toPoints,
  vecDist,
  vecDot,
  vecNorm,
  type GeometricRegionSpec,
} from '../region-types.js';
import { symmetricEigenpairs, vecAxpy, vecSub } from './cell-numerics.js';
import { ellipsoidShape } from './smooth-shapes.js';

/** Shapes accepted by {@link regionFit}. */
export type RegionFitShape =
  'Line' | 'InfiniteLine' | 'InfinitePlane' | 'Circle' | 'Sphere' | 'Ellipsoid' | 'Cylinder';

/** Result of {@link regionFit}. */
export interface RegionFitResult {
  /** Fitted region. */
  readonly region: RegionObject | GeometricRegionSpec;
  /** Root mean square of the orthogonal distances to the shape's line, plane or surface. */
  readonly rms: number;
}

/** Levenberg-Marquardt minimization of `sum f_i^2` with central differences. */
function leastSquares(
  f: (x: readonly number[]) => number[],
  start: readonly number[],
  step: readonly number[]
): { x: number[]; cost: number } {
  const norm = (r: readonly number[]): number => r.reduce((s, v) => s + v * v, 0);
  let x = start.slice();
  let r = f(x);
  let cost = norm(r);
  let damp = 1e-3;
  /** Gradient and Gauss-Newton matrix at `y` with residuals `res`. */
  const normal = (
    y: readonly number[],
    res: readonly number[]
  ): { g: number[]; jtj: number[][] } => {
    const jac = y.map((_, i) => {
      const h = 1e-5 * step[i];
      const at = (t: number): number[] => f(y.map((v, j) => (i === j ? v + t : v)));
      const [a, b] = [at(h), at(-h)];
      return a.map((v, k) => (v - b[k]) / (2 * h));
    });
    return { g: jac.map((c) => vecDot(c, res)), jtj: jac.map((a) => jac.map((b) => vecDot(a, b))) };
  };
  for (let it = 0; it < 200; it++) {
    const { g, jtj } = normal(x, r);
    let improved = false;
    let small = false;
    for (let t = 0; t < 30; t++) {
      const a = jtj.map((row, i) => row.map((v, j) => (i === j ? v * (1 + damp) + 1e-300 : v)));
      const s = solveRegionLinearSystem(
        a,
        g.map((v) => -v),
        0
      );
      if (s === null) {
        damp = Math.max(damp * 10, 1e-12);
        continue;
      }
      const next = x.map((v, i) => v + s[i]);
      const nr = f(next);
      const nc = norm(nr);
      if (nc <= cost) {
        small = s.every((v, i) => Math.abs(v) <= 1e-13 * step[i]);
        improved = nc < cost;
        x = next;
        r = nr;
        cost = nc;
        damp = Math.max(damp / 10, 1e-15);
        break;
      }
      damp = Math.max(damp * 10, 1e-12);
      if (damp > 1e12) break;
    }
    if (!improved || small) break;
  }
  // The cost is flat to rounding within about 1e-8 of the minimum; the gradient is not.
  let now = normal(x, r);
  for (let it = 0; it < 20; it++) {
    const s = solveRegionLinearSystem(
      now.jtj,
      now.g.map((v) => -v),
      0
    );
    if (s === null) break;
    const next = x.map((v, i) => v + s[i]);
    const nr = f(next);
    const then = normal(next, nr);
    if (!(norm(then.g) < norm(now.g)) || norm(nr) > cost * (1 + 1e-9)) break;
    x = next;
    r = nr;
    now = then;
  }
  return { x, cost: norm(r) };
}

function meanOf(pts: readonly number[][]): number[] {
  return pts[0].map((_, i) => pts.reduce((s, p) => s + p[i], 0) / pts.length);
}

function covariance(
  pts: readonly number[][],
  c: readonly number[]
): { values: number[]; vectors: number[][] } {
  const q = pts.map((p) => vecSub(p, c));
  return symmetricEigenpairs(
    c.map((_, i) => c.map((_u, j) => q.reduce((s, p) => s + p[i] * p[j], 0) / pts.length))
  );
}

/** Orthogonal distance fit of a sphere in any dimension, started from the algebraic fit. */
function fitSphere(
  pts: readonly number[][],
  size: number
): { c: number[]; r: number; cost: number } {
  const d = pts[0].length;
  const o = meanOf(pts);
  const rows = pts.map((p) => {
    const q = vecSub(p, o).map((x) => x / size);
    return { a: [...q.map((x) => 2 * x), 1], b: vecDot(q, q) };
  });
  const n = d + 1;
  const sol = solveRegionLinearSystem(
    Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_u, j) => rows.reduce((s, e) => s + e.a[i] * e.a[j], 0))
    ),
    Array.from({ length: n }, (_, i) => rows.reduce((s, e) => s + e.a[i] * e.b, 0))
  );
  if (sol === null) throw new RangeError('regionFit: the points lie on a common line or plane');
  const c0 = sol.slice(0, d);
  const r0 = Math.sqrt(Math.max(0, sol[d] + vecDot(c0, c0)));
  const unit = pts.map((p) => vecSub(p, o).map((x) => x / size));
  // The best radius for a centre is the mean distance.
  const parts = (c: readonly number[]): number[] => unit.map((p) => vecDist(p, c));
  const f = (c: readonly number[]): number[] => {
    const l = parts(c);
    const m = l.reduce((s, x) => s + x, 0) / l.length;
    return l.map((x) => x - m);
  };
  const { x, cost } = leastSquares(f, c0, new Array<number>(d).fill(Math.max(1, r0)));
  const l = parts(x);
  return {
    c: x.map((v, i) => o[i] + size * v),
    r: (size * l.reduce((s, v) => s + v, 0)) / l.length,
    cost: cost * size * size,
  };
}

function fitCylinder(
  pts: readonly number[][],
  size: number
): { p0: number[]; p1: number[]; r: number; cost: number } {
  const o = meanOf(pts);
  const unit = pts.map((p) => vecSub(p, o).map((x) => x / size));
  const { vectors } = covariance(unit, [0, 0, 0]);
  const starts = [
    ...vectors,
    ...[1, -1].flatMap((s) => [0, 1, 2].map((i) => vecAxpy(vectors[i], s, vectors[(i + 1) % 3]))),
  ];
  let best: { x: number[]; cost: number; w: number[]; e: number[]; g: number[] } | null = null;
  const profile = (
    w: readonly number[],
    e: readonly number[],
    g: readonly number[],
    x: readonly number[]
  ): { dir: number[]; l: number[] } => {
    const v = w.map((y, i) => y + x[0] * e[i] + x[1] * g[i]);
    const n = vecNorm(v);
    const dir = v.map((y) => y / n);
    const base = e.map((y, i) => x[2] * y + x[3] * g[i]);
    return { dir, l: unit.map((p) => vecNorm(cross3(vecSub(p, base), dir))) };
  };
  for (const s of starts) {
    const [w, e, g] = orthonormalBasis([s, [1, 0, 0], [0, 1, 0], [0, 0, 1]], 1e-6);
    const f = (x: readonly number[]): number[] => {
      const { l } = profile(w, e, g, x);
      const m = l.reduce((a, y) => a + y, 0) / l.length;
      return l.map((y) => y - m);
    };
    const flat = unit.map((p) => [vecDot(p, e), vecDot(p, g)]);
    let c = [0, 0];
    try {
      c = fitSphere(flat, 1).c;
    } catch {
      c = [0, 0];
    }
    if (!(vecNorm(c) < 100)) c = [0, 0];
    const r = leastSquares(f, [0, 0, ...c], [1, 1, 1, 1]);
    if (best === null || r.cost < best.cost) best = { ...r, w, e, g };
  }
  if (best === null) throw new RangeError('regionFit: the cylinder fit found no axis');
  const { x, w, e, g } = best;
  const { dir, l } = profile(w, e, g, x);
  const base = e.map((y, i) => x[2] * y + x[3] * g[i]);
  const t = unit.map((p) => vecDot(vecSub(p, base), dir));
  const end = (s: number): number[] => base.map((y, i) => o[i] + size * (y + s * dir[i]));
  return {
    p0: end(Math.min(...t)),
    p1: end(Math.max(...t)),
    r: (size * l.reduce((a, y) => a + y, 0)) / l.length,
    cost: best.cost * size * size,
  };
}

/** Shape matrix `L L^T` from the packed lower triangle `L`. */
function shapeOf(x: readonly number[], d: number): number[][] {
  const l = Array.from({ length: d }, () => new Array<number>(d).fill(0));
  let k = d;
  for (let i = 0; i < d; i++) for (let j = 0; j <= i; j++) l[i][j] = x[k++];
  return l.map((a) => l.map((b) => vecDot(a, b)));
}

function fitEllipsoid(
  pts: readonly number[][],
  size: number
): { c: number[]; shape: number[][]; cost: number } {
  const d = pts[0].length;
  const o = meanOf(pts);
  const unit = pts.map((p) => vecSub(p, o).map((x) => x / size));
  const { values, vectors } = covariance(
    unit,
    o.map(() => 0)
  );
  if (!(values[0] > 1e-12 * values[d - 1])) throw new RangeError('regionFit: the points are flat');
  // Points on an ellipsoid surface have second moments axes^2 / d.
  const spread = o.map((_, i) =>
    o.map((_u, j) => d * values.reduce((s, v, k) => s + v * vectors[k][i] * vectors[k][j], 0))
  );
  const starts = [{ c: o.map(() => 0), m: spread }];
  const algebraic = quadricStart(unit);
  if (algebraic !== null) starts.unshift(algebraic);
  let best: { x: number[]; cost: number } | null = null;
  for (const s of starts) {
    const l = cholesky(s.m);
    if (l === null) continue;
    const x0 = [...s.c, ...l.flatMap((r, i) => r.slice(0, i + 1))];
    const f = (x: readonly number[]): number[] => {
      const c = x.slice(0, d);
      const e = ellipsoidShape(c, shapeOf(x, d));
      if (!e.axes.every((a) => a > 1e-9 && Number.isFinite(a))) return unit.map(() => 1e6);
      return unit.map((p) => {
        const q = e.frame.map((v) => vecDot(v, vecSub(p, c)));
        const inside = q.reduce((t, v, i) => t + (v / e.axes[i]) ** 2, 0) < 1;
        return (inside ? -1 : 1) * vecDist(p, (e.boundaryNearest ?? e.nearest)(p));
      });
    };
    const r = leastSquares(
      f,
      x0,
      x0.map(() => 1)
    );
    if (best === null || r.cost < best.cost) best = r;
  }
  if (best === null) throw new RangeError('regionFit: no ellipsoid fits the points');
  return {
    c: best.x.slice(0, d).map((v, i) => o[i] + size * v),
    shape: shapeOf(best.x, d).map((r) => r.map((v) => v * size * size)),
    cost: best.cost * size * size,
  };
}

function cholesky(a: readonly (readonly number[])[]): number[][] | null {
  const n = a.length;
  const l = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      const s = a[i][j] - vecDot(l[i].slice(0, j), l[j].slice(0, j));
      if (i === j) {
        if (!(s > 0)) return null;
        l[i][i] = Math.sqrt(s);
      } else l[i][j] = s / l[j][j];
    }
  }
  return l;
}

/** Ellipsoid of the algebraic fit `x^T Q x + g x = 1`, or null when it is no ellipsoid. */
function quadricStart(pts: readonly number[][]): { c: number[]; m: number[][] } | null {
  const d = pts[0].length;
  const at: [number, number][] = [];
  for (let i = 0; i < d; i++) for (let j = i; j < d; j++) at.push([i, j]);
  const rows = pts.map((p) => [...at.map(([i, j]) => p[i] * p[j] * (i === j ? 1 : 2)), ...p]);
  const n = rows[0].length;
  const sol = solveRegionLinearSystem(
    Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_u, j) => rows.reduce((s, r) => s + r[i] * r[j], 0))
    ),
    Array.from({ length: n }, (_, i) => rows.reduce((s, r) => s + r[i], 0))
  );
  if (sol === null) return null;
  const q = Array.from({ length: d }, () => new Array<number>(d).fill(0));
  at.forEach(([i, j], k) => {
    q[i][j] = sol[k];
    q[j][i] = sol[k];
  });
  const g = sol.slice(at.length);
  const c = solveRegionLinearSystem(
    q,
    g.map((v) => -0.5 * v)
  );
  if (c === null) return null;
  const level =
    1 +
    vecDot(
      c,
      q.map((r) => vecDot(r, c))
    );
  const e = symmetricEigenpairs(q.map((r) => r.map((v) => v / level)));
  if (!e.values.every((v) => v > 0)) return null;
  return {
    c,
    m: q.map((_, i) =>
      q.map((_u, j) => e.values.reduce((s, v, k) => s + (e.vectors[k][i] * e.vectors[k][j]) / v, 0))
    ),
  };
}

/**
 * Best-fitting shape for a list of points, matching Mathematica
 * `RegionFit[points, "shape"]`. The sum of squared orthogonal distances is minimal.
 *
 * - `'InfiniteLine'`, `'InfinitePlane'`: through the centroid along the principal axes
 * - `'Line'`: the part of the best infinite line between the outermost projections
 * - `'Circle'` (2-D), `'Sphere'`: best centre and radius
 * - `'Ellipsoid'`: solid ellipsoid (ellipse in 2-D) whose surface fits best
 * - `'Cylinder'` (3-D): solid cylinder around the best axis, as long as the points require;
 *   the end caps do not take part in the fit
 *
 * The last three use a Levenberg-Marquardt iteration from algebraic starting values, so for
 * points far from the shape the result can be a local optimum.
 *
 * @param points - Points; more than the shape's degrees of freedom need
 * @param shape - Shape name
 */
export function regionFit(
  points: readonly (readonly number[])[],
  shape: RegionFitShape
): RegionFitResult {
  const fn = 'regionFit';
  const pts = toPoints(fn, points);
  const n = pts.length;
  const d = pts[0]?.length ?? 0;
  const need = (count: number): void => {
    if (n < count)
      throw new RangeError(`${fn}: '${shape}' needs at least ${count} points in ${d}-D, got ${n}`);
  };
  const only = (ok: boolean, what: string): void => {
    if (!ok) throw new RangeError(`${fn}: '${shape}' needs ${what} points`);
  };
  need(2);
  const c = meanOf(pts);
  const size = Math.max(...pts.map((p) => vecDist(p, c)));
  if (!(size > 0)) throw new RangeError(`${fn}: the points coincide`);
  const done = (region: RegionFitResult['region'], cost: number): RegionFitResult => ({
    region,
    rms: Math.sqrt(Math.max(0, cost) / n),
  });
  switch (shape) {
    case 'Line':
    case 'InfiniteLine': {
      const { vectors } = covariance(pts, c);
      const u = vectors[d - 1];
      const t = pts.map((p) => vecDot(vecSub(p, c), u));
      const cost = pts.reduce((s, p, i) => s + vecDist(p, vecAxpy(c, t[i], u)) ** 2, 0);
      return done(
        shape === 'Line'
          ? Simplex([vecAxpy(c, Math.min(...t), u), vecAxpy(c, Math.max(...t), u)])
          : InfiniteLine(c, u),
        cost
      );
    }
    case 'InfinitePlane': {
      only(d >= 2, 'at least 2-D');
      need(d);
      const { values, vectors } = covariance(pts, c);
      if (!(values[1] > 1e-14 * values[d - 1]))
        throw new RangeError(`${fn}: the best plane is not unique`);
      const w = vectors[0];
      const cost = pts.reduce((s, p) => s + vecDot(vecSub(p, c), w) ** 2, 0);
      return done(hyperplane(w, vecDot(w, c)), cost);
    }
    case 'Circle':
    case 'Sphere': {
      only(shape === 'Sphere' ? d >= 2 : d === 2, shape === 'Sphere' ? 'at least 2-D' : '2-D');
      need(d + 1);
      const s = fitSphere(pts, size);
      return done(
        shape === 'Circle' ? makeCircleRegion(s.c[0], s.c[1], s.r) : makeSphereRegion(s.c, s.r),
        s.cost
      );
    }
    case 'Ellipsoid': {
      only(d === 2 || d === 3, '2-D or 3-D');
      need((d * (d + 3)) / 2);
      const e = fitEllipsoid(pts, size);
      return done(ellipsoid(e.c, e.shape), e.cost);
    }
    case 'Cylinder': {
      only(d === 3, '3-D');
      need(5);
      const e = fitCylinder(pts, size);
      return done(cylinder([e.p0, e.p1], e.r), e.cost);
    }
    default:
      throw new RangeError(`${fn}: unknown shape '${String(shape)}'`);
  }
}
