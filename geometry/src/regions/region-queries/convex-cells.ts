/**
 * Exact-topology clipping of convex cells of dimension 0..3 in `R^1..R^3`, the binary
 * space partition of a solid into convex cells, and set operations on lists of cells.
 *
 * All predicates use a signed-distance tolerance that the caller supplies (`1e-11`
 * times the model scale), so touching cells count as touching and slivers thinner
 * than the tolerance are dropped.
 *
 * @packageDocumentation
 */

import { cross3, vecDot } from '../region-types.js';
import { embeddedSimplexContent, vecAxpy, vecSub, vecUnit } from './cell-numerics.js';

/** Closed half-space `normal . x <= offset` with a unit normal. */
export interface CellHalfSpace {
  /** Unit normal pointing out of the half-space. */
  normal: number[];
  /** Right-hand side. */
  offset: number;
}

/** Convex cell: a point, a segment, a planar loop, or a polyhedron given by outward loops. */
export interface ConvexCell {
  /** Intrinsic dimension of the cell. */
  dim: 0 | 1 | 2 | 3;
  /** One loop of points for `dim <= 2`; the outward oriented faces for `dim === 3`. */
  faces: number[][][];
}

/** All (possibly repeated) vertices of a cell. */
export function cellPoints(cell: ConvexCell): number[][] {
  return cell.dim === 3 ? cell.faces.flat() : cell.faces[0];
}

/** Axis-aligned box of a point list. */
export function pointsBox(pts: readonly (readonly number[])[]): { min: number[]; max: number[] } {
  const min = pts[0].slice();
  const max = pts[0].slice();
  for (const p of pts) {
    for (let i = 0; i < p.length; i++) {
      if (p[i] < min[i]) min[i] = p[i];
      if (p[i] > max[i]) max[i] = p[i];
    }
  }
  return { min, max };
}

function clipLoop(
  loop: readonly number[][],
  h: CellHalfSpace,
  tol: number,
  closed: boolean
): number[][] {
  const n = loop.length;
  const s = loop.map((p) => {
    const v = vecDot(h.normal, p) - h.offset;
    return Math.abs(v) <= tol ? 0 : v;
  });
  const out: number[][] = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (s[i] <= 0) out.push(loop[i]);
    if (!closed && j === 0) break;
    if ((s[i] < 0 && s[j] > 0) || (s[i] > 0 && s[j] < 0)) {
      const t = s[i] / (s[i] - s[j]);
      out.push(vecAxpy(loop[i], t, vecSub(loop[j], loop[i])));
    }
  }
  return out;
}

/** Two unit vectors that span the plane orthogonal to the unit vector `n` in 3-D. */
export function planeFrame(n: readonly number[]): [number[], number[]] {
  const a = Math.abs(n[0]) < 0.6 ? [1, 0, 0] : [0, 1, 0];
  const u = vecUnit(cross3(n, a)) ?? [1, 0, 0];
  return [u, cross3(n, u)];
}

