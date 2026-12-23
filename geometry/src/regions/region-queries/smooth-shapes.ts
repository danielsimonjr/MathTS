/**
 * Closed-form nearest-point, farthest-point and chart data for the curved region
 * kinds: balls, spheres, annuli, disk segments, cylinders, cones, ellipsoids, tori,
 * shells and tubes.
 *
 * @packageDocumentation
 */

import { cross3, vecDist, vecDot, vecNorm } from '../region-types.js';
import {
  nearestOnSegment,
  symmetricEigenpairs,
  vecAxpy,
  vecSub,
  vecUnit,
} from './cell-numerics.js';
import { planeFrame } from './convex-cells.js';

const TAU = 2 * Math.PI;

/** Parametrized patch: `map` sends the box `domain` to the patch and `density` is its measure weight. */
export interface RegionChart {
  /** Parameter box. */
  domain: [number, number][];
  /** Parametrization. */
  map: (u: readonly number[]) => number[];
  /** Measure density (Jacobian factor). */
  density: (u: readonly number[]) => number;
  /** Fraction of a full turn that each parameter sweeps (0 for a straight direction). */
  turns?: number[];
}

/** Geometry of a curved region that the queries need. */
export interface SmoothShape {
  /** Nearest point of the region. */
  nearest: (p: readonly number[]) => number[];
  /** Nearest point of the topological boundary (full-dimensional regions). */
  boundaryNearest?: (p: readonly number[]) => number[];
  /** Farthest point of the region. */
  farthest?: (p: readonly number[]) => number[];
  /** Point that maximizes `dir . x`. */
  support?: (dir: readonly number[]) => number[];
  /** Charts that tile the region. */
  charts: RegionChart[];
  /** Charts that tile the topological boundary. */
  boundaryCharts: RegionChart[];
  /** Principal curvatures and outward normal at a boundary (or surface/curve) point. */
  curvatures?: (p: readonly number[]) => number[];
}

/** Any unit vector in `R^d` (first axis). */
function axis0(d: number): number[] {
  return Array.from({ length: d }, (_, i) => (i === 0 ? 1 : 0));
}

function dirFrom(c: readonly number[], p: readonly number[]): number[] {
  return vecUnit(vecSub(p, c)) ?? axis0(c.length);
}

/** Charts of a sphere of radius `r` in 2-D or 3-D. */
function sphereCharts(c: readonly number[], r: number): RegionChart[] {
  if (c.length === 2) {
    return [
      {
        domain: [[0, TAU]],
        map: ([t]) => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)],
        density: () => r,
        turns: [1],
      },
    ];
  }
  if (c.length !== 3) return [];
  return [
    {
      domain: [
        [0, Math.PI],
        [0, TAU],
      ],
      map: ([a, t]) => [
        c[0] + r * Math.sin(a) * Math.cos(t),
        c[1] + r * Math.sin(a) * Math.sin(t),
        c[2] + r * Math.cos(a),
      ],
      density: ([a]) => r * r * Math.sin(a),
      turns: [0.5, 1],
    },
  ];
}

/** Charts of the shell `r1 <= |x - c| <= r2` in 2-D or 3-D. */
function shellCharts(c: readonly number[], r1: number, r2: number): RegionChart[] {
  return sphereCharts(c, 1).map((s) => ({
    domain: [[r1, r2], ...s.domain],
    map: ([r, ...a]) => vecAxpy(c, r, vecSub(s.map(a), c)),
    density: ([r, ...a]) => r ** (c.length - 1) * s.density(a),
  }));
}

/** Closed ball in `R^d`. */
export function ballShape(c: readonly number[], r: number): SmoothShape {
  return {
    nearest: (p) => (vecDist(p, c) <= r ? p.slice() : vecAxpy(c, r, dirFrom(c, p))),
    boundaryNearest: (p) => vecAxpy(c, r, dirFrom(c, p)),
    farthest: (p) => vecAxpy(c, -r, dirFrom(c, p)),
    support: (d) => vecAxpy(c, r, vecUnit(d) ?? axis0(c.length)),
    charts: shellCharts(c, 0, r),
    boundaryCharts: sphereCharts(c, r),
    curvatures: () => new Array<number>(c.length - 1).fill(1 / r),
  };
}

