/**
 * Planar conforming Delaunay refinement (Ruppert's algorithm with concentric-shell
 * segment splitting) of a polygonal domain with holes and interior points.
 *
 * @packageDocumentation
 */

import { shapeQuality } from './mesh-cells.js';
import { vecDist } from '../region-types.js';

/** What makes a triangle or cell too coarse. */
export interface RefinementCriteria {
  /** Upper bound of the cell measure. */
  maxMeasure?: number;
  /** Lower bound of the cell quality in `[0, 1]`. */
  quality?: number;
  /** Returns `true` for a cell that must be refined. */
  refine?: (vertices: number[][], measure: number) => boolean;
  /** Largest number of cells before the refinement gives up. */
  maxCells: number;
}

function orient(a: readonly number[], b: readonly number[], c: readonly number[]): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function inCircle(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  p: readonly number[]
): number {
  const ax = a[0] - p[0];
  const ay = a[1] - p[1];
  const bx = b[0] - p[0];
  const by = b[1] - p[1];
  const cx = c[0] - p[0];
  const cy = c[1] - p[1];
  const a2 = ax * ax + ay * ay;
  const b2 = bx * bx + by * by;
  const c2 = cx * cx + cy * cy;
  const det = ax * (by * c2 - b2 * cy) - ay * (bx * c2 - b2 * cx) + a2 * (bx * cy - by * cx);
  const mag =
    Math.abs(ax) * (Math.abs(by) * c2 + b2 * Math.abs(cy)) +
    Math.abs(ay) * (Math.abs(bx) * c2 + b2 * Math.abs(cx)) +
    a2 * (Math.abs(bx * cy) + Math.abs(by * cx));
  return Math.abs(det) <= 1e-14 * mag ? 0 : det;
}

class PlanarRefiner {
  readonly pts: number[][] = [];
  readonly tris: (number[] | null)[] = [];
  private readonly edge = new Map<string, number>();
  readonly fixed = new Map<string, [number, number]>();
  private last = 0;
  alive = 0;

  addTriangle(a: number, b: number, c: number): number {
    const t = this.tris.push([a, b, c]) - 1;
    this.edge.set(`${a},${b}`, t);
    this.edge.set(`${b},${c}`, t);
    this.edge.set(`${c},${a}`, t);
    this.last = t;
    this.alive++;
    return t;
  }

  removeTriangle(t: number): void {
    const v = this.tris[t];
    if (v === null) return;
    for (let k = 0; k < 3; k++) this.edge.delete(`${v[k]},${v[(k + 1) % 3]}`);
    this.tris[t] = null;
    this.alive--;
  }

  /** Triangle on the left of the directed edge. */
  left(a: number, b: number): number | undefined {
    return this.edge.get(`${a},${b}`);
  }

  isFixed(a: number, b: number): boolean {
    return this.fixed.has(a < b ? `${a},${b}` : `${b},${a}`);
  }

  setFixed(a: number, b: number, on: boolean): void {
    const k = a < b ? `${a},${b}` : `${b},${a}`;
    if (on) this.fixed.set(k, [a, b]);
    else this.fixed.delete(k);
  }

  locate(p: readonly number[]): number {
    let t = this.tris[this.last] === null ? this.tris.findIndex((x) => x !== null) : this.last;
    for (let guard = 0; guard < 4 * this.tris.length + 16; guard++) {
      const v = this.tris[t];
      if (v === null || v === undefined) break;
      let moved = false;
      for (let k = 0; k < 3; k++) {
        const j = (k + guard) % 3;
        const a = v[j];
        const b = v[(j + 1) % 3];
        if (orient(this.pts[a], this.pts[b], p) < 0) {
          const n = this.left(b, a);
          if (n !== undefined) {
            t = n;
            moved = true;
            break;
          }
        }
      }
      if (!moved) return t;
    }
    return this.tris.findIndex(
      (v) =>
        v !== null &&
        [0, 1, 2].every((k) => orient(this.pts[v[k]], this.pts[v[(k + 1) % 3]], p) >= 0)
    );
  }

  /** Triangles whose circumcircle holds `p`, connected to the seeds without crossing fixed edges. */
  cavity(p: readonly number[], seeds: readonly number[]): Set<number> {
    const cav = new Set(seeds);
    const stack = [...seeds];
    while (stack.length > 0) {
      const v = this.tris[stack.pop() as number] as number[];
      for (let k = 0; k < 3; k++) {
        const a = v[k];
        const b = v[(k + 1) % 3];
        if (this.isFixed(a, b)) continue;
        const n = this.left(b, a);
        if (n === undefined || cav.has(n)) continue;
        const w = this.tris[n] as number[];
        if (inCircle(this.pts[w[0]], this.pts[w[1]], this.pts[w[2]], p) > 0) {
          cav.add(n);
          stack.push(n);
        }
      }
    }
    return cav;
  }