/** Part of `cell` inside the closed half-space, or `null` when no point remains. */
export function clipCell(cell: ConvexCell, h: CellHalfSpace, tol: number): ConvexCell | null {
  if (cell.dim < 3) {
    const loop = clipLoop(cell.faces[0], h, tol, cell.dim === 2);
    return loop.length === 0 ? null : { dim: cell.dim, faces: [loop] };
  }
  let anyOut = false;
  let anyKept = false;
  for (const f of cell.faces) {
    for (const p of f) {
      const v = vecDot(h.normal, p) - h.offset;
      if (v > tol) anyOut = true;
      else anyKept = true;
    }
  }
  if (!anyOut) return cell;
  if (!anyKept) return null;
  const faces: number[][][] = [];
  const cap: number[][] = [];
  for (const f of cell.faces) {
    const loop = clipLoop(f, h, tol, true);
    if (loop.length === 0) continue;
    for (const p of loop) {
      if (Math.abs(vecDot(h.normal, p) - h.offset) <= 2 * tol) cap.push(p);
    }
    if (loop.some((p) => vecDot(h.normal, p) - h.offset < -tol)) faces.push(loop);
  }
  if (cap.length > 0) {
    const c = [0, 1, 2].map((i) => cap.reduce((s, p) => s + p[i], 0) / cap.length);
    const [u, v] = planeFrame(h.normal);
    const tagged = cap
      .map((p) => {
        const d = vecSub(p, c);
        return { p, x: vecDot(d, u), y: vecDot(d, v) };
      })
      .map((q) => ({ ...q, a: Math.atan2(q.y, q.x) }))
      .sort((a, b) => a.a - b.a);
    const loop: number[][] = [];
    let last: { x: number; y: number } | null = null;
    for (const q of tagged) {
      if (last !== null && Math.hypot(q.x - last.x, q.y - last.y) <= 4 * tol) continue;
      loop.push(q.p);
      last = q;
    }
    if (loop.length > 1) {
      const d = vecSub(loop[0], loop[loop.length - 1]);
      if (Math.sqrt(vecDot(d, d)) <= 4 * tol) loop.pop();
    }
    if (loop.length >= 3 || faces.length === 0) faces.push(loop);
  }
  return faces.length === 0 ? null : { dim: 3, faces };
}

/** Whether a vertex of the cell lies strictly outside the half-space. */
export function cellSticksOut(cell: ConvexCell, h: CellHalfSpace, tol: number): boolean {
  return cellPoints(cell).some((p) => vecDot(h.normal, p) - h.offset > tol);
}

/** `dim`-dimensional content of a cell. */
export function cellContent(cell: ConvexCell): number {
  if (cell.dim === 0) return 1;
  if (cell.dim === 1) {
    const [a, b] = cell.faces[0];
    return b === undefined ? 0 : embeddedSimplexContent([a, b]);
  }
  if (cell.dim === 2) return loopArea(cell.faces[0]);
  const o = cell.faces[0][0];
  let v = 0;
  for (const f of cell.faces) {
    for (let i = 1; i + 1 < f.length; i++) {
      v += vecDot(vecSub(f[0], o), cross3(vecSub(f[i], o), vecSub(f[i + 1], o)));
    }
  }
  return Math.abs(v) / 6;
}

/** Area of a planar loop in 2-D or 3-D (Newell's method). */
export function loopArea(loop: readonly (readonly number[])[]): number {
  if (loop.length < 3) return 0;
  return 0.5 * Math.hypot(...loopNormal(loop));
}

/** Newell normal of a loop, with length twice the enclosed area (2-D loops give `[0, 0, 2A]`). */
export function loopNormal(loop: readonly (readonly number[])[]): [number, number, number] {
  const o = loop[0];
  const n: [number, number, number] = [0, 0, 0];
  for (let i = 1; i + 1 < loop.length; i++) {
    const a = vecSub(loop[i], o);
    const b = vecSub(loop[i + 1], o);
    if (o.length === 2) n[2] += a[0] * b[1] - a[1] * b[0];
    else {
      const c = cross3(a, b);
      n[0] += c[0];
      n[1] += c[1];
      n[2] += c[2];
    }
  }
  return n;
}

/** Simplices (of the cell's own dimension) that tile a cell. */
export function cellSimplices(cell: ConvexCell): number[][][] {
  if (cell.dim <= 1) return [cell.faces[0].map((p) => p.slice())];
  const out: number[][][] = [];
  if (cell.dim === 2) {
    const l = cell.faces[0];
    for (let i = 1; i + 1 < l.length; i++) out.push([l[0], l[i], l[i + 1]]);
    return out;
  }
  const o = cell.faces[0][0];
  for (const f of cell.faces) {
    if (f.some((p) => p === o)) continue;
    for (let i = 1; i + 1 < f.length; i++) out.push([o, f[0], f[i], f[i + 1]]);
  }
  return out;
}

