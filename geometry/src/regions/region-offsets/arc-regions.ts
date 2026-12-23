/**
 * Exact planar regions bounded by segments and circular arcs. Offsets of polygons by a disk
 * have such boundaries; their moments follow from Green's theorem.
 *
 * @packageDocumentation
 */

import { vecDist, vecDot } from '../region-types.js';
import { nearestOnSegment, unitGaussRule, vecSub } from '../region-queries/cell-numerics.js';
import { nearestSimplexQuery } from '../region-queries/piecewise-linear.js';
import { indexSimplices, smoothModel, type RegionModel } from '../region-queries/region-model.js';
import type { RegionChart } from '../region-queries/smooth-shapes.js';

const TAU = 2 * Math.PI;

/** Directed boundary piece with the region on its left. */
export type ArcPiece =
  | { kind: 'segment'; a: number[]; b: number[] }
  | { kind: 'arc'; c: number[]; r: number; t0: number; t1: number };

function pieceAt(p: ArcPiece, s: number): number[] {
  if (p.kind === 'segment') return p.a.map((x, i) => x + s * (p.b[i] - x));
  const t = p.t0 + s * (p.t1 - p.t0);
  return [p.c[0] + p.r * Math.cos(t), p.c[1] + p.r * Math.sin(t)];
}

/** Angle `t` shifted by full turns into the range of an arc, or null. */
function angleOnArc(p: { t0: number; t1: number }, t: number): number | null {
  const lo = Math.min(p.t0, p.t1);
  const hi = Math.max(p.t0, p.t1);
  const u = t + TAU * Math.ceil((lo - t) / TAU - 1e-14);
  return u <= hi + 1e-14 ? u : null;
}

function pieceNearest(piece: ArcPiece, p: readonly number[]): number[] {
  if (piece.kind === 'segment') return nearestOnSegment(p, piece.a, piece.b);
  const d = vecSub(p, piece.c);
  const t = angleOnArc(piece, Math.atan2(d[1], d[0]));
  if (t !== null) return [piece.c[0] + piece.r * Math.cos(t), piece.c[1] + piece.r * Math.sin(t)];
  const [a, b] = [pieceAt(piece, 0), pieceAt(piece, 1)];
  return vecDist(a, p) <= vecDist(b, p) ? a : b;
}

function pieceExtremes(piece: ArcPiece, dir: readonly number[]): number[][] {
  const ends = [pieceAt(piece, 0), pieceAt(piece, 1)];
  if (piece.kind === 'segment') return ends;
  const t = angleOnArc(piece, Math.atan2(dir[1], dir[0]));
  return t === null
    ? ends
    : [...ends, [piece.c[0] + piece.r * Math.cos(t), piece.c[1] + piece.r * Math.sin(t)]];
}

function pieceChart(p: ArcPiece): RegionChart {
  const size = p.kind === 'segment' ? vecDist(p.a, p.b) : p.r * Math.abs(p.t1 - p.t0);
  return {
    domain: [[0, 1]],
    map: ([s]) => pieceAt(p, s),
    density: () => size,
    turns: [p.kind === 'segment' ? 0 : Math.abs(p.t1 - p.t0) / TAU],
  };
}

/** `integral x^i y^j dA = contour integral x^(i+1) y^j / (i+1) dy`. */
function pieceMoment(p: ArcPiece, i: number, j: number): number {
  const rule = unitGaussRule(Math.min(64, 24 + i + j));
  // Arcs are integrated in quarter turns, where the rule is exact to rounding.
  const parts =
    p.kind === 'segment' ? 1 : Math.max(1, Math.ceil(Math.abs(p.t1 - p.t0) / (Math.PI / 2)));
  let sum = 0;
  for (let q = 0; q < parts; q++) {
    for (let k = 0; k < rule.nodes.length; k++) {
      const s = (q + rule.nodes[k]) / parts;
      const [x, y] = pieceAt(p, s);
      const dy =
        p.kind === 'segment'
          ? p.b[1] - p.a[1]
          : p.r * (p.t1 - p.t0) * Math.cos(p.t0 + s * (p.t1 - p.t0));
      sum += (rule.weights[k] / parts) * x ** (i + 1) * y ** j * dy;
    }
  }
  return sum / (i + 1);
}

