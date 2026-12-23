/**
 * Congruence and similarity of regions, matching Mathematica `RegionCongruent` and
 * `RegionSimilar`.
 *
 * @packageDocumentation
 */

import { orthonormalBasis, squareMatrixDet, vecDist, vecDot, vecNorm } from '../region-types.js';
import { symmetricEigenpairs, vecAxpy, vecSub } from './cell-numerics.js';
import { affineImage } from './derived-region.js';
import { chainEdges, hullSolid, plPoints } from './piecewise-linear.js';
import { hullPolyhedron } from './polygon-polyhedron.js';
import {
  modelCentroid,
  modelFarthest,
  modelMoment,
  modelScale,
  toRegionModel,
  type RegionInput,
  type RegionModel,
} from './region-model.js';
import { modelsEqual } from './region-relations.js';

/** Relative tolerance of lengths in the comparisons. */
const TOL = 1e-9;

/** Extreme points of a point set of any affine rank (at most 3), with a basis of its span. */
function extremePoints(input: readonly number[][]): { points: number[][]; rank: number } {
  const o = input[0];
  const rel = input.map((p) => vecSub(p, o)).sort((a, b) => vecNorm(b) - vecNorm(a));
  const size = vecNorm(rel[0]);
  if (size === 0) return { points: [o], rank: 0 };
  const basis = orthonormalBasis(
    rel.filter((v) => vecNorm(v) > 1e-10 * size),
    1e-9
  );
  const flat = input.map((p) => basis.map((b) => vecDot(b, vecSub(p, o))));
  const lift = (q: readonly number[]): number[] =>
    basis.reduce<number[]>((s, b, i) => vecAxpy(s, q[i], b), o);
  if (basis.length === 1) {
    const t = flat.map((q) => q[0]);
    return { points: [lift([Math.min(...t)]), lift([Math.max(...t)])], rank: 1 };
  }
  if (basis.length === 2)
    return { points: chainEdges(hullSolid(flat).simplices)[0].map(lift), rank: 2 };
  if (basis.length > 3) throw new RangeError('region comparison supports affine rank <= 3');
  return { points: hullPolyhedron(flat, size).vertices.map(lift), rank: 3 };
}

/** Indices of `rank + 1` well spread affinely independent points. */
function spreadFrame(pts: readonly number[][], rank: number): number[] {
  const c = pts[0].map((_, i) => pts.reduce((s, p) => s + p[i], 0) / pts.length);
  const far = (score: (p: readonly number[]) => number): number =>
    pts.reduce((b, p, i) => (score(p) > score(pts[b]) ? i : b), 0);
  const ids = [far((p) => vecDist(p, c))];
  while (ids.length <= rank) {
    const o = pts[ids[0]];
    const span = orthonormalBasis(ids.slice(1).map((i) => vecSub(pts[i], o)));
    ids.push(
      far((p) => {
        const v = vecSub(p, o);
        return vecNorm(span.reduce((w, b) => vecAxpy(w, -vecDot(w, b), b), v));
      })
    );
  }
  return ids;
}

/** Orthogonal matrix (rows) that sends the frame `from` to the congruent frame `to`. */
function frameRotation(from: readonly number[][], to: readonly number[][]): number[][] {
  const d = from[0].length;
  const axes = Array.from({ length: d }, (_, i) =>
    Array.from({ length: d }, (_u, j) => (i === j ? 1 : 0))
  );
  const basisOf = (f: readonly number[][]): number[][] => {
    const e = orthonormalBasis(
      f.slice(1).map((p) => vecSub(p, f[0])),
      1e-9
    );
    // Complete with the axes least covered by the span.
    const rest = axes
      .map((a) => ({ a, r: 1 - e.reduce((s, b) => s + vecDot(a, b) ** 2, 0) }))
      .sort((x, y) => y.r - x.r)
      .map((x) => x.a);
    return orthonormalBasis([...e, ...rest], 1e-6);
  };
  const u = basisOf(from);
  const v = basisOf(to);
  return axes.map((_, i) => axes.map((_x, j) => u.reduce((s, b, k) => s + v[k][i] * b[j], 0)));
}