/** Half-spaces whose intersection is the cell (equalities appear as opposite pairs). */
export function cellHalfSpaces(cell: ConvexCell): CellHalfSpace[] {
  const pts = cellPoints(cell);
  const d = pts[0].length;
  const out: CellHalfSpace[] = [];
  const both = (n: number[], p: readonly number[]): void => {
    const c = vecDot(n, p);
    out.push({ normal: n, offset: c }, { normal: n.map((x) => -x), offset: -c });
  };
  if (cell.dim === 0) {
    for (let i = 0; i < d; i++)
      both(
        Array.from({ length: d }, (_, j) => (i === j ? 1 : 0)),
        pts[0]
      );
    return out;
  }
  if (cell.dim === 1) {
    const [a, b] = pts;
    const u = vecUnit(vecSub(b ?? a, a));
    if (u === null) return cellHalfSpaces({ dim: 0, faces: [[a]] });
    if (d === 2) both([-u[1], u[0]], a);
    else if (d === 3) for (const w of planeFrame(u)) both(w, a);
    out.push({ normal: u, offset: vecDot(u, b) });
    out.push({ normal: u.map((x) => -x), offset: -vecDot(u, a) });
    return out;
  }
  if (cell.dim === 2) {
    const l = cell.faces[0];
    const nn = loopNormal(l);
    const n = vecUnit(nn);
    if (n === null) return cellHalfSpaces(longestChord(l));
    if (d === 3) both(n, l[0]);
    for (let i = 0; i < l.length; i++) {
      const a = l[i];
      const e = vecSub(l[(i + 1) % l.length], a);
      const m = vecUnit(d === 2 ? [e[1] * n[2], -e[0] * n[2]] : cross3(e, n));
      if (m !== null) out.push({ normal: m, offset: vecDot(m, a) });
    }
    return out;
  }
  for (const f of cell.faces) {
    const n = vecUnit(loopNormal(f));
    if (n === null) continue;
    if (
      out.some(
        (h) => vecDot(h.normal, n) > 1 - 1e-14 && Math.abs(vecDot(n, f[0]) - h.offset) < 1e-13
      )
    )
      continue;
    out.push({ normal: n, offset: Math.max(...f.map((p) => vecDot(n, p))) });
  }
  return out;
}

function longestChord(loop: readonly number[][]): ConvexCell {
  let best: [number[], number[]] = [loop[0], loop[0]];
  let bd = -1;
  for (const a of loop) {
    for (const b of loop) {
      const e = vecSub(a, b);
      const l = vecDot(e, e);
      if (l > bd) {
        bd = l;
        best = [a, b];
      }
    }
  }
  return { dim: 1, faces: [best] };
}

/** Intersection of a cell with a convex set given by half-spaces (closed semantics). */
export function intersectCell(
  cell: ConvexCell,
  hs: readonly CellHalfSpace[],
  tol: number
): ConvexCell | null {
  let cur: ConvexCell | null = cell;
  for (const h of hs) {
    if (cur === null) return null;
    cur = clipCell(cur, h, tol);
  }
  return cur;
}

/** Convex pieces of `cell` minus the convex set given by half-spaces. */
export function subtractCell(
  cell: ConvexCell,
  hs: readonly CellHalfSpace[],
  tol: number
): ConvexCell[] {
  const touched = intersectCell(cell, hs, tol);
  if (touched === null) return [cell];
  const out: ConvexCell[] = [];
  let rest: ConvexCell | null = cell;
  for (const h of hs) {
    if (rest === null) break;
    if (!cellSticksOut(rest, h, tol)) continue;
    const outside = clipCell(rest, { normal: h.normal.map((x) => -x), offset: -h.offset }, tol);
    if (outside !== null) out.push(outside);
    rest = clipCell(rest, h, tol);
  }
  return out;
}

/** Pieces of `a` minus every cell of `b`, dropping pieces with content below `minContent`. */
export function subtractCells(
  a: readonly ConvexCell[],
  b: readonly ConvexCell[],
  tol: number,
  minContent: number
): ConvexCell[] {
  let cur = a.filter((c) => cellContent(c) > minContent || c.dim === 0);
  for (const q of b) {
    if (cur.length === 0) break;
    const hs = cellHalfSpaces(q);
    const box = pointsBox(cellPoints(q));
    const next: ConvexCell[] = [];
    for (const c of cur) {
      if (!boxesMeet(pointsBox(cellPoints(c)), box, tol)) {
        next.push(c);
        continue;
      }
      for (const r of subtractCell(c, hs, tol)) {
        if (r.dim === 0 || cellContent(r) > minContent) next.push(r);
      }
    }
    cur = next;
  }
  return cur;
}