/** Sphere (or circle) of radius `r` in `R^d`. */
export function sphereShape(c: readonly number[], r: number): SmoothShape {
  const b = ballShape(c, r);
  return {
    ...b,
    nearest: b.boundaryNearest ?? b.nearest,
    charts: b.boundaryCharts,
    boundaryCharts: [],
  };
}

/** Shell `r1 <= |x - c| <= r2` in `R^d`. */
export function shellShape(c: readonly number[], r1: number, r2: number): SmoothShape {
  return {
    nearest: (p) => {
      const d = vecDist(p, c);
      return d >= r1 && d <= r2 ? p.slice() : vecAxpy(c, d < r1 ? r1 : r2, dirFrom(c, p));
    },
    boundaryNearest: (p) => {
      const d = vecDist(p, c);
      return vecAxpy(c, r1 > 0 && d < (r1 + r2) / 2 ? r1 : r2, dirFrom(c, p));
    },
    farthest: (p) => vecAxpy(c, -r2, dirFrom(c, p)),
    support: (d) => vecAxpy(c, r2, vecUnit(d) ?? axis0(c.length)),
    charts: shellCharts(c, r1, r2),
    boundaryCharts: [...sphereCharts(c, r2), ...(r1 > 0 ? sphereCharts(c, r1) : [])],
    curvatures: (p) => {
      const d = vecDist(p, c);
      const k = Math.abs(d - r2) <= Math.abs(d - r1) ? 1 / r2 : -1 / r1;
      return new Array<number>(c.length - 1).fill(k);
    },
  };
}

function bestOf(
  p: readonly number[],
  cands: readonly (readonly number[])[],
  sign: 1 | -1
): number[] {
  let best = cands[0];
  for (const q of cands) if (sign * (vecDist(p, q) - vecDist(p, best)) < 0) best = q;
  return best.slice();
}

/** Whether the angle `t` lies in `[a0, a1]` modulo a full turn. */
function inArc(t: number, a0: number, a1: number): boolean {
  let d = (t - a0) % TAU;
  if (d < 0) d += TAU;
  return d <= a1 - a0 + 1e-15 || d >= TAU - 1e-15;
}