function moved(
  a: RegionModel,
  r: readonly number[][],
  from: readonly number[],
  to: readonly number[]
): RegionModel {
  return affineImage(
    a,
    r,
    to.map((x, i) => x - vecDot(r[i], from))
  );
}

/** Searches an isometry between regions with vertices. */
function polyCongruent(a: RegionModel, b: RegionModel): boolean {
  const pts = (m: RegionModel): number[][] => (m.pl === null ? [] : plPoints(m.pl));
  const [ha, hb] = [extremePoints(pts(a)), extremePoints(pts(b))];
  if (ha.rank !== hb.rank || ha.points.length !== hb.points.length) return false;
  const tol = TOL * modelScale(a);
  const frame = spreadFrame(ha.points, ha.rank).map((i) => ha.points[i]);
  const spread = (p: readonly number[], all: readonly number[][]): number =>
    all.reduce((s, q) => s + vecDist(p, q), 0);
  const want = frame.map((p) => spread(p, ha.points));
  const have = hb.points.map((p) => spread(p, hb.points));
  const n = hb.points.length;
  const search = (ids: number[]): boolean => {
    const k = ids.length;
    if (k === frame.length) {
      const to = ids.map((i) => hb.points[i]);
      const r = frameRotation(frame, to);
      const image = ha.points.map((p) =>
        r.map((row, i) => vecDot(row, vecSub(p, frame[0])) + to[0][i])
      );
      if (!image.every((p) => hb.points.some((q) => vecDist(p, q) <= 100 * tol))) return false;
      return modelsEqual(moved(a, r, frame[0], to[0]), b);
    }
    for (let i = 0; i < n; i++) {
      if (ids.includes(i) || Math.abs(have[i] - want[k]) > 10 * n * tol) continue;
      if (
        ids.every(
          (j, q) =>
            Math.abs(vecDist(hb.points[i], hb.points[j]) - vecDist(frame[k], frame[q])) <= 10 * tol
        )
      ) {
        if (search([...ids, i])) return true;
      }
    }
    return false;
  };
  return search([]);
}

/** Centroid, principal axes and second moments. */
function principal(m: RegionModel): { c: number[]; axes: number[][]; values: number[] } {
  const c = modelCentroid(m).centroid;
  const d = m.emb;
  const id = c.map((_, i) => c.map((_u, j) => (i === j ? 1 : 0)));
  const z = affineImage(
    m,
    id,
    c.map((x) => -x)
  );
  const s = id.map((_, i) =>
    id.map((_u, j) =>
      modelMoment(
        z,
        Array.from({ length: d }, (_v, k) => (k === i ? 1 : 0) + (k === j ? 1 : 0))
      )
    )
  );
  const e = symmetricEigenpairs(s);
  return { c, axes: e.vectors, values: e.values };
}

/** Compares curved regions through centroids and principal axes. */
function curvedCongruent(a: RegionModel, b: RegionModel): boolean {
  const [p, q] = [principal(a), principal(b)];
  const top = Math.max(...p.values, ...q.values);
  if (p.values.some((v, i) => Math.abs(v - q.values[i]) > 1e-7 * top)) return false;
  const d = a.emb;
  const attempt = (from: readonly number[][], to: readonly number[][]): boolean => {
    for (let mask = 0; mask < 2 ** d; mask++) {
      const signed = to.map((v, i) => ((mask >> i) & 1 ? v.map((x) => -x) : v));
      const r = from.map((_, i) =>
        from.map((_u, j) => from.reduce((s, u, k) => s + signed[k][i] * u[j], 0))
      );
      if (
        Math.abs(Math.abs(squareMatrixDet(r)) - 1) < 1e-6 &&
        modelsEqual(moved(a, r, p.c, q.c), b)
      )
        return true;
    }
    return false;
  };
  if (attempt(p.axes, q.axes)) return true;
  const repeated = p.values.some((v, i) => i > 0 && v - p.values[i - 1] <= 1e-7 * top);
  if (!repeated) return false;
  // Equal moments leave the axes free: align the farthest points of both regions instead.
  const aligned = (m: RegionModel, f: { c: number[]; axes: number[][] }): number[][] => {
    const v = vecSub(modelFarthest(m, f.c), f.c);
    return orthonormalBasis([v, ...f.axes], 1e-6);
  };
  const [u, v] = [aligned(a, p), aligned(b, q)];
  if (u.length === d && v.length === d && attempt(u, v)) return true;
  throw new RangeError(
    `the congruence of regions of kind '${a.kind}' and '${b.kind}' with equal principal moments cannot be decided`
  );
}