/** Model of the planar region bounded by the pieces. */
export function arcRegionModel(
  pieces: readonly ArcPiece[],
  contains: (p: readonly number[]) => boolean,
  convex: boolean
): RegionModel {
  const pick = (
    score: (x: readonly number[]) => number,
    from: (q: ArcPiece) => number[][]
  ): number[] => {
    let best: number[] = [];
    let top = -Infinity;
    for (const q of pieces) {
      for (const x of from(q)) {
        const v = score(x);
        if (v > top) {
          top = v;
          best = x;
        }
      }
    }
    return best;
  };
  const boundaryNearest = (p: readonly number[]): number[] =>
    pick(
      (x) => -vecDist(x, p),
      (q) => [pieceNearest(q, p)]
    );
  return smoothModel(
    'derived',
    2,
    2,
    {
      nearest: (p) => (contains(p) ? p.slice() : boundaryNearest(p)),
      boundaryNearest,
      farthest: (p) =>
        pick(
          (x) => vecDist(x, p),
          (q) => pieceExtremes(q, q.kind === 'arc' ? vecSub(q.c, p) : [0, 0])
        ),
      support: (d) =>
        pick(
          (x) => vecDot(x, d),
          (q) => pieceExtremes(q, d)
        ),
      charts: [],
      boundaryCharts: pieces.map(pieceChart),
      curvatures: (x) => {
        const gap = (q: ArcPiece): number => vecDist(pieceNearest(q, x), x);
        const q = pieces.reduce((a, b) => (gap(b) < gap(a) ? b : a));
        return [q.kind === 'segment' ? 0 : Math.sign(q.t1 - q.t0) / q.r];
      },
    },
    convex,
    contains,
    ([i, j]) => pieces.reduce((s, p) => s + pieceMoment(p, i, j), 0)
  );
}

interface Candidate {
  piece: ArcPiece;
  /** Unit direction from the source edge to the offset segment. */
  side: number[] | null;
  cuts: number[];
}

/** Parameters where a segment meets a circle; a tangent line gives its foot point once. */
function segmentCircle(
  a: readonly number[],
  b: readonly number[],
  c: readonly number[],
  r: number
): number[] {
  const d = vecSub(b, a);
  const l = Math.hypot(d[0], d[1]);
  const u = [d[0] / l, d[1] / l];
  const m = vecDot(vecSub(c, a), u);
  const h = Math.abs(u[0] * (c[1] - a[1]) - u[1] * (c[0] - a[0]));
  // The split double root of a tangent line would leave slivers of relative size 1e-8.
  if (Math.abs(h - r) <= 1e-13 * (r + vecDist(a, c))) return [m / l];
  if (h > r) return [];
  const w = Math.sqrt(r * r - h * h);
  return [(m - w) / l, (m + w) / l];
}

/**
 * Pieces of the curve `{ p : dist(p, edges) = r, keep(p) }`, directed so that the side
 * farther from the edges is on the left when `inward` is set and on the right otherwise.
 */