/** Annulus sector in the plane. */
export function annulusShape(
  c: readonly number[],
  r1: number,
  r2: number,
  a0: number,
  a1: number
): SmoothShape {
  const full = a1 - a0 >= TAU - 1e-12;
  if (full) return shellShape(c, r1, r2);
  const at = (r: number, t: number): number[] => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)];
  const corners = [at(r1, a0), at(r2, a0), at(r1, a1), at(r2, a1)];
  const arcPoint = (p: readonly number[], r: number): number[][] => {
    const t = Math.atan2(p[1] - c[1], p[0] - c[0]);
    return inArc(t, a0, a1) ? [at(r, t)] : [];
  };
  const edges = (p: readonly number[]): number[][] => [
    nearestOnSegment(p, corners[0], corners[1]),
    nearestOnSegment(p, corners[2], corners[3]),
  ];
  const boundaryNearest = (p: readonly number[]): number[] =>
    bestOf(p, [...edges(p), ...arcPoint(p, r1), ...arcPoint(p, r2)], 1);
  const segment = (t: number): RegionChart => ({
    domain: [[r1, r2]],
    map: ([r]) => at(r, t),
    density: () => 1,
    turns: [0],
  });
  const arc = (r: number): RegionChart => ({
    domain: [[a0, a1]],
    map: ([t]) => at(r, t),
    density: () => r,
    turns: [(a1 - a0) / TAU],
  });
  return {
    nearest: (p) => {
      const d = vecDist(p, c);
      const inside = d >= r1 && d <= r2 && inArc(Math.atan2(p[1] - c[1], p[0] - c[0]), a0, a1);
      return inside ? p.slice() : boundaryNearest(p);
    },
    boundaryNearest,
    farthest: (p) => {
      const t = Math.atan2(c[1] - p[1], c[0] - p[0]);
      return bestOf(p, [...corners, ...(inArc(t, a0, a1) ? [at(r2, t)] : [])], -1);
    },
    support: (d) => {
      const t = Math.atan2(d[1], d[0]);
      const cands = [...corners, ...(inArc(t, a0, a1) ? [at(r2, t)] : [])];
      return cands.reduce((b, q) => (vecDot(q, d) > vecDot(b, d) ? q : b)).slice();
    },
    charts: [
      {
        domain: [
          [r1, r2],
          [a0, a1],
        ],
        map: ([r, t]) => at(r, t),
        density: ([r]) => r,
      },
    ],
    boundaryCharts: [arc(r2), ...(r1 > 0 ? [arc(r1)] : []), segment(a0), segment(a1)],
    curvatures: (p) => {
      const d = vecDist(p, c);
      const t = Math.atan2(p[1] - c[1], p[0] - c[0]);
      const tol = 1e-9 * r2;
      if (inArc(t, a0 + 1e-12, a1 - 1e-12)) {
        if (Math.abs(d - r2) <= tol) return [1 / r2];
        if (Math.abs(d - r1) <= tol) return [-1 / r1];
      }
      return [0];
    },
  };
}

/** Nearest (`sign = 1`) or farthest (`sign = -1`) point of an axis-aligned ellipsoid surface at the origin. */
export function ellipsoidExtremePoint(
  y: readonly number[],
  axes: readonly number[],
  sign: 1 | -1
): number[] {
  const n = axes.length;
  const amin = Math.min(...axes);
  const amax = Math.max(...axes);
  // Stationary points are x_i = a_i^2 y_i / (a_i^2 + t); the nearest point has
  // t > -amin^2 and the farthest one t < -amax^2.
  const g = (t: number): number =>
    axes.reduce((s, a, i) => {
      const q = (a * y[i]) / (a * a + t);
      return s + q * q;
    }, -1);
  const special = sign === 1 ? amin : amax;
  const idx = axes.map((a, i) => (a === special ? i : -1)).filter((i) => i >= 0);
  const pole = -special * special;
  if (idx.every((i) => Math.abs(y[i]) <= 1e-300)) {
    // Degenerate branch: the multiplier sits at the pole and the special axis is free.
    let rest = 1;
    const x = axes.map((a, i) => {
      if (idx.includes(i)) return 0;
      const v = (a * a * y[i]) / (a * a + pole);
      rest -= (v / a) ** 2;
      return v;
    });
    if (rest >= 0) {
      x[idx[0]] = special * Math.sqrt(rest);
      return x;
    }
  }
  let lo: number;
  let hi: number;
  const yn = vecNorm(y);
  if (sign === 1) {
    lo = pole + special * Math.hypot(...idx.map((i) => y[i])) * 0.999999;
    hi = pole + amax * yn + amax * amax;
    while (g(hi) > 0) hi = pole + 2 * (hi - pole);
  } else {
    hi = pole - special * Math.hypot(...idx.map((i) => y[i])) * 0.999999;
    lo = pole - amax * yn - amax * amax;
    while (g(lo) > 0) lo = pole + 2 * (lo - pole);
  }
  for (let it = 0; it < 200; it++) {
    const mid = 0.5 * (lo + hi);
    if (mid === lo || mid === hi) break;
    const inner = g(mid) > 0;
    if (inner === (sign === 1)) lo = mid;
    else hi = mid;
  }
  const t = 0.5 * (lo + hi);
  const x = axes.map((a, i) => (a * a * y[i]) / (a * a + t));
  const s = Math.sqrt(axes.reduce((q, a, i) => q + (x[i] / a) ** 2, 0));
  return n > 0 && s > 0 ? x.map((v) => v / s) : x;
}

