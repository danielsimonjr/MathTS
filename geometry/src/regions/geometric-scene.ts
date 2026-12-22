/**
 * Numeric 2-D Euclidean geometric scenes and automated geometric conjecture
 * discovery (`GeometricScene` and `FindGeometricConjectures`, Mathematica parity).
 *
 * `GeometricScene` constructs or numerically realizes a named 2-D configuration
 * of points satisfying geometric hypotheses (collinearity, midpoints, equal
 * distances, parallelism, perpendicularity, circle membership, concyclicity).
 * `FindGeometricConjectures` inspects a scene's realized coordinates to
 * discover non-trivial Euclidean invariants within tolerance.
 *
 * @packageDocumentation
 */

import { createSeededRng } from '@danielsimonjr/mathts-core';

/** A geometric constraint/hypothesis on named 2-D points in a {@link GeometricSceneObject}. */
export type GeometricHypothesis =
  | { type: 'collinear'; points: readonly [string, string, string] }
  | { type: 'midpoint'; point: string; segment: readonly [string, string] }
  | {
      type: 'perpendicular';
      lines: readonly [readonly [string, string], readonly [string, string]];
    }
  | { type: 'parallel'; lines: readonly [readonly [string, string], readonly [string, string]] }
  | { type: 'distance'; points: readonly [string, string]; value: number }
  | {
      type: 'equalDistance';
      segments: readonly [readonly [string, string], readonly [string, string]];
    }
  | { type: 'onCircle'; point: string; center: string; radius: number }
  | { type: 'concyclic'; points: readonly [string, string, string, string] };

/** Options accepted by {@link GeometricScene}. */
export interface GeometricSceneOptions {
  /** Deterministic seed used when realizing symbolic point names (default `1655`). */
  seed?: number | string;
  /** Maximum optimization iterations when solving constraints (default `800`). */
  maxIterations?: number;
}

/** Realized 2-D geometric scene returned by {@link GeometricScene}. */
export interface GeometricSceneObject {
  /** Kind tag `'GeometricScene'`. */
  readonly kind: 'GeometricScene';
  /** Map of named points to realized 2-D coordinates `[x, y]`. */
  readonly points: Readonly<Record<string, readonly [number, number]>>;
  /** Declared hypotheses of this scene. */
  readonly hypotheses: readonly GeometricHypothesis[];
  /** Root-mean-square residual across all declared hypotheses. */
  readonly residual: number;
  /** Returns `true` when all hypotheses hold within `tol` (default `1e-7`). */
  isValid(tol?: number): boolean;
}

/** A discovered geometric conjecture returned by {@link FindGeometricConjectures}. */
export interface GeometricConjecture {
  /** Relation kind. */
  readonly type:
    'Collinear' | 'Midpoint' | 'EqualDistance' | 'Parallel' | 'Perpendicular' | 'Concyclic';
  /** Point labels involved in the conjecture. */
  readonly points: readonly string[];
  /** Numeric residual verifying the relation (`<= tol`). */
  readonly residual: number;
}

/** Result returned by {@link FindGeometricConjectures}. */
export interface GeometricConjecturesResult {
  /** Source geometric scene. */
  readonly scene: GeometricSceneObject;
  /** Discovered geometric conjectures sorted deterministically. */
  readonly conclusions: readonly GeometricConjecture[];
}

/** Options accepted by {@link FindGeometricConjectures}. */
export interface FindGeometricConjecturesOptions {
  /** Numeric verification tolerance (default `1e-8`). */
  tol?: number;
}

function getPt(coords: Record<string, [number, number]>, name: string): [number, number] {
  const p = coords[name];
  if (!p) throw new RangeError(`GeometricScene: unknown point "${name}"`);
  return p;
}

