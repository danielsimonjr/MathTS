/**
 * Exact shortest paths on triangulated surfaces: window propagation with the "one angle, one
 * split" rule (Chen and Han 1990) and the window filter and priority queue of Xin and Wang
 * (2009).
 *
 * @packageDocumentation
 */

import { solveRegionLinearSystem, vecDist, vecDot } from '../region-types.js';
import { vecAxpy, vecSub } from '../region-queries/cell-numerics.js';

/** Binary heap of items with a numeric priority, smallest first. */
export class MinQueue<T> {
  readonly #items: { key: number; item: T }[] = [];

  /** Adds an item. */
  push(key: number, item: T): void {
    const a = this.#items;
    let i = a.push({ key, item }) - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p].key <= a[i].key) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }

  /** Removes the item with the smallest priority. */
  pop(): { key: number; item: T } | undefined {
    const a = this.#items;
    const top = a[0];
    const last = a.pop();
    if (last !== undefined && a.length > 0) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        let m = i;
        if (l < a.length && a[l].key < a[m].key) m = l;
        if (l + 1 < a.length && a[l + 1].key < a[m].key) m = l + 1;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
}

/** Rays from an unfolded source through the interval `[b0, b1]` of the edge `a -> b`. */
interface GeodesicWindow {
  /** Edge ends in the order of the edge coordinate. */
  a: number;
  b: number;
  /** Triangle that the rays enter next (-1 at a border). */
  into: number;
  /** Source in the plane of the edge: along it, and its distance behind it. */
  x: number;
  y: number;
  b0: number;
  b1: number;
  /** Distance from the true source to the unfolded one. */
  sigma: number;
  /** Vertex behind the edge. */
  behind: number;
}

const edgeKey = (a: number, b: number): string => (a < b ? `${a},${b}` : `${b},${a}`);

/** Adds a surface point as a vertex and returns its index. */
export function insertSurfacePoint(
  points: number[][],
  tris: number[][],
  p: readonly number[],
  tol: number
): number {
  const near = points.findIndex((q, i) => vecDist(q, p) <= tol && tris.some((t) => t.includes(i)));
  if (near >= 0) return near;
  let best = -1;
  let gap = Infinity;
  let bary: number[] = [];
  tris.forEach((t, k) => {
    const [a, b, c] = t.map((i) => points[i]);
    const [u, v, w] = [vecSub(b, a), vecSub(c, a), vecSub(p, a)];
    const s = solveRegionLinearSystem(
      [
        [vecDot(u, u), vecDot(u, v)],
        [vecDot(u, v), vecDot(v, v)],
      ],
      [vecDot(u, w), vecDot(v, w)],
      0
    );
    if (s === null) return;
    const w3 = [1 - s[0] - s[1], s[0], s[1]].map((x) => Math.max(0, x));
    const sum = w3[0] + w3[1] + w3[2];
    const q = [a, b, c].reduce(
      (z, x, i) => vecAxpy(z, w3[i] / sum, x),
      p.map(() => 0)
    );
    const d = vecDist(q, p);
    if (d < gap - tol / 10) {
      gap = d;
      best = k;
      bary = w3;
    }
  });
  const id = points.push(p.slice()) - 1;
  const t = tris[best];
  const flat = bary.findIndex((x) => x <= 1e-10);
  if (flat < 0) {
    tris.splice(best, 1, [t[0], t[1], id], [t[1], t[2], id], [t[2], t[0], id]);
    return id;
  }
  const [a, b] = [t[(flat + 1) % 3], t[(flat + 2) % 3]];
  for (let k = tris.length - 1; k >= 0; k--) {
    const s = tris[k];
    if (!s.includes(a) || !s.includes(b)) continue;
    tris.splice(
      k,
      1,
      s.map((v) => (v === a ? id : v)),
      s.map((v) => (v === b ? id : v))
    );
  }
  return id;
}