export function offsetPieces(
  edges: readonly (readonly number[][])[],
  r: number,
  keep: (p: readonly number[]) => boolean,
  inward: boolean
): ArcPiece[] {
  const { points, cells } = indexSimplices(edges);
  const near = nearestSimplexQuery(
    cells.length > 0 ? cells.map((c) => c.map((i) => points[i])) : edges.slice()
  );
  const spans = [...points.flat().map(Math.abs), r];
  const scale = Math.max(...spans);
  const cand: Candidate[] = [];
  const circles: Candidate[] = points.map((c) => ({
    piece: { kind: 'arc', c, r, t0: -Math.PI, t1: Math.PI },
    side: null,
    cuts: [0, 1],
  }));
  for (const c of cells) {
    if (c.length < 2) continue;
    const [a, b] = c.map((i) => points[i]);
    const l = vecDist(a, b);
    for (const s of [1, -1]) {
      const n = [(s * (a[1] - b[1])) / l, (s * (b[0] - a[0])) / l];
      const off = (p: readonly number[]): number[] => [p[0] + r * n[0], p[1] + r * n[1]];
      cand.push({ piece: { kind: 'segment', a: off(a), b: off(b) }, side: n, cuts: [0, 1] });
      // The offset segment touches both end circles here; computed roots would be unstable.
      const t = (Math.atan2(n[1], n[0]) + Math.PI) / TAU;
      for (const i of c) circles[i].cuts.push(t);
    }
  }
  const segs = cand.slice();
  cand.push(...circles);
  for (let i = 0; i < segs.length; i++) {
    const p = segs[i].piece;
    if (p.kind !== 'segment') continue;
    const d = vecSub(p.b, p.a);
    for (let j = i + 1; j < segs.length; j++) {
      const q = segs[j].piece;
      if (q.kind !== 'segment') continue;
      const e = vecSub(q.b, q.a);
      const det = d[0] * e[1] - d[1] * e[0];
      const o = vecSub(q.a, p.a);
      if (Math.abs(det) <= 1e-14 * Math.hypot(...d) * Math.hypot(...e)) {
        // Parallel: the ends of one can cut the other when they overlap.
        const [ld, le] = [vecDot(d, d), vecDot(e, e)];
        segs[i].cuts.push(vecDot(o, d) / ld, vecDot(vecSub(q.b, p.a), d) / ld);
        segs[j].cuts.push(-vecDot(o, e) / le, vecDot(vecSub(p.b, q.a), e) / le);
        continue;
      }
      segs[i].cuts.push((o[0] * e[1] - o[1] * e[0]) / det);
      segs[j].cuts.push((o[0] * d[1] - o[1] * d[0]) / det);
    }
    for (const c of circles) {
      if (c.piece.kind !== 'arc') continue;
      for (const s of segmentCircle(p.a, p.b, c.piece.c, r)) {
        segs[i].cuts.push(s);
        const x = vecSub(pieceAt(p, s), c.piece.c);
        c.cuts.push((Math.atan2(x[1], x[0]) + Math.PI) / TAU);
      }
    }
  }
  for (let i = 0; i < circles.length; i++) {
    for (let j = i + 1; j < circles.length; j++) {
      const o = vecSub(points[j], points[i]);
      const l = Math.hypot(o[0], o[1]);
      if (l > 2 * r || l === 0) continue;
      const base = Math.atan2(o[1], o[0]);
      const w = Math.acos(Math.min(1, l / (2 * r)));
      for (const s of [w, -w]) {
        const turn = (t: number): number => ((((t + Math.PI) / TAU) % 1) + 1) % 1;
        circles[i].cuts.push(turn(base + s));
        circles[j].cuts.push(turn(base + Math.PI - s));
      }
    }
  }
  const out: ArcPiece[] = [];
  for (const { piece, side, cuts } of cand) {
    const list = cuts.filter((s) => s >= 0 && s <= 1).sort((a, b) => a - b);
    const len = piece.kind === 'segment' ? vecDist(piece.a, piece.b) : TAU * r;
    for (let k = 0; k + 1 < list.length; k++) {
      const [s, e] = [list[k], list[k + 1]];
      if ((e - s) * len <= 1e-10 * scale) continue;
      const mid = pieceAt(piece, 0.5 * (s + e));
      if (near(mid).distance < r - 1e-9 * scale || !keep(mid)) continue;
      if (piece.kind === 'arc') {
        const [t0, t1] = [-Math.PI + s * TAU, -Math.PI + e * TAU];
        out.push(inward ? { ...piece, t0: t1, t1: t0 } : { ...piece, t0, t1 });
        continue;
      }
      const [a, b] = [pieceAt(piece, s), pieceAt(piece, e)];
      const n = side ?? [0, 0];
      const left = (b[0] - a[0]) * n[1] - (b[1] - a[1]) * n[0] > 0;
      out.push(left === inward ? { kind: 'segment', a, b } : { kind: 'segment', a: b, b: a });
    }
  }
  return joinArcs(out);
}

/** Joins arcs of one circle that follow each other across the cut at angle `pi`. */
function joinArcs(pieces: ArcPiece[]): ArcPiece[] {
  const out: ArcPiece[] = [];
  for (const p of pieces) {
    const q = out[out.length - 1];
    if (p.kind === 'arc' && q?.kind === 'arc' && p.c === q.c) {
      if (q.t1 === p.t0) q.t1 = p.t1;
      else if (p.t1 === q.t0) q.t0 = p.t0;
      else out.push({ ...p });
    } else out.push({ ...p });
  }
  return out;
}