/** Evaluates all scalar residual terms for one hypothesis. */
function hypothesisResiduals(
  h: GeometricHypothesis,
  coords: Record<string, [number, number]>
): number[] {
  switch (h.type) {
    case 'collinear': {
      const a = getPt(coords, h.points[0]);
      const b = getPt(coords, h.points[1]);
      const c = getPt(coords, h.points[2]);
      return [(b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
    }
    case 'midpoint': {
      const m = getPt(coords, h.point);
      const a = getPt(coords, h.segment[0]);
      const b = getPt(coords, h.segment[1]);
      return [m[0] - 0.5 * (a[0] + b[0]), m[1] - 0.5 * (a[1] + b[1])];
    }
    case 'perpendicular': {
      const a = getPt(coords, h.lines[0][0]);
      const b = getPt(coords, h.lines[0][1]);
      const c = getPt(coords, h.lines[1][0]);
      const d = getPt(coords, h.lines[1][1]);
      return [(b[0] - a[0]) * (d[0] - c[0]) + (b[1] - a[1]) * (d[1] - c[1])];
    }
    case 'parallel': {
      const a = getPt(coords, h.lines[0][0]);
      const b = getPt(coords, h.lines[0][1]);
      const c = getPt(coords, h.lines[1][0]);
      const d = getPt(coords, h.lines[1][1]);
      return [(b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0])];
    }
    case 'distance': {
      const a = getPt(coords, h.points[0]);
      const b = getPt(coords, h.points[1]);
      return [Math.hypot(b[0] - a[0], b[1] - a[1]) - h.value];
    }
    case 'equalDistance': {
      const a = getPt(coords, h.segments[0][0]);
      const b = getPt(coords, h.segments[0][1]);
      const c = getPt(coords, h.segments[1][0]);
      const d = getPt(coords, h.segments[1][1]);
      return [Math.hypot(b[0] - a[0], b[1] - a[1]) - Math.hypot(d[0] - c[0], d[1] - c[1])];
    }
    case 'onCircle': {
      const p = getPt(coords, h.point);
      const c = getPt(coords, h.center);
      return [Math.hypot(p[0] - c[0], p[1] - c[1]) - h.radius];
    }
    case 'concyclic': {
      const a = getPt(coords, h.points[0]);
      const b = getPt(coords, h.points[1]);
      const c = getPt(coords, h.points[2]);
      const d = getPt(coords, h.points[3]);
      // 4-point in-circle determinant = 0 iff concyclic or collinear.
      const ax = a[0] - d[0];
      const ay = a[1] - d[1];
      const bx = b[0] - d[0];
      const by = b[1] - d[1];
      const cx = c[0] - d[0];
      const cy = c[1] - d[1];
      const al = ax * ax + ay * ay;
      const bl = bx * bx + by * by;
      const cl = cx * cx + cy * cy;
      const det = ax * (by * cl - bl * cy) - ay * (bx * cl - bl * cx) + al * (bx * cy - by * cx);
      return [det];
    }
  }
}

function totalLoss(
  hypotheses: readonly GeometricHypothesis[],
  coords: Record<string, [number, number]>
): { sumSq: number; count: number } {
  let sumSq = 0;
  let count = 0;
  for (const h of hypotheses) {
    const rs = hypothesisResiduals(h, coords);
    for (const r of rs) {
      sumSq += r * r;
      count += 1;
    }
  }
  return { sumSq, count };
}

/**
 * Constructs a 2-D Euclidean geometric scene (Mathematica `GeometricScene` parity).
 *
 * Accepts either explicit realized point coordinates `Record<string, [number, number]>`
 * or a list of symbolic point names `string[]` whose coordinates are solved
 * numerically to satisfy `hypotheses` via deterministic seeded gradient descent
 * with adaptive backtracking line search.
 *
 * @param pointsSpec - Explicit point coordinate map or array of symbolic point names.
 * @param hypotheses - Optional array of geometric constraints.
 * @param options - Optional `{ seed, maxIterations }`.
 */
export function GeometricScene(
  pointsSpec: Readonly<Record<string, readonly number[]>> | readonly string[],
  hypotheses: readonly GeometricHypothesis[] = [],
  options: GeometricSceneOptions = {}
): GeometricSceneObject {
  const coords: Record<string, [number, number]> = {};
  let solveUnknowns = false;

  if (Array.isArray(pointsSpec)) {
    if (pointsSpec.length === 0 || !pointsSpec.every((s) => typeof s === 'string')) {
      throw new TypeError('GeometricScene: point name array must be non-empty strings');
    }
    solveUnknowns = hypotheses.length > 0;
    const rng = createSeededRng(options.seed ?? 1655);
    for (const name of pointsSpec) {
      coords[name] = [rng.next() * 4 - 2, rng.next() * 4 - 2];
    }
  } else if (typeof pointsSpec === 'object' && pointsSpec !== null) {
    const entries = Object.entries(pointsSpec);
    if (entries.length === 0) {
      throw new TypeError('GeometricScene: points map must be non-empty');
    }
    for (const [name, p] of entries) {
      if (
        !Array.isArray(p) ||
        p.length !== 2 ||
        typeof p[0] !== 'number' ||
        typeof p[1] !== 'number' ||
        !Number.isFinite(p[0]) ||
        !Number.isFinite(p[1])
      ) {
        throw new RangeError(`GeometricScene: point "${name}" must be a finite 2-D [x, y] pair`);
      }
      coords[name] = [p[0], p[1]];
    }
  } else {
    throw new TypeError(
      'GeometricScene: pointsSpec must be a coordinate map or array of point names'
    );
  }

  // Validate hypothesis point references up front.
  for (const h of hypotheses) hypothesisResiduals(h, coords);

  // Numerically realize symbolic point configurations via finite-difference gradient descent.
  if (solveUnknowns) {
    const names = Object.keys(coords);
    const maxIter = options.maxIterations ?? 800;
    const hStep = 1e-6;
    let curLoss = totalLoss(hypotheses, coords).sumSq;
    let stepSize = 0.25;

    for (let iter = 0; iter < maxIter && curLoss > 1e-22; iter++) {
      const grad: Record<string, [number, number]> = {};
      let gNormSq = 0;
      for (const name of names) {
        const pt = coords[name]!;
        const x0 = pt[0];
        const y0 = pt[1];
        pt[0] = x0 + hStep;
        const lxp = totalLoss(hypotheses, coords).sumSq;
        pt[0] = x0 - hStep;
        const lxm = totalLoss(hypotheses, coords).sumSq;
        pt[0] = x0;

        pt[1] = y0 + hStep;
        const lyp = totalLoss(hypotheses, coords).sumSq;
        pt[1] = y0 - hStep;
        const lym = totalLoss(hypotheses, coords).sumSq;
        pt[1] = y0;

        const gx = (lxp - lxm) / (2 * hStep);
        const gy = (lyp - lym) / (2 * hStep);
        grad[name] = [gx, gy];
        gNormSq += gx * gx + gy * gy;
      }
      if (!(gNormSq > 1e-30)) break;
      const invNorm = 1 / Math.sqrt(gNormSq);

      // Backtracking Armijo line search.
      let accepted = false;
      const saved: Record<string, [number, number]> = {};
      for (const name of names) saved[name] = [coords[name]![0], coords[name]![1]];
      for (let ls = 0; ls < 25; ls++) {
        const alpha = stepSize * Math.pow(0.5, ls);
        for (const name of names) {
          coords[name]![0] = saved[name]![0] - alpha * grad[name]![0] * invNorm;
          coords[name]![1] = saved[name]![1] - alpha * grad[name]![1] * invNorm;
        }
        const trialLoss = totalLoss(hypotheses, coords).sumSq;
        if (trialLoss < curLoss) {
          curLoss = trialLoss;
          stepSize = Math.min(1.0, alpha * 1.4);
          accepted = true;
          break;
        }
      }
      if (!accepted) {
        for (const name of names) {
          coords[name]![0] = saved[name]![0];
          coords[name]![1] = saved[name]![1];
        }
        stepSize *= 0.25;
        if (stepSize < 1e-12) break;
      }
    }
  }

  const finalLoss = totalLoss(hypotheses, coords);
  const residual = finalLoss.count > 0 ? Math.sqrt(finalLoss.sumSq / finalLoss.count) : 0;

  const frozenPoints: Record<string, readonly [number, number]> = {};
  for (const [k, v] of Object.entries(coords)) {
    frozenPoints[k] = [v[0], v[1]];
  }

  return {
    kind: 'GeometricScene',
    points: frozenPoints,
    hypotheses: hypotheses.slice(),
    residual,
    isValid(tol = 1e-7): boolean {
      return residual <= tol;
    },
  };
}

/**
 * Discovers numeric geometric conjectures satisfied by a realized
 * {@link GeometricSceneObject} (Mathematica `FindGeometricConjectures` parity).
 *
 * Tests collinearity, midpoints, equal segment lengths, parallel/perpendicular
 * segments, and concyclic quadruples within tolerance `tol` (default `1e-8`).
 *
 * @param scene - Realized {@link GeometricSceneObject}.
 * @param options - Optional `{ tol }`.
 */
export function FindGeometricConjectures(
  scene: GeometricSceneObject,
  options: FindGeometricConjecturesOptions = {}
): GeometricConjecturesResult {
  if (
    typeof scene !== 'object' ||
    scene === null ||
    scene.kind !== 'GeometricScene' ||
    typeof scene.points !== 'object'
  ) {
    throw new TypeError('FindGeometricConjectures: expected a GeometricSceneObject');
  }
  const tol = options.tol ?? 1e-8;
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
    throw new RangeError('FindGeometricConjectures: tol must be finite and non-negative');
  }

  const names = Object.keys(scene.points).sort();
  const n = names.length;
  const pts = names.map((k) => scene.points[k]!);
  const conclusions: GeometricConjecture[] = [];

  // 1. Collinear triples and midpoints.
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        const a = pts[i]!;
        const b = pts[j]!;
        const c = pts[k]!;
        const scale = Math.max(
          1,
          Math.hypot(b[0] - a[0], b[1] - a[1]),
          Math.hypot(c[0] - a[0], c[1] - a[1])
        );
        const area2 = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
        const res = area2 / (scale * scale);
        if (res <= tol) {
          conclusions.push({
            type: 'Collinear',
            points: [names[i]!, names[j]!, names[k]!],
            residual: res,
          });
        }
        // Check if any of the 3 is the midpoint of the other two.
        const midChecks: [number, number, number][] = [
          [i, j, k],
          [j, i, k],
          [k, i, j],
        ];
        for (const [mIdx, p1Idx, p2Idx] of midChecks) {
          const m = pts[mIdx]!;
          const p1 = pts[p1Idx]!;
          const p2 = pts[p2Idx]!;
          const md = Math.hypot(m[0] - 0.5 * (p1[0] + p2[0]), m[1] - 0.5 * (p1[1] + p2[1]));
          if (md <= tol) {
            conclusions.push({
              type: 'Midpoint',
              points: [names[mIdx]!, names[p1Idx]!, names[p2Idx]!],
              residual: md,
            });
          }
        }
      }
    }
  }

  // 2. Pairwise segment relations: EqualDistance, Parallel, Perpendicular.
  interface SegInfo {
    i: number;
    j: number;
    dx: number;
    dy: number;
    len: number;
  }
  const segs: SegInfo[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const dx = pts[j]![0] - pts[i]![0];
      const dy = pts[j]![1] - pts[i]![1];
      const len = Math.hypot(dx, dy);
      if (len > tol) segs.push({ i, j, dx, dy, len });
    }
  }

  for (let a = 0; a < segs.length; a++) {
    const s1 = segs[a]!;
    for (let b = a + 1; b < segs.length; b++) {
      const s2 = segs[b]!;
      const lenDiff = Math.abs(s1.len - s2.len) / Math.max(1, s1.len, s2.len);
      if (lenDiff <= tol) {
        conclusions.push({
          type: 'EqualDistance',
          points: [names[s1.i]!, names[s1.j]!, names[s2.i]!, names[s2.j]!],
          residual: lenDiff,
        });
      }
      const dotNorm = Math.abs(s1.dx * s2.dx + s1.dy * s2.dy) / (s1.len * s2.len);
      if (dotNorm <= tol) {
        conclusions.push({
          type: 'Perpendicular',
          points: [names[s1.i]!, names[s1.j]!, names[s2.i]!, names[s2.j]!],
          residual: dotNorm,
        });
      }
      // Parallel only when segments don't share endpoints (otherwise just collinear).
      if (s1.i !== s2.i && s1.i !== s2.j && s1.j !== s2.i && s1.j !== s2.j) {
        const crossNorm = Math.abs(s1.dx * s2.dy - s1.dy * s2.dx) / (s1.len * s2.len);
        if (crossNorm <= tol) {
          conclusions.push({
            type: 'Parallel',
            points: [names[s1.i]!, names[s1.j]!, names[s2.i]!, names[s2.j]!],
            residual: crossNorm,
          });
        }
      }
    }
  }

  // 3. Concyclic quadruples (non-collinear 4-tuples lying on a common circle).
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      for (let k = j + 1; k < n; k++) {
        const a = pts[i]!;
        const b = pts[j]!;
        const c = pts[k]!;
        const d2 = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
        if (Math.abs(d2) <= 1e-10) continue; // collinear triple -> no unique circle
        const a2 = a[0] * a[0] + a[1] * a[1];
        const b2 = b[0] * b[0] + b[1] * b[1];
        const c2 = c[0] * c[0] + c[1] * c[1];
        const ux = (a2 * (b[1] - c[1]) + b2 * (c[1] - a[1]) + c2 * (a[1] - b[1])) / d2;
        const uy = (a2 * (c[0] - b[0]) + b2 * (a[0] - c[0]) + c2 * (b[0] - a[0])) / d2;
        const r = Math.hypot(a[0] - ux, a[1] - uy);
        for (let l = k + 1; l < n; l++) {
          const p = pts[l]!;
          const err = Math.abs(Math.hypot(p[0] - ux, p[1] - uy) - r) / Math.max(1, r);
          if (err <= tol) {
            conclusions.push({
              type: 'Concyclic',
              points: [names[i]!, names[j]!, names[k]!, names[l]!],
              residual: err,
            });
          }
        }
      }
    }
  }

  return { scene, conclusions };
}