  /** Directed boundary edges of a cavity, counter-clockwise. */
  rim(cav: ReadonlySet<number>): [number, number][] {
    const out: [number, number][] = [];
    for (const t of cav) {
      const v = this.tris[t] as number[];
      for (let k = 0; k < 3; k++) {
        const a = v[k];
        const b = v[(k + 1) % 3];
        const n = this.left(b, a);
        if (n === undefined || !cav.has(n)) out.push([a, b]);
      }
    }
    return out;
  }

  /** Inserts `p` and returns the new vertex and triangles; `split` is a fixed edge holding `p`. */
  insert(
    p: number[],
    seeds: readonly number[],
    split?: [number, number]
  ): { v: number; tris: number[] } {
    const cav = this.cavity(p, seeds);
    const onSplit = (a: number, b: number): boolean =>
      split !== undefined &&
      ((a === split[0] && b === split[1]) || (a === split[1] && b === split[0]));
    // Rounding can make the cavity non-star-shaped: drop the offending triangles.
    for (;;) {
      const bad = this.rim(cav).find(
        ([a, b]) => !onSplit(a, b) && orient(this.pts[a], this.pts[b], p) <= 0
      );
      if (bad === undefined) break;
      const t = this.left(bad[0], bad[1]);
      if (t === undefined || seeds.includes(t)) break;
      cav.delete(t);
    }
    const rim = this.rim(cav);
    for (const t of cav) this.removeTriangle(t);
    const v = this.pts.push(p) - 1;
    const tris: number[] = [];
    for (const [a, b] of rim) {
      if (onSplit(a, b)) continue;
      if (orient(this.pts[a], this.pts[b], p) === 0) continue;
      tris.push(this.addTriangle(a, b, v));
    }
    if (split !== undefined) {
      this.setFixed(split[0], split[1], false);
      this.setFixed(split[0], v, true);
      this.setFixed(v, split[1], true);
    }
    return { v, tris };
  }
}

/** Point that splits a segment, on a power-of-two shell around an input corner. */
function splitPoint(m: PlanarRefiner, a: number, b: number, ca: boolean, cb: boolean): number[] {
  const p = m.pts[a];
  const q = m.pts[b];
  let t = 0.5;
  if (ca !== cb) {
    const len = vecDist(p, q);
    const d = 2 ** Math.round(Math.log2(len / 2));
    const s = Math.max(0.3, Math.min(0.7, d / len));
    t = ca ? s : 1 - s;
  }
  return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
}

function encroached(m: PlanarRefiner, a: number, b: number): boolean {
  for (const [u, v] of [
    [a, b],
    [b, a],
  ]) {
    const t = m.left(u, v);
    if (t === undefined) continue;
    const c = (m.tris[t] as number[]).find((x) => x !== a && x !== b) as number;
    if (sees(m, a, b, m.pts[c])) return true;
  }
  return false;
}

/** Whether `p` lies strictly inside the diametral circle of the segment. */
function sees(m: PlanarRefiner, a: number, b: number, p: readonly number[]): boolean {
  const u = m.pts[a];
  const v = m.pts[b];
  const d = (u[0] - p[0]) * (v[0] - p[0]) + (u[1] - p[1]) * (v[1] - p[1]);
  return d < -1e-12 * vecDist(u, v) ** 2;
}

function circumcenter(a: readonly number[], b: readonly number[], c: readonly number[]): number[] {
  const bx = b[0] - a[0];
  const by = b[1] - a[1];
  const cx = c[0] - a[0];
  const cy = c[1] - a[1];
  const d = 2 * (bx * cy - by * cx);
  const b2 = bx * bx + by * by;
  const c2 = cx * cx + cy * cy;
  return [a[0] + (cy * b2 - by * c2) / d, a[1] + (bx * c2 - cx * b2) / d];
}

/**
 * Conforming Delaunay triangulation of a planar domain, refined until every triangle
 * meets the criteria.
 *
 * @param points - Boundary corners and optional interior points
 * @param segments - Boundary edges as index pairs
 * @param inside - Membership test of the domain
 * @throws RangeError when the criteria need more than `maxCells` triangles
 */