/** Length of the shortest path on the surface between two vertices (`Infinity` if none). */
export function polyhedralGeodesic(
  points: readonly number[][],
  tris: readonly number[][],
  source: number,
  target: number
): number {
  if (source === target) return 0;
  const length = (a: number, b: number): number => vecDist(points[a], points[b]);
  const faces = new Map<string, number[]>();
  const around = points.map((): number[] => []);
  tris.forEach((t, k) => {
    for (let i = 0; i < 3; i++) {
      const key = edgeKey(t[i], t[(i + 1) % 3]);
      faces.set(key, [...(faces.get(key) ?? []), k]);
      around[t[i]].push(k);
    }
  });
  const across = (a: number, b: number, from: number): number => {
    const f = faces.get(edgeKey(a, b)) ?? [];
    if (f.length > 2)
      throw new RangeError('shortestCurveDistance: an edge of the surface has more than two faces');
    return f.find((k) => k !== from) ?? -1;
  };
  // A shortest path can bend only at vertices with more than a full turn, or at the border.
  const bends = points.map((_, v) => {
    if (around[v].length === 0) return false;
    let angle = 0;
    for (const k of around[v]) {
      const [a, b] = tris[k].filter((i) => i !== v);
      const [u, w] = [vecSub(points[a], points[v]), vecSub(points[b], points[v])];
      const c = Math.max(-1, Math.min(1, vecDot(u, w) / Math.sqrt(vecDot(u, u) * vecDot(w, w))));
      angle += Math.acos(c);
      if (across(a, v, k) < 0 || across(b, v, k) < 0) return true;
    }
    return angle > 2 * Math.PI - 1e-9;
  });
  const dist = new Array<number>(points.length).fill(Infinity);
  // Shortest window distance seen at each triangle corner; only it may split there.
  const corner = new Map<string, number>();
  const queue = new MinQueue<GeodesicWindow | number>();
  const reach = (v: number, d: number): void => {
    if (!(d < dist[v])) return;
    dist[v] = d;
    if (bends[v] || v === source) queue.push(d, v);
  };
  const add = (w: GeodesicWindow): void => {
    if (w.b1 - w.b0 <= 1e-13 * length(w.a, w.b)) return;
    const at = (s: number): number => w.sigma + Math.hypot(s - w.x, w.y);
    const l = length(w.a, w.b);
    const slack = 1e-12 * (at(w.b0) + l);
    if (dist[w.a] + w.b1 < at(w.b1) - slack || dist[w.b] + l - w.b0 < at(w.b0) - slack) return;
    // The vertex behind the edge, unfolded into the same plane. The points closer to it than
    // to the source by a positive margin form a convex set, so both ends decide.
    const own = dist[w.behind];
    if (own > w.sigma) {
      const [la, lb] = [length(w.behind, w.a), length(w.behind, w.b)];
      const vx = (la * la - lb * lb + l * l) / (2 * l);
      const vy = Math.sqrt(Math.max(0, la * la - vx * vx));
      const loses = (s: number): boolean => own + Math.hypot(s - vx, vy) < at(s) - slack;
      if (loses(w.b0) && loses(w.b1)) return;
    }
    const foot = Math.max(w.b0, Math.min(w.b1, w.x));
    if (w.into >= 0) queue.push(at(foot), w);
  };
  const spread = (v: number): void => {
    for (const k of around[v]) {
      const t = tris[k];
      const i = t.indexOf(v);
      const [a, b] = [t[(i + 1) % 3], t[(i + 2) % 3]];
      reach(a, dist[v] + length(v, a));
      reach(b, dist[v] + length(v, b));
      const l = length(a, b);
      const [la, lb] = [length(v, a), length(v, b)];
      const x = (la * la - lb * lb + l * l) / (2 * l);
      add({
        a,
        b,
        into: across(a, b, k),
        x,
        y: Math.sqrt(Math.max(0, la * la - x * x)),
        b0: 0,
        b1: l,
        sigma: dist[v],
        behind: v,
      });
    }
  };
  dist[source] = 0;
  queue.push(0, source);
  for (let e = queue.pop(); e !== undefined; e = queue.pop()) {
    if (e.key >= dist[target]) break;
    if (typeof e.item === 'number') {
      if (e.key <= dist[e.item]) spread(e.item);
      continue;
    }
    const w = e.item;
    const c = tris[w.into].find((v) => v !== w.a && v !== w.b);
    if (c === undefined) continue;
    const l = length(w.a, w.b);
    const [la, lb] = [length(c, w.a), length(c, w.b)];
    const cx = (la * la - lb * lb + l * l) / (2 * l);
    const cy = Math.sqrt(Math.max(0, la * la - cx * cx));
    // Where the line from the source to `c` crosses the edge.
    const hit = w.x + ((cx - w.x) * w.y) / (w.y + cy);
    const eps = 1e-13 * l;
    let [left, right] = [hit > w.b0, hit < w.b1];
    if (hit >= w.b0 - eps && hit <= w.b1 + eps) {
      const d = w.sigma + Math.hypot(cx - w.x, cy + w.y);
      reach(c, d);
      const key = `${w.into},${c}`;
      const seen = corner.get(key) ?? Infinity;
      if (d <= seen * (1 + 1e-14)) corner.set(key, Math.min(d, seen));
      else {
        // A longer window at this corner keeps only the side away from the shorter one.
        if (left && right) {
          const prior = corner.get(`${key},x`) ?? hit;
          if (hit <= prior) right = false;
          else left = false;
        }
      }
      if (d <= seen) corner.set(`${key},x`, hit);
    }
    const [sx, sy] = [w.x, -w.y];
    const child = (
      from: number,
      to: number,
      fx: number,
      fy: number,
      tx: number,
      ty: number,
      lo: number,
      hi: number
    ): void => {
      const [ex, ey] = [tx - fx, ty - fy];
      const m = Math.hypot(ex, ey);
      // Parameter along the child edge of the ray through the parent coordinate `s`.
      const along = (s: number): number => {
        const [dx, dy] = [s - sx, -sy];
        const det = dx * ey - dy * ex;
        if (det === 0) return NaN;
        return (((sx - fx) * dy - (sy - fy) * dx) / -det) * m;
      };
      const t0 = along(lo);
      const t1 = along(hi);
      const [p, q] = [Math.max(0, Math.min(t0, t1)), Math.min(m, Math.max(t0, t1))];
      if (!(q > p)) return;
      const ux = ex / m;
      const uy = ey / m;
      add({
        a: from,
        b: to,
        into: across(from, to, w.into),
        x: (sx - fx) * ux + (sy - fy) * uy,
        y: Math.abs((sx - fx) * uy - (sy - fy) * ux),
        b0: p,
        b1: q,
        sigma: w.sigma,
        behind: from === w.a ? w.b : w.a,
      });
    };
    if (left) child(w.a, c, 0, 0, cx, cy, w.b0, Math.min(w.b1, hit));
    if (right) child(w.b, c, l, 0, cx, cy, Math.max(w.b0, hit), w.b1);
  }
  return dist[target];
}