/** Whether an isometry maps `a` onto `b`. */
function modelsCongruent(a: RegionModel, b: RegionModel): boolean {
  if (a.dim !== b.dim || a.bounded !== b.bounded) return false;
  if (a.dim === -Infinity) return true;
  if (!a.bounded) {
    const [f, g] = [a.flat?.frame, b.flat?.frame];
    if (f === undefined || g === undefined || f.rays.length > 1 || g.rays.length > 1) {
      throw new RangeError('this pair of unbounded regions cannot be compared');
    }
    return f.rays.length === g.rays.length;
  }
  if (a.round !== null && b.round !== null) {
    const [r, s] = [a.round.radius, b.round.radius];
    return a.round.surface === b.round.surface && Math.abs(r - s) <= TOL * Math.max(r, s);
  }
  const zero = new Array<number>(a.emb).fill(0);
  const [u, v] = [modelMoment(a, zero), modelMoment(b, zero)];
  const grid = [a, b].some((m) => m.pl === null && m.smooth === null);
  if (Math.abs(u - v) > (grid ? 1e-2 : 1e-7) * Math.max(u, v)) return false;
  if (a.pl !== null && b.pl !== null) return polyCongruent(a, b);
  if ((a.pl === null) !== (b.pl === null) || (a.round === null) !== (b.round === null)) {
    // A curved boundary cannot match a flat one, but a round region may hide in another kind.
    if (a.pl !== null || b.pl !== null) return false;
  }
  return curvedCongruent(a, b);
}

function pair(fn: string, a: RegionInput, b: RegionInput): [RegionModel, RegionModel] {
  const [x, y] = [toRegionModel(fn, a), toRegionModel(fn, b)];
  if (x.emb !== y.emb) {
    throw new RangeError(
      `${fn}: the regions have different embedding dimensions (${x.emb} and ${y.emb})`
    );
  }
  return [x, y];
}

/**
 * Whether two regions are equal up to translation, rotation and reflection, matching
 * Mathematica `RegionCongruent[r1, r2]`.
 *
 * Polygons, polyhedra and meshes are compared by matching the vertices of their convex hulls
 * and then the regions themselves; curved regions through their principal axes. Lengths may
 * differ by a relative `1e-9` (`1e-8` for curved regions).
 *
 * @param a - First region
 * @param b - Second region of the same embedding dimension
 */
export function regionCongruent(a: RegionInput, b: RegionInput): boolean {
  const [x, y] = pair('regionCongruent', a, b);
  return modelsCongruent(x, y);
}

/**
 * Whether two regions have the same shape up to scaling and congruence, matching
 * Mathematica `RegionSimilar[r1, r2]`; tolerances as in {@link regionCongruent}.
 *
 * @param a - First region
 * @param b - Second region of the same embedding dimension
 */
export function regionSimilar(a: RegionInput, b: RegionInput): boolean {
  const [x, y] = pair('regionSimilar', a, b);
  if (x.dim !== y.dim || x.bounded !== y.bounded) return false;
  if (x.dim === -Infinity || !x.bounded) return modelsCongruent(x, y);
  const zero = new Array<number>(x.emb).fill(0);
  let f: number;
  if (x.dim > 0) f = (modelMoment(y, zero) / modelMoment(x, zero)) ** (1 / x.dim);
  else {
    const size = (m: RegionModel): number => {
      const c = modelCentroid(m).centroid;
      return vecDist(modelFarthest(m, c), c);
    };
    const [r, s] = [size(x), size(y)];
    if (r === 0 || s === 0) return r === s;
    f = s / r;
  }
  const scale = zero.map((_, i) => zero.map((_u, j) => (i === j ? f : 0)));
  return modelsCongruent(affineImage(x, scale, zero), y);
}