/** Ellipsoid `{ c + x : x^T S^-1 x <= 1 }` from its shape matrix. */
export function ellipsoidShape(
  c: readonly number[],
  shape: readonly (readonly number[])[]
): SmoothShape & { axes: number[]; frame: number[][] } {
  const { values, vectors } = symmetricEigenpairs(shape);
  const axes = values.map((v) => Math.sqrt(v));
  const d = c.length;
  const toLocal = (p: readonly number[]): number[] => vectors.map((v) => vecDot(v, vecSub(p, c)));
  const toWorld = (y: readonly number[]): number[] =>
    y.reduce((q, t, i) => vecAxpy(q, t, vectors[i]), c.slice());
  const level = (y: readonly number[]): number => y.reduce((s, v, i) => s + (v / axes[i]) ** 2, 0);
  const boundaryNearest = (p: readonly number[]): number[] =>
    toWorld(ellipsoidExtremePoint(toLocal(p), axes, 1));
  const det = axes.reduce((s, a) => s * a, 1);
  const unit = d === 2 || d === 3 ? sphereCharts(new Array<number>(d).fill(0), 1) : [];
  const squash = (y: readonly number[]): number[] => toWorld(y.map((v, i) => v * axes[i]));
  return {
    axes,
    frame: vectors,
    nearest: (p) => (level(toLocal(p)) <= 1 ? p.slice() : boundaryNearest(p)),
    boundaryNearest,
    farthest: (p) => toWorld(ellipsoidExtremePoint(toLocal(p), axes, -1)),
    support: (dir) => {
      const l = vectors.map((v, i) => vecDot(v, dir) * axes[i]);
      const n = vecNorm(l);
      return n === 0 ? squash(axis0(d)) : squash(l.map((v) => v / n));
    },
    charts: unit.map((s) => ({
      domain: [[0, 1], ...s.domain],
      map: ([r, ...a]) => squash(s.map(a).map((v) => v * r)),
      density: ([r, ...a]) => det * r ** (d - 1) * s.density(a),
    })),
    boundaryCharts: unit.map((s) => ({
      domain: s.domain,
      map: (a) => squash(s.map(a)),
      // Area of a linear image of the unit sphere: det * |L^-T n|.
      density: (a) => det * s.density(a) * vecNorm(s.map(a).map((v, i) => v / axes[i])),
      turns: s.turns,
    })),
    curvatures: (p) => {
      const y = toLocal(p);
      const grad = y.map((v, i) => v / (axes[i] * axes[i]));
      return levelSetCurvatures(
        grad,
        axes.map((a, i) => axes.map((_, j) => (i === j ? 1 / (a * a) : 0)))
      );
    },
  };
}

/**
 * Principal curvatures of the level set of `f` from its gradient and Hessian, positive
 * where the set `f <= const` is locally convex.
 */
export function levelSetCurvatures(
  grad: readonly number[],
  hess: readonly (readonly number[])[]
): number[] {
  const g = vecNorm(grad);
  const d = grad.length;
  if (!(g > 0)) return new Array<number>(d - 1).fill(NaN);
  const n = grad.map((x) => x / g);
  const frame = d === 2 ? [[-n[1], n[0]]] : planeFrame(n);
  const mat = frame.map((u) => {
    const hu = hess.map((r) => vecDot(r, u));
    return frame.map((v) => vecDot(hu, v) / g);
  });
  return symmetricEigenpairs(mat).values;
}