/** Whether two boxes meet up to `tol`. */
export function boxesMeet(
  a: { min: readonly number[]; max: readonly number[] },
  b: { min: readonly number[]; max: readonly number[] },
  tol: number
): boolean {
  return a.min.every((lo, i) => lo <= b.max[i] + tol && b.min[i] <= a.max[i] + tol);
}

/** Pairwise intersections of two lists of cells with content above `minContent`. */
export function intersectCells(
  a: readonly ConvexCell[],
  b: readonly ConvexCell[],
  tol: number,
  minContent: number
): ConvexCell[] {
  const out: ConvexCell[] = [];
  const bs = b.map((q) => ({ hs: cellHalfSpaces(q), box: pointsBox(cellPoints(q)) }));
  for (const p of a) {
    const pb = pointsBox(cellPoints(p));
    for (const q of bs) {
      if (!boxesMeet(pb, q.box, tol)) continue;
      const r = intersectCell(p, q.hs, tol);
      if (r !== null && (r.dim === 0 || cellContent(r) > minContent)) out.push(r);
    }
  }
  return out;
}

/** Axis-aligned box as a convex cell in 1-D, 2-D or 3-D. */
export function boxCell(min: readonly number[], max: readonly number[]): ConvexCell {
  const d = min.length;
  if (d === 1) return { dim: 1, faces: [[[min[0]], [max[0]]]] };
  if (d === 2) {
    return {
      dim: 2,
      faces: [
        [
          [min[0], min[1]],
          [max[0], min[1]],
          [max[0], max[1]],
          [min[0], max[1]],
        ],
      ],
    };
  }
  const v = Array.from({ length: 8 }, (_, i) =>
    [0, 1, 2].map((k) => (((i >> k) & 1) === 1 ? max[k] : min[k]))
  );
  const f = [
    [0, 2, 3, 1],
    [4, 5, 7, 6],
    [0, 1, 5, 4],
    [2, 6, 7, 3],
    [0, 4, 6, 2],
    [1, 3, 7, 5],
  ];
  return { dim: 3, faces: f.map((l) => l.map((i) => v[i])) };
}

interface BspFacet {
  plane: CellHalfSpace;
  cell: ConvexCell;
}

/**
 * Binary space partition of a solid in 1-D..3-D into convex cells with disjoint
 * interiors.
 *
 * @param facets - Closed boundary: outward oriented simplices (points in 1-D come
 *   with their outward sign in `normals`), edges in 2-D, triangles in 3-D.
 */
export function decomposeSolid(
  facets: readonly (readonly number[][])[],
  tol: number
): ConvexCell[] {
  if (facets.length === 0) return [];
  const d = facets[0][0].length;
  const list: BspFacet[] = [];
  for (const f of facets) {
    let n: number[] | null;
    if (d === 2) n = vecUnit([f[1][1] - f[0][1], f[0][0] - f[1][0]]);
    else n = vecUnit(loopNormal(f));
    if (n === null) continue;
    list.push({
      plane: { normal: n, offset: vecDot(n, f[0]) },
      cell: { dim: d === 2 ? 1 : 2, faces: [f.map((p) => p)] },
    });
  }
  const box = pointsBox(facets.flat());
  const pad = Math.max(...box.max.map((x, i) => x - box.min[i])) * 0.05 + 100 * tol;
  const root = boxCell(
    box.min.map((x) => x - pad),
    box.max.map((x) => x + pad)
  );
  const out: ConvexCell[] = [];
  const stack: { cell: ConvexCell; facets: BspFacet[] }[] = [{ cell: root, facets: list }];
  while (stack.length > 0) {
    const { cell, facets: fs } = stack.pop() as { cell: ConvexCell; facets: BspFacet[] };
    const pick = choosePlane(fs, tol);
    const h = fs[pick].plane;
    const flip: CellHalfSpace = { normal: h.normal.map((x) => -x), offset: -h.offset };
    const back: BspFacet[] = [];
    const front: BspFacet[] = [];
    for (const f of fs) {
      const side = facetSide(f, h, tol);
      if (side === 0) continue;
      if (side === -1) back.push(f);
      else if (side === 1) front.push(f);
      else {
        const b = clipCell(f.cell, h, tol);
        const a = clipCell(f.cell, flip, tol);
        if (b !== null) back.push({ plane: f.plane, cell: b });
        if (a !== null) front.push({ plane: f.plane, cell: a });
      }
    }
    const inner = clipCell(cell, h, tol);
    const outer = clipCell(cell, flip, tol);
    if (inner !== null && cellSticksOut(cell, flip, tol)) {
      if (back.length === 0) out.push(inner);
      else stack.push({ cell: inner, facets: back });
    }
    if (outer !== null && front.length > 0) stack.push({ cell: outer, facets: front });
  }
  return out;
}