export function refinePlanarDomain(
  points: readonly (readonly number[])[],
  segments: readonly (readonly [number, number])[],
  inside: (p: readonly number[]) => boolean,
  crit: RefinementCriteria
): { points: number[][]; cells: number[][] } {
  const m = new PlanarRefiner();
  points.forEach((p) => m.pts.push([p[0], p[1]]));
  const corners = m.pts.length;
  const xs = m.pts.map((p) => p[0]);
  const ys = m.pts.map((p) => p[1]);
  const x0 = xs.reduce((a, b) => Math.min(a, b));
  const x1 = xs.reduce((a, b) => Math.max(a, b));
  const y0 = ys.reduce((a, b) => Math.min(a, b));
  const y1 = ys.reduce((a, b) => Math.max(a, b));
  const w = Math.max(x1 - x0, y1 - y0);
  const frame = [
    [x0 - 3 * w, y0 - 3 * w],
    [x1 + 3 * w, y0 - 3 * w],
    [x1 + 3 * w, y1 + 3 * w],
    [x0 - 3 * w, y1 + 3 * w],
  ].map((p) => m.pts.push(p) - 1);
  m.addTriangle(frame[0], frame[1], frame[2]);
  m.addTriangle(frame[0], frame[2], frame[3]);
  // The constructor points already hold their final indices, so re-index after insertion.
  const alias = new Map<number, number>();
  for (let i = 0; i < corners; i++) {
    const p = m.pts[i];
    const t = m.locate(p);
    const dup = (m.tris[t] ?? []).find((v) => vecDist(m.pts[v], p) <= 1e-13 * w);
    if (dup !== undefined) {
      alias.set(i, dup);
      continue;
    }
    const seeds = [t];
    const v = m.tris[t] as number[];
    for (let k = 0; k < 3; k++) {
      if (orient(m.pts[v[k]], m.pts[v[(k + 1) % 3]], p) === 0) {
        const n = m.left(v[(k + 1) % 3], v[k]);
        if (n !== undefined) seeds.push(n);
      }
    }
    alias.set(i, m.insert(p, seeds).v);
  }
  const back = new Map([...alias].map(([i, v]) => [v, i]));
  const isCorner = (v: number): boolean => back.has(v);
  // Segment recovery: a segment that is not an edge is split until its parts are edges.
  const work: [number, number][] = [];
  const vertices = [...new Set(alias.values())];
  for (const [sa, sb] of segments) {
    const a = alias.get(sa) as number;
    const b = alias.get(sb) as number;
    const p = m.pts[a];
    const e = [m.pts[b][0] - p[0], m.pts[b][1] - p[1]];
    const l2 = e[0] * e[0] + e[1] * e[1];
    // Input points that lie on the segment become its vertices.
    const on = vertices
      .map((v) => {
        const q = [m.pts[v][0] - p[0], m.pts[v][1] - p[1]];
        const off = Math.abs(e[0] * q[1] - e[1] * q[0]);
        return { v, t: (q[0] * e[0] + q[1] * e[1]) / l2, off };
      })
      .filter(
        (q) => q.t > 0 && q.t < 1 && q.off <= 1e-12 * w * Math.sqrt(l2) && q.v !== a && q.v !== b
      )
      .sort((x, y) => x.t - y.t)
      .map((q) => q.v);
    [a, ...on].forEach((v, i) => work.push([v, on[i] ?? b]));
  }
  let guard = 0;
  while (work.length > 0) {
    const [a, b] = work.pop() as [number, number];
    if (a === b) continue;
    if (m.left(a, b) !== undefined || m.left(b, a) !== undefined) {
      m.setFixed(a, b, true);
      continue;
    }
    if (++guard > crit.maxCells) throw new RangeError('mesh refinement: boundary recovery failed');
    const p = splitPoint(m, a, b, isCorner(a), isCorner(b));
    const t = m.locate(p);
    const near = (m.tris[t] as number[]).find((v) => vecDist(m.pts[v], p) <= 1e-13 * w);
    const mid = near ?? m.insert(p, [t]).v;
    work.push([a, mid], [mid, b]);
  }
  m.tris.forEach((v, t) => {
    if (v === null) return;
    const c = [0, 1].map((k) => (m.pts[v[0]][k] + m.pts[v[1]][k] + m.pts[v[2]][k]) / 3);
    if (v.some((x) => frame.includes(x)) || !inside(c)) m.removeTriangle(t);
  });

  const segs: [number, number][] = [...m.fixed.values()];
  const queue: number[] = m.tris.map((_, t) => t);
  const minLen = 1e-7 * w;
  const wants =
    crit.maxMeasure !== undefined || crit.quality !== undefined || crit.refine !== undefined;
  const skipped = new Set<string>();
  const isBad = (v: readonly number[]): boolean => {
    const c = v.map((i) => m.pts[i]);
    const area = orient(c[0], c[1], c[2]) / 2;
    if (crit.maxMeasure !== undefined && area > crit.maxMeasure * (1 + 1e-12)) return true;
    if (crit.quality !== undefined && shapeQuality(c, 2) < crit.quality) return true;
    return (
      crit.refine !== undefined &&
      crit.refine(
        c.map((p) => p.slice()),
        area
      )
    );
  };
  const splitSegment = (a: number, b: number): void => {
    const seeds = [m.left(a, b), m.left(b, a)].filter((t): t is number => t !== undefined);
    if (seeds.length === 0) return;
    const r = m.insert(splitPoint(m, a, b, isCorner(a), isCorner(b)), seeds, [a, b]);
    segs.push([a, r.v], [r.v, b]);
    for (const t of r.tris) enqueue(t);
  };
  const enqueue = (t: number): void => {
    queue.push(t);
    const v = m.tris[t] as number[];
    for (let k = 0; k < 3; k++) {
      const a = v[k];
      const b = v[(k + 1) % 3];
      if (m.isFixed(a, b)) segs.push([a, b]);
    }
  };
  while (wants && (segs.length > 0 || queue.length > 0)) {
    if (m.alive > crit.maxCells) {
      throw new RangeError(
        `mesh refinement: the criteria need more than ${crit.maxCells} cells; relax the quality goal or measure bound, or raise maxCells`
      );
    }
    const s = segs.pop();
    if (s !== undefined) {
      const [a, b] = s;
      if (m.isFixed(a, b) && vecDist(m.pts[a], m.pts[b]) > minLen && encroached(m, a, b))
        splitSegment(a, b);
      continue;
    }
    const t = queue.pop() as number;
    const v = m.tris[t];
    if (v === null || v === undefined || !isBad(v)) continue;
    const [a, b, c] = v.map((i) => m.pts[i]);
    const shortest = Math.min(vecDist(a, b), vecDist(b, c), vecDist(c, a));
    if (shortest < minLen) {
      skipped.add(v.join(','));
      continue;
    }
    const cc = circumcenter(a, b, c);
    const cav = m.cavity(cc, [t]);
    const hit = m.rim(cav).filter(([x, y]) => m.isFixed(x, y) && sees(m, x, y, cc));
    if (hit.length > 0) {
      const long = hit.filter(([x, y]) => vecDist(m.pts[x], m.pts[y]) > minLen);
      if (long.length === 0) {
        skipped.add(v.join(','));
        continue;
      }
      // A triangle squeezed into a sharp input corner cannot improve by splitting.
      if (crit.maxMeasure === undefined && crit.refine === undefined && pinned(m, v, isCorner))
        continue;
      for (const [x, y] of long) if (m.isFixed(x, y)) splitSegment(x, y);
      queue.push(t);
      continue;
    }
    const rim = m.rim(cav);
    if (!rim.every(([x, y]) => orient(m.pts[x], m.pts[y], cc) > 0)) {
      // Fall back to the centroid when rounding puts the circumcenter outside the cavity.
      const g = [0, 1].map((k) => (a[k] + b[k] + c[k]) / 3);
      m.insert(g, [t]).tris.forEach(enqueue);
      continue;
    }
    m.insert(cc, [t]).tris.forEach(enqueue);
  }
  const used = new Map<number, number>();
  const outPts: number[][] = [];
  const cells = m.tris
    .filter((v): v is number[] => v !== null)
    .map((v) =>
      v.map((i) => {
        let k = used.get(i);
        if (k === undefined) {
          k = outPts.push(m.pts[i].slice()) - 1;
          used.set(i, k);
        }
        return k;
      })
    );
  return { points: outPts, cells };
}

/** Whether a triangle has a corner of the input as the apex between two fixed edges. */
function pinned(m: PlanarRefiner, v: readonly number[], isCorner: (i: number) => boolean): boolean {
  return v.some((x, k) => {
    const y = v[(k + 1) % 3];
    const z = v[(k + 2) % 3];
    if (!isCorner(x)) return false;
    const p = m.pts[x];
    const u = [m.pts[y][0] - p[0], m.pts[y][1] - p[1]];
    const w = [m.pts[z][0] - p[0], m.pts[z][1] - p[1]];
    const ang = Math.abs(Math.atan2(u[0] * w[1] - u[1] * w[0], u[0] * w[0] + u[1] * w[1]));
    return m.isFixed(x, y) && m.isFixed(x, z) && ang < Math.PI / 3;
  });
}