/** Elliptical disk segment cut off by the chord between two parameter angles. */
export function diskSegmentShape(
  c: readonly number[],
  axes: readonly number[],
  a0: number,
  a1: number
): SmoothShape {
  const [rx, ry] = axes;
  const at = (t: number): number[] => [c[0] + rx * Math.cos(t), c[1] + ry * Math.sin(t)];
  const span = a1 - a0;
  if (span >= TAU - 1e-12) {
    return ellipsoidShape(c, [
      [rx * rx, 0],
      [0, ry * ry],
    ]);
  }
  const p0 = at(a0);
  const p1 = at(a1);
  const mid = a0 + span / 2;
  const half = Math.cos(span / 2);
  const inside = (p: readonly number[]): boolean => {
    const u = (p[0] - c[0]) / rx;
    const v = (p[1] - c[1]) / ry;
    return u * u + v * v <= 1 && Math.cos(mid) * u + Math.sin(mid) * v >= half;
  };
  // Stationary angles of |p - at(t)|^2 inside the arc, by bracketing on a fixed grid.
  const stationary = (p: readonly number[]): number[] => {
    const f = (t: number): number => {
      const q = at(t);
      return (q[0] - p[0]) * -rx * Math.sin(t) + (q[1] - p[1]) * ry * Math.cos(t);
    };
    const n = 256;
    const out: number[] = [];
    let ta = a0;
    let fa = f(ta);
    for (let i = 1; i <= n; i++) {
      const tb = a0 + (span * i) / n;
      const fb = f(tb);
      if (fa === 0) out.push(ta);
      if (fa * fb < 0) {
        let lo = ta;
        let hi = tb;
        for (let k = 0; k < 80; k++) {
          const m = 0.5 * (lo + hi);
          if (f(m) * fa > 0) lo = m;
          else hi = m;
        }
        out.push(0.5 * (lo + hi));
      }
      ta = tb;
      fa = fb;
    }
    return out;
  };
  const boundaryNearest = (p: readonly number[]): number[] =>
    bestOf(p, [p0, p1, nearestOnSegment(p, p0, p1), ...stationary(p).map(at)], 1);
  return {
    nearest: (p) => (inside(p) ? p.slice() : boundaryNearest(p)),
    boundaryNearest,
    farthest: (p) => bestOf(p, [p0, p1, ...stationary(p).map(at)], -1),
    support: (dir) => {
      const t = Math.atan2(ry * dir[1], rx * dir[0]);
      const cands = [p0, p1, ...(inArc(t, a0, a1) ? [at(t)] : [])];
      return cands.reduce((b, q) => (vecDot(q, dir) > vecDot(b, dir) ? q : b)).slice();
    },
    charts: [
      {
        // Chord point to arc point: x = (1 - s) chord(t) + s arc(t).
        domain: [
          [0, 1],
          [a0, a1],
        ],
        map: ([s, t]) => {
          const q = at(t);
          const w = (t - a0) / span;
          return [0, 1].map((k) => (1 - s) * (p0[k] + w * (p1[k] - p0[k])) + s * q[k]);
        },
        density: ([s, t]) => {
          const q = at(t);
          const w = (t - a0) / span;
          const ch = [0, 1].map((k) => p0[k] + w * (p1[k] - p0[k]));
          const ds = [q[0] - ch[0], q[1] - ch[1]];
          const dq = [-rx * Math.sin(t), ry * Math.cos(t)];
          const dt = [0, 1].map((k) => ((1 - s) * (p1[k] - p0[k])) / span + s * dq[k]);
          return Math.abs(ds[0] * dt[1] - ds[1] * dt[0]);
        },
      },
    ],
    boundaryCharts: [
      {
        domain: [[a0, a1]],
        map: ([t]) => at(t),
        density: ([t]) => Math.hypot(rx * Math.sin(t), ry * Math.cos(t)),
        turns: [span / TAU],
      },
      {
        domain: [[0, 1]],
        map: ([s]) => vecAxpy(p0, s, vecSub(p1, p0)),
        density: () => vecDist(p0, p1),
        turns: [0],
      },
    ],
    curvatures: (p) => {
      const u = (p[0] - c[0]) / rx;
      const v = (p[1] - c[1]) / ry;
      if (Math.cos(mid) * u + Math.sin(mid) * v <= half + 1e-9) return [0];
      return [(rx * ry) / Math.hypot(rx * v, ry * u) ** 3];
    },
  };
}