/** Boundary pieces of a planar solid with straight edges or of a disk, or null. */
function boundaryPieces(m: RegionModel): ArcPiece[] | null {
  if (m.emb !== 2 || m.dim !== 2) return null;
  if (m.round !== null) {
    return [{ kind: 'arc', c: m.round.center, r: m.round.radius, t0: -Math.PI, t1: Math.PI }];
  }
  return m.pl?.solid === true
    ? m.pl.simplices.map(([a, b]): ArcPiece => ({ kind: 'segment', a, b }))
    : null;
}

/** Parameters of `p` where it meets `q`. */
function crossings(p: ArcPiece, q: ArcPiece): number[] {
  const param = (x: readonly number[]): number[] => {
    if (p.kind === 'segment') {
      const d = vecSub(p.b, p.a);
      return [vecDot(vecSub(x, p.a), d) / vecDot(d, d)];
    }
    const t = angleOnArc(p, Math.atan2(x[1] - p.c[1], x[0] - p.c[0]));
    return t === null ? [] : [(t - p.t0) / (p.t1 - p.t0)];
  };
  if (q.kind === 'segment') {
    if (p.kind === 'arc')
      return segmentCircle(q.a, q.b, p.c, p.r).flatMap((s) => param(pieceAt(q, s)));
    const [d, e, o] = [vecSub(p.b, p.a), vecSub(q.b, q.a), vecSub(q.a, p.a)];
    const det = d[0] * e[1] - d[1] * e[0];
    if (Math.abs(det) <= 1e-14 * Math.hypot(...d) * Math.hypot(...e))
      return [...param(q.a), ...param(q.b)];
    return [(o[0] * e[1] - o[1] * e[0]) / det];
  }
  if (p.kind === 'segment') return segmentCircle(p.a, p.b, q.c, q.r);
  const o = vecSub(q.c, p.c);
  const l = Math.hypot(o[0], o[1]);
  if (l === 0 || l > p.r + q.r || l < Math.abs(p.r - q.r)) return [];
  const w = Math.acos(Math.max(-1, Math.min(1, (l * l + p.r * p.r - q.r * q.r) / (2 * l * p.r))));
  const base = Math.atan2(o[1], o[0]);
  return [w, -w].flatMap((s) =>
    param([p.c[0] + p.r * Math.cos(base + s), p.c[1] + p.r * Math.sin(base + s)])
  );
}

/**
 * Exact symmetric difference of two planar regions that are polygons or disks, or null for
 * any other kind. Every boundary piece stays; pieces inside the other region are reversed.
 */
export function arcSymmetricDifference(a: RegionModel, b: RegionModel): RegionModel | null {
  const [pa, pb] = [boundaryPieces(a), boundaryPieces(b)];
  if (pa === null || pb === null) return null;
  const out: ArcPiece[] = [];
  const walk = (own: readonly ArcPiece[], other: readonly ArcPiece[], m: RegionModel): void => {
    for (const p of own) {
      const cuts = [0, 1, ...other.flatMap((q) => crossings(p, q))].filter((s) => s >= 0 && s <= 1);
      cuts.sort((x, y) => x - y);
      for (let k = 0; k + 1 < cuts.length; k++) {
        const [s, e] = [cuts[k], cuts[k + 1]];
        if (e - s <= 1e-12) continue;
        const inside = m.contains(pieceAt(p, 0.5 * (s + e)));
        const [from, to] = inside ? [e, s] : [s, e];
        out.push(
          p.kind === 'segment'
            ? { kind: 'segment', a: pieceAt(p, from), b: pieceAt(p, to) }
            : { ...p, t0: p.t0 + from * (p.t1 - p.t0), t1: p.t0 + to * (p.t1 - p.t0) }
        );
      }
    }
  };
  walk(pa, pb, b);
  walk(pb, pa, a);
  const scale = Math.max(...out.flatMap((p) => pieceAt(p, 0)).map(Math.abs));
  const contains = (x: readonly number[]): boolean =>
    x.every(Number.isFinite) &&
    (a.contains(x) !== b.contains(x) ||
      out.some((q) => vecDist(pieceNearest(q, x), x) <= 1e-12 * scale));
  return arcRegionModel(out, contains, false);
}