/** `-1` behind, `1` in front, `0` on the plane, `2` crossing. */
function facetSide(f: BspFacet, h: CellHalfSpace, tol: number): -1 | 0 | 1 | 2 {
  let neg = false;
  let pos = false;
  for (const p of f.cell.faces[0]) {
    const s = vecDot(h.normal, p) - h.offset;
    if (s > tol) pos = true;
    else if (s < -tol) neg = true;
  }
  return neg && pos ? 2 : neg ? -1 : pos ? 1 : 0;
}

function choosePlane(fs: readonly BspFacet[], tol: number): number {
  let best = 0;
  let bestScore = Infinity;
  const stride = Math.max(1, Math.floor(fs.length / 24));
  for (let i = 0; i < fs.length; i += stride) {
    let split = 0;
    let bal = 0;
    for (const f of fs) {
      const s = facetSide(f, fs[i].plane, tol);
      if (s === 2) split++;
      else bal += s;
    }
    const score = 4 * split + 0.25 * Math.abs(bal);
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}

/**
 * Oriented boundary simplices of a list of 2-D or 3-D cells with disjoint interiors.
 * Shared walls cancel even when the cells are not face-to-face.
 */
export function boundaryOfCells(
  cells: readonly ConvexCell[],
  tol: number,
  minContent: number
): number[][][] {
  interface Wall {
    n: number[];
    c: number;
    cell: ConvexCell;
    box: { min: number[]; max: number[] };
    owner: number;
  }
  const walls: Wall[] = [];
  cells.forEach((cell, owner) => {
    const loops: number[][][] =
      cell.dim === 3 ? cell.faces : cell.faces[0].map((p, i, l) => [p, l[(i + 1) % l.length]]);
    const sign = cell.dim === 2 && loopNormal(cell.faces[0])[2] < 0 ? -1 : 1;
    for (const l of loops) {
      const oriented = sign < 0 ? [l[1], l[0]] : l;
      const n =
        cell.dim === 3
          ? vecUnit(loopNormal(oriented))
          : vecUnit([oriented[1][1] - oriented[0][1], oriented[0][0] - oriented[1][0]]);
      if (n === null) continue;
      walls.push({
        n,
        c: vecDot(n, oriented[0]),
        cell: { dim: cell.dim === 3 ? 2 : 1, faces: [oriented] },
        box: pointsBox(oriented),
        owner,
      });
    }
  });
  const out: number[][][] = [];
  for (const w of walls) {
    let pieces: ConvexCell[] = [w.cell];
    for (const q of walls) {
      if (pieces.length === 0) break;
      if (q.owner === w.owner || vecDot(q.n, w.n) > -1 + 1e-9) continue;
      if (Math.abs(q.c + w.c) > 10 * tol || !boxesMeet(w.box, q.box, tol)) continue;
      pieces = subtractCells(pieces, [q.cell], 10 * tol, minContent);
    }
    for (const p of pieces) {
      if (cellContent(p) > minContent) out.push(...cellSimplices(p));
    }
  }
  return out;
}