/** Solid of revolution of `rho <= R(t)` with linear `R` on `0 <= t <= h` (cylinder or cone). */
export function revolutionShape(
  base: readonly number[],
  tip: readonly number[],
  r0: number,
  r1: number
): SmoothShape {
  const h = vecDist(base, tip);
  const w = vecSub(tip, base).map((x) => x / h);
  const [eu, ev] = planeFrame(w);
  const slope = (r1 - r0) / h;
  const radius = (t: number): number => r0 + slope * t;
  const split = (p: readonly number[]): { t: number; rho: number; e: number[] } => {
    const q = vecSub(p, base);
    const t = vecDot(q, w);
    const side = vecAxpy(q, -t, w);
    const rho = vecNorm(side);
    return { t, rho, e: rho > 1e-300 ? side.map((x) => x / rho) : eu };
  };
  const join = (t: number, rho: number, e: readonly number[]): number[] =>
    vecAxpy(vecAxpy(base, t, w), rho, e);
  const walls: [number[], number[]][] = [
    [
      [0, r0],
      [h, r1],
    ],
    [
      [0, 0],
      [0, r0],
    ],
  ];
  if (r1 > 0)
    walls.push([
      [h, 0],
      [h, r1],
    ]);
  const boundaryNearest = (p: readonly number[]): number[] => {
    const { t, rho, e } = split(p);
    const q = bestOf(
      [t, rho],
      walls.map(([a, b]) => nearestOnSegment([t, rho], a, b)),
      1
    );
    return join(q[0], q[1], e);
  };
  const ring = (t: number, a: number, rho: number): number[] =>
    join(
      t,
      rho,
      vecAxpy(
        eu.map((x) => x * Math.cos(a)),
        Math.sin(a),
        ev
      )
    );
  const cap = (t: number, r: number): RegionChart => ({
    domain: [
      [0, r],
      [0, TAU],
    ],
    map: ([rho, a]) => ring(t, a, rho),
    density: ([rho]) => rho,
    turns: [0, 1],
  });
  const slant = Math.hypot(1, slope);
  return {
    nearest: (p) => {
      const { t, rho } = split(p);
      return t >= 0 && t <= h && rho <= radius(t) ? p.slice() : boundaryNearest(p);
    },
    boundaryNearest,
    farthest: (p) => {
      const { e } = split(p);
      return bestOf(p, [join(0, -r0, e), join(h, -r1, e)], -1);
    },
    support: (d) => {
      const a = vecDot(d, w);
      const side = vecUnit(vecAxpy(d, -a, w)) ?? eu;
      const q0 = join(0, r0, side);
      const q1 = join(h, r1, side);
      return vecDot(q1, d) > vecDot(q0, d) ? q1 : q0;
    },
    charts: [
      {
        domain: [
          [0, h],
          [0, 1],
          [0, TAU],
        ],
        map: ([t, s, a]) => ring(t, a, s * radius(t)),
        density: ([t, s]) => s * radius(t) ** 2,
      },
    ],
    boundaryCharts: [
      {
        domain: [
          [0, h],
          [0, TAU],
        ],
        map: ([t, a]) => ring(t, a, radius(t)),
        density: ([t]) => radius(t) * slant,
        turns: [0, 1],
      },
      cap(0, r0),
      ...(r1 > 0 ? [cap(h, r1)] : []),
    ],
    curvatures: (p) => {
      const { t, rho } = split(p);
      const tol = 1e-9 * Math.max(h, r0);
      if (t <= tol || t >= h - tol) return [0, 0];
      return Math.abs(rho - radius(t)) <= tol * slant ? [0, 1 / (rho * slant)] : [NaN, NaN];
    },
  };
}

/** Flat disk of radius `r` around `c` with unit normal `n` in 3-D. */
export function flatDiskShape(c: readonly number[], n: readonly number[], r: number): SmoothShape {
  const [u, v] = planeFrame(n);
  const at = (rho: number, a: number): number[] =>
    vecAxpy(vecAxpy(c, rho * Math.cos(a), u), rho * Math.sin(a), v);
  const flat = (p: readonly number[]): number[] => vecAxpy(p, -vecDot(vecSub(p, c), n), n);
  return {
    nearest: (p) => {
      const q = flat(p);
      return vecDist(q, c) <= r ? q : vecAxpy(c, r, vecUnit(vecSub(q, c)) ?? u);
    },
    farthest: (p) => vecAxpy(c, -r, vecUnit(vecSub(flat(p), c)) ?? u),
    support: (d) => vecAxpy(c, r, vecUnit(vecAxpy(d, -vecDot(d, n), n)) ?? u),
    charts: [
      {
        domain: [
          [0, r],
          [0, TAU],
        ],
        map: ([rho, a]) => at(rho, a),
        density: ([rho]) => rho,
        turns: [0, 1],
      },
    ],
    boundaryCharts: [{ domain: [[0, TAU]], map: ([a]) => at(r, a), density: () => r, turns: [1] }],
    curvatures: () => [0, 0],
  };
}

/** Torus with axis `z`: the solid ring, or its surface when `surface` is true. */
export function torusShape(
  c: readonly number[],
  major: number,
  minor: number,
  surface: boolean
): SmoothShape {
  const spine = (p: readonly number[], s: 1 | -1): { q: number[]; e: number[] } => {
    const rho = Math.hypot(p[0] - c[0], p[1] - c[1]);
    const e = rho > 1e-300 ? [(p[0] - c[0]) / rho, (p[1] - c[1]) / rho, 0] : [1, 0, 0];
    return { q: vecAxpy(c, s * major, e), e };
  };
  const boundaryNearest = (p: readonly number[]): number[] => {
    const { q, e } = spine(p, 1);
    return vecAxpy(q, minor, vecUnit(vecSub(p, q)) ?? e);
  };
  const at = (rho: number, a: number, b: number): number[] => {
    const s = major + rho * Math.cos(b);
    return [c[0] + s * Math.cos(a), c[1] + s * Math.sin(a), c[2] + rho * Math.sin(b)];
  };
  const skin: RegionChart = {
    domain: [
      [0, TAU],
      [0, TAU],
    ],
    map: ([a, b]) => at(minor, a, b),
    density: ([, b]) => minor * Math.abs(major + minor * Math.cos(b)),
    turns: [1, 0.5],
  };
  const solidNearest = (p: readonly number[]): number[] =>
    vecDist(p, spine(p, 1).q) <= minor ? p.slice() : boundaryNearest(p);
  return {
    nearest: surface ? boundaryNearest : solidNearest,
    boundaryNearest,
    farthest: (p) => {
      const { q } = spine(p, -1);
      return vecAxpy(q, minor, vecUnit(vecSub(q, p)) ?? [0, 0, 1]);
    },
    support: (d) => {
      const e = vecUnit([d[0], d[1], 0]) ?? [1, 0, 0];
      return vecAxpy(vecAxpy(c, major, e), minor, vecUnit(d) ?? [0, 0, 1]);
    },
    charts: surface
      ? [skin]
      : [
          {
            domain: [
              [0, minor],
              [0, TAU],
              [0, TAU],
            ],
            map: ([rho, a, b]) => at(rho, a, b),
            density: ([rho, , b]) => rho * (major + rho * Math.cos(b)),
          },
        ],
    boundaryCharts: surface ? [] : [skin],
    curvatures: (p) => {
      const rho = Math.hypot(p[0] - c[0], p[1] - c[1]);
      const cosB = (rho - major) / minor;
      return [cosB / rho, 1 / minor].sort((x, y) => x - y);
    },
  };
}

/** Points within `r` of a polyline in 3-D (round caps and joints). */
export function tubeShape(pts: readonly (readonly number[])[], r: number): SmoothShape {
  const spineNearest = (p: readonly number[]): number[] =>
    bestOf(
      p,
      pts.slice(1).map((b, i) => nearestOnSegment(p, pts[i], b)),
      1
    );
  const charts: RegionChart[] = [];
  const boundaryCharts: RegionChart[] = [];
  if (pts.length === 2 && vecDist(pts[0], pts[1]) > 0) {
    const [a, b] = pts;
    const cyl = revolutionShape(a, b, r, r);
    const w = vecSub(b, a).map((x) => x / vecDist(a, b));
    const [u, v] = planeFrame(w);
    const half = (c: readonly number[], s: number): RegionChart => ({
      domain: [
        [0, Math.PI / 2],
        [0, TAU],
      ],
      map: ([t, f]) => {
        const e = vecAxpy(
          u.map((x) => x * Math.cos(f)),
          Math.sin(f),
          v
        );
        return vecAxpy(vecAxpy(c, r * Math.sin(t), e), s * r * Math.cos(t), w);
      },
      density: ([t]) => r * r * Math.sin(t),
      turns: [0.25, 1],
    });
    boundaryCharts.push(cyl.boundaryCharts[0], half(a, -1), half(b, 1));
    charts.push(
      cyl.charts[0],
      ...[
        { c: a, h: half(a, -1) },
        { c: b, h: half(b, 1) },
      ].map(({ c, h }) => ({
        domain: [[0, 1] as [number, number], ...h.domain],
        map: ([s, ...q]: readonly number[]) => vecAxpy(c, s, vecSub(h.map(q), c)),
        density: ([s, ...q]: readonly number[]) => s * s * r * h.density(q),
      }))
    );
  }
  const anyNormal = (p: readonly number[], q: readonly number[]): number[] => {
    const i = pts.slice(1).findIndex((b, k) => vecDist(nearestOnSegment(p, pts[k], b), q) < 1e-14);
    const w = vecUnit(vecSub(pts[i + 1] ?? [0, 0, 1], pts[Math.max(0, i)])) ?? [0, 0, 1];
    return cross3(planeFrame(w)[0], w);
  };
  return {
    nearest: (p) => {
      const q = spineNearest(p);
      const d = vecDist(p, q);
      return d <= r ? p.slice() : vecAxpy(q, r / d, vecSub(p, q));
    },
    ...(pts.length === 2
      ? {
          boundaryNearest: (p: readonly number[]): number[] => {
            const q = spineNearest(p);
            return vecAxpy(q, r, vecUnit(vecSub(p, q)) ?? anyNormal(p, q));
          },
        }
      : {}),
    farthest: (p) => {
      const q = bestOf(p, pts, -1);
      return vecAxpy(q, r, vecUnit(vecSub(q, p)) ?? [0, 0, 1]);
    },
    support: (d) => {
      const q = pts.reduce((b, x) => (vecDot(x, d) > vecDot(b, d) ? x : b));
      return vecAxpy(q, r, vecUnit(d) ?? [0, 0, 1]);
    },
    charts,
    boundaryCharts,
    curvatures: (p) => {
      for (let i = 0; i + 1 < pts.length; i++) {
        const l = vecDist(pts[i], pts[i + 1]);
        const t = vecDot(vecSub(p, pts[i]), vecSub(pts[i + 1], pts[i])) / l;
        const q = nearestOnSegment(p, pts[i], pts[i + 1]);
        if (Math.abs(vecDist(p, q) - r) <= 1e-9 * Math.max(1, r))
          return t > 0 && t < l ? [0, 1 / r] : [1 / r, 1 / r];
      }
      return [NaN, NaN];
    },
  };
}
