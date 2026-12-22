/**
 * General 2-D polygon-with-holes boolean engine (union, intersection,
 * difference/subtract, xor, and self-intersection simplification) via exact
 * planar straight-line graph (PSLG) subdivision and half-edge minimal-face
 * arrangement classification.
 *
 * Handles arbitrary non-convex polygons, holes, disjoint regions, nested
 * islands, shared/collinear edges, and pinch vertices.
 *
 * @packageDocumentation
 */

/** A closed 2-D polygonal ring (list of `[x, y]` vertices without repeating the first vertex). */
export type Ring2D = [number, number][];

/** Supported planar polygon boolean operations. */
export type PolygonBooleanOp = 'union' | 'intersect' | 'subtract' | 'xor';

/** Result of a point-in-polygon query with explicit boundary flag. */
export interface PointInPolygonStatus {
  /** `true` when the point lies strictly inside or on the boundary. */
  inPolygon: boolean;
  /** `true` when the point lies on an edge or vertex of the polygon. */
  onBoundary: boolean;
}

const EPS = 1e-10;
const SNAP_EPS = 1e-9;
const AREA_EPS = 1e-12;

/**
 * Signed shoelace area of a 2-D ring: positive for CCW, negative for CW.
 *
 * @param ring - Closed polygon vertices.
 * @returns Signed area.
 */
export function signedRingArea(ring: readonly (readonly number[])[]): number {
  if (!Array.isArray(ring)) {
    throw new TypeError('signedRingArea: expected an array of 2-D vertices');
  }
  const n = ring.length;
  if (n < 3) return 0;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % n]!;
    sum += a[0]! * b[1]! - b[0]! * a[1]!;
  }
  return sum / 2;
}

/**
 * Closed perimeter length of a 2-D ring.
 *
 * @param ring - Closed polygon vertices.
 * @returns Non-negative perimeter length.
 */
export function ringPerimeter(ring: readonly (readonly number[])[]): number {
  if (!Array.isArray(ring)) {
    throw new TypeError('ringPerimeter: expected an array of 2-D vertices');
  }
  const n = ring.length;
  if (n < 2) return 0;
  let p = 0;
  for (let i = 0; i < n; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % n]!;
    p += Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!);
  }
  return p;
}

/**
 * Area-weighted centroid `[cx, cy]` of a simple 2-D ring.
 *
 * @param ring - Closed polygon vertices.
 * @returns Centroid `[cx, cy]`.
 */
export function ringCentroid(ring: readonly (readonly number[])[]): [number, number] {
  if (!Array.isArray(ring)) {
    throw new TypeError('ringCentroid: expected an array of 2-D vertices');
  }
  const n = ring.length;
  if (n === 0) return [NaN, NaN];
  let a2 = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < n; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % n]!;
    const cross = a[0]! * b[1]! - b[0]! * a[1]!;
    a2 += cross;
    cx += (a[0]! + b[0]!) * cross;
    cy += (a[1]! + b[1]!) * cross;
  }
  if (Math.abs(a2) <= AREA_EPS) {
    let sx = 0;
    let sy = 0;
    for (const p of ring) {
      sx += p[0]!;
      sy += p[1]!;
    }
    return [sx / n, sy / n];
  }
  return [cx / (3 * a2), cy / (3 * a2)];
}

/**
 * Tests whether `(px, py)` lies on the closed line segment `(ax, ay)-(bx, by)`
 * within tolerance `tol`.
 */
export function pointOnSegment2D(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  tol = 1e-11
): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= tol * tol) {
    return Math.hypot(px - ax, py - ay) <= tol;
  }
  const t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  if (t < -tol || t > 1 + tol) return false;
  const tc = Math.max(0, Math.min(1, t));
  const projX = ax + tc * dx;
  const projY = ay + tc * dy;
  return Math.hypot(px - projX, py - projY) <= tol;
}

/**
 * Exact distance from point `(px, py)` to the closed line segment `(ax, ay)-(bx, by)`.
 */
export function pointToSegmentDist2D(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/**
 * Tests whether `(px, py)` lies inside or on the boundary of a collection of
 * closed rings using even-odd parity and exact boundary distance.
 *
 * @param px - Query x-coordinate.
 * @param py - Query y-coordinate.
 * @param rings - Collection of closed polygon rings.
 * @param tol - Boundary snap tolerance.
 * @returns `{ inPolygon, onBoundary }`.
 */
export function pointInRingsStatus(
  px: number,
  py: number,
  rings: readonly (readonly (readonly number[])[])[],
  tol = 1e-11
): PointInPolygonStatus {
  if (!Array.isArray(rings)) {
    throw new TypeError('pointInRingsStatus: expected an array of polygon rings');
  }
  if (!Number.isFinite(px) || !Number.isFinite(py)) {
    return { inPolygon: false, onBoundary: false };
  }
  let inside = false;
  for (const ring of rings) {
    const n = ring.length;
    if (n < 2) continue;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const a = ring[j]!;
      const b = ring[i]!;
      const ax = a[0]!;
      const ay = a[1]!;
      const bx = b[0]!;
      const by = b[1]!;
      if (pointOnSegment2D(px, py, ax, ay, bx, by, tol)) {
        return { inPolygon: true, onBoundary: true };
      }
      if (ay > py !== by > py) {
        const xCross = ax + ((py - ay) * (bx - ax)) / (by - ay);
        if (px < xCross) inside = !inside;
      }
    }
  }
  return { inPolygon: inside, onBoundary: false };
}

/**
 * Removes consecutive duplicate vertices and collinear intermediate vertices
 * from a closed 2-D ring.
 */
export function cleanRing2D(ring: readonly (readonly number[])[], tol = 1e-10): Ring2D {
  if (!Array.isArray(ring)) {
    throw new TypeError('cleanRing2D: expected an array of 2-D vertices');
  }
  // Remove consecutive duplicates first.
  const dedup: Ring2D = [];
  for (const p of ring) {
    const x = p[0]!;
    const y = p[1]!;
    if (dedup.length === 0) {
      dedup.push([x, y]);
    } else {
      const prev = dedup[dedup.length - 1]!;
      if (Math.hypot(x - prev[0], y - prev[1]) > tol) {
        dedup.push([x, y]);
      }
    }
  }
  while (dedup.length > 1) {
    const first = dedup[0]!;
    const last = dedup[dedup.length - 1]!;
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) <= tol) dedup.pop();
    else break;
  }
  if (dedup.length < 3) return [];

  // Iteratively drop collinear middle vertices.
  let pts = dedup;
  let changed = true;
  while (changed && pts.length >= 3) {
    changed = false;
    const next: Ring2D = [];
    const m = pts.length;
    for (let i = 0; i < m; i++) {
      const prev = pts[(i + m - 1) % m]!;
      const cur = pts[i]!;
      const nxt = pts[(i + 1) % m]!;
      const ux = cur[0] - prev[0];
      const uy = cur[1] - prev[1];
      const vx = nxt[0] - cur[0];
      const vy = nxt[1] - cur[1];
      const lenU = Math.hypot(ux, uy);
      const lenV = Math.hypot(vx, vy);
      if (lenU <= tol || lenV <= tol) {
        changed = true;
        continue;
      }
      const cross = Math.abs(ux * vy - uy * vx);
      const dot = ux * vx + uy * vy;
      // Collinear and continuing forward (or 180-degree spike backtrack).
      if (cross <= tol * Math.max(lenU * lenV, 1) && dot > 0) {
        changed = true;
        continue;
      }
      // Remove zero-area backtrack spike (prev == nxt).
      if (Math.hypot(nxt[0] - prev[0], nxt[1] - prev[1]) <= tol) {
        changed = true;
        continue;
      }
      next.push(cur);
    }
    pts = next;
  }
  return pts.length >= 3 && Math.abs(signedRingArea(pts)) > AREA_EPS ? pts : [];
}

interface Segment2D {
  ax: number;
  ay: number;
  bx: number;
  by: number;
}

/**
 * Records all intersection/overlap split parameters `t in (0, 1)` between
 * segments `s1` and `s2`.
 */
function intersectSegmentParams(
  s1: Segment2D,
  s2: Segment2D,
  t1Out: number[],
  t2Out: number[]
): void {
  const minX1 = Math.min(s1.ax, s1.bx) - EPS;
  const maxX1 = Math.max(s1.ax, s1.bx) + EPS;
  const minY1 = Math.min(s1.ay, s1.by) - EPS;
  const maxY1 = Math.max(s1.ay, s1.by) + EPS;
  const minX2 = Math.min(s2.ax, s2.bx) - EPS;
  const maxX2 = Math.max(s2.ax, s2.bx) + EPS;
  const minY2 = Math.min(s2.ay, s2.by) - EPS;
  const maxY2 = Math.max(s2.ay, s2.by) + EPS;
  if (maxX1 < minX2 || maxX2 < minX1 || maxY1 < minY2 || maxY2 < minY1) return;

  const rX = s1.bx - s1.ax;
  const rY = s1.by - s1.ay;
  const qX = s2.bx - s2.ax;
  const qY = s2.by - s2.ay;
  const denom = rX * qY - rY * qX;
  const dpX = s2.ax - s1.ax;
  const dpY = s2.ay - s1.ay;

  const rLen = Math.hypot(rX, rY);
  const qLen = Math.hypot(qX, qY);
  if (rLen <= EPS || qLen <= EPS) return;

  if (Math.abs(denom) > 1e-12 * rLen * qLen) {
    const t = (dpX * qY - dpY * qX) / denom;
    const u = (dpX * rY - dpY * rX) / denom;
    if (t >= -EPS && t <= 1 + EPS && u >= -EPS && u <= 1 + EPS) {
      if (t > EPS && t < 1 - EPS) t1Out.push(t);
      if (u > EPS && u < 1 - EPS) t2Out.push(u);
    }
    return;
  }

  // Parallel / collinear check: distance from s2.a to line of s1.
  const perpDist = Math.abs(dpX * rY - dpY * rX) / rLen;
  if (perpDist > SNAP_EPS) return;

  // Project endpoints of s2 onto s1 and vice versa.
  const rLenSq = rX * rX + rY * rY;
  const t2a = ((s2.ax - s1.ax) * rX + (s2.ay - s1.ay) * rY) / rLenSq;
  const t2b = ((s2.bx - s1.ax) * rX + (s2.by - s1.ay) * rY) / rLenSq;
  if (t2a > EPS && t2a < 1 - EPS) t1Out.push(t2a);
  if (t2b > EPS && t2b < 1 - EPS) t1Out.push(t2b);

  const qLenSq = qX * qX + qY * qY;
  const u1a = ((s1.ax - s2.ax) * qX + (s1.ay - s2.ay) * qY) / qLenSq;
  const u1b = ((s1.bx - s2.ax) * qX + (s1.by - s2.ay) * qY) / qLenSq;
  if (u1a > EPS && u1a < 1 - EPS) t2Out.push(u1a);
  if (u1b > EPS && u1b < 1 - EPS) t2Out.push(u1b);
}

/**
 * Ray `(ox, oy) + t * (dx, dy)` (`t > 0`) intersection distance against segment
 * `(ax, ay)-(bx, by)`. Returns `Infinity` if no strict forward hit.
 */
function raySegmentHitT(
  ox: number,
  oy: number,
  dx: number,
  dy: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const sx = bx - ax;
  const sy = by - ay;
  const denom = dx * sy - dy * sx;
  const qpx = ax - ox;
  const qpy = ay - oy;
  const sLen = Math.hypot(sx, sy);
  if (sLen <= 1e-14) return Infinity;
  if (Math.abs(denom) <= 1e-13 * sLen) {
    // Ray parallel to segment: check if segment lies on the ray.
    const perp = Math.abs(qpx * dy - qpy * dx);
    if (perp > 1e-11) return Infinity;
    const tA = qpx * dx + qpy * dy;
    const tB = (bx - ox) * dx + (by - oy) * dy;
    let best = Infinity;
    if (tA > 1e-11 && tA < best) best = tA;
    if (tB > 1e-11 && tB < best) best = tB;
    return best;
  }
  const t = (qpx * sy - qpy * sx) / denom;
  const u = (qpx * dy - qpy * dx) / denom;
  if (t > 1e-11 && u >= -1e-11 && u <= 1 + 1e-11) {
    return t;
  }
  return Infinity;
}

/**
 * Checks whether a single ring has any non-adjacent edge intersections.
 */
export function ringSelfIntersects(ring: readonly (readonly number[])[]): boolean {
  const n = ring.length;
  if (n < 4) return false;
  for (let i = 0; i < n; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % n]!;
    const s1: Segment2D = { ax: a[0]!, ay: a[1]!, bx: b[0]!, by: b[1]! };
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const c = ring[j]!;
      const d = ring[(j + 1) % n]!;
      const s2: Segment2D = { ax: c[0]!, ay: c[1]!, bx: d[0]!, by: d[1]! };
      const t1: number[] = [];
      const t2: number[] = [];
      intersectSegmentParams(s1, s2, t1, t2);
      if (t1.length > 0 || t2.length > 0) return true;
      // Also check endpoint-on-endpoint coincidence of non-adjacent edges.
      if (
        pointOnSegment2D(c[0]!, c[1]!, a[0]!, a[1]!, b[0]!, b[1]!, SNAP_EPS) ||
        pointOnSegment2D(d[0]!, d[1]!, a[0]!, a[1]!, b[0]!, b[1]!, SNAP_EPS) ||
        pointOnSegment2D(a[0]!, a[1]!, c[0]!, c[1]!, d[0]!, d[1]!, SNAP_EPS) ||
        pointOnSegment2D(b[0]!, b[1]!, c[0]!, c[1]!, d[0]!, d[1]!, SNAP_EPS)
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Executes a general 2-D polygon boolean operation (`'union'`, `'intersect'`,
 * `'subtract'`, `'xor'`) on two ring collections (arbitrary non-convex polygons
 * with holes and disjoint regions).
 *
 * Returns canonical simple rings where solid outer boundaries are oriented CCW
 * (positive signed area) and hole boundaries are oriented CW (negative signed area).
 *
 * @param ringsA - Rings of polygon A.
 * @param ringsB - Rings of polygon B.
 * @param op - Boolean operation (`'union' | 'intersect' | 'subtract' | 'xor'`).
 * @returns Canonical simplified rings (outer CCW, holes CW).
 */
export function booleanPolygonOp(
  ringsA: readonly (readonly (readonly number[])[])[],
  ringsB: readonly (readonly (readonly number[])[])[],
  op: PolygonBooleanOp
): Ring2D[] {
  if (!Array.isArray(ringsA) || !Array.isArray(ringsB)) {
    throw new TypeError('booleanPolygonOp: expected arrays of polygon rings');
  }
  const validA = ringsA.filter((r) => r.length >= 3);
  const validB = ringsB.filter((r) => r.length >= 3);

  if (validA.length === 0 && validB.length === 0) return [];
  if (op === 'intersect' && (validA.length === 0 || validB.length === 0)) return [];
  if (op === 'subtract' && validA.length === 0) return [];

  // 1. Collect all segments from A and B.
  const segs: Segment2D[] = [];
  const pushRingSegs = (rings: readonly (readonly (readonly number[])[])[]): void => {
    for (const r of rings) {
      const m = r.length;
      for (let i = 0; i < m; i++) {
        const a = r[i]!;
        const b = r[(i + 1) % m]!;
        if (Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!) > SNAP_EPS) {
          segs.push({ ax: a[0]!, ay: a[1]!, bx: b[0]!, by: b[1]! });
        }
      }
    }
  };
  pushRingSegs(validA);
  pushRingSegs(validB);
  if (segs.length === 0) return [];

  // 2. Pairwise segment intersection splitting.
  const splits: number[][] = Array.from({ length: segs.length }, () => [0, 1]);
  for (let i = 0; i < segs.length; i++) {
    for (let j = i + 1; j < segs.length; j++) {
      intersectSegmentParams(segs[i]!, segs[j]!, splits[i]!, splits[j]!);
    }
  }

  // 3. Snap & weld vertices into unique vertex indices.
  const verts: [number, number][] = [];
  const weldVertex = (x: number, y: number): number => {
    for (let i = 0; i < verts.length; i++) {
      const v = verts[i]!;
      if (Math.abs(v[0] - x) <= SNAP_EPS && Math.abs(v[1] - y) <= SNAP_EPS) {
        if (Math.hypot(v[0] - x, v[1] - y) <= SNAP_EPS) return i;
      }
    }
    verts.push([x, y]);
    return verts.length - 1;
  };

  // Deduplicate undirected atomic segments.
  const edgeSet = new Map<string, [number, number]>();
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i]!;
    const ts = splits[i]!.sort((a, b) => a - b);
    const dedupTs: number[] = [ts[0]!];
    for (let k = 1; k < ts.length; k++) {
      if (ts[k]! - dedupTs[dedupTs.length - 1]! > 1e-10) {
        dedupTs.push(ts[k]!);
      }
    }
    for (let k = 0; k + 1 < dedupTs.length; k++) {
      const t0 = dedupTs[k]!;
      const t1 = dedupTs[k + 1]!;
      const u = weldVertex(s.ax + t0 * (s.bx - s.ax), s.ay + t0 * (s.by - s.ay));
      const v = weldVertex(s.ax + t1 * (s.bx - s.ax), s.ay + t1 * (s.by - s.ay));
      if (u === v) continue;
      const lo = Math.min(u, v);
      const hi = Math.max(u, v);
      const key = `${lo},${hi}`;
      if (!edgeSet.has(key)) edgeSet.set(key, [lo, hi]);
    }
  }

  const atomicEdges = Array.from(edgeSet.values());
  if (atomicEdges.length === 0) return [];

  // 4. Build directed half-edges and sort outgoing half-edges CCW at each vertex.
  interface HalfEdge {
    id: number;
    from: number;
    to: number;
    twin: number;
    angle: number;
    face: number;
  }
  const halfEdges: HalfEdge[] = [];
  const outgoing: number[][] = Array.from({ length: verts.length }, () => []);

  for (const [u, v] of atomicEdges) {
    const pu = verts[u]!;
    const pv = verts[v]!;
    const id1 = halfEdges.length;
    const id2 = id1 + 1;
    halfEdges.push({
      id: id1,
      from: u,
      to: v,
      twin: id2,
      angle: Math.atan2(pv[1] - pu[1], pv[0] - pu[0]),
      face: -1,
    });
    halfEdges.push({
      id: id2,
      from: v,
      to: u,
      twin: id1,
      angle: Math.atan2(pu[1] - pv[1], pu[0] - pv[0]),
      face: -1,
    });
    outgoing[u]!.push(id1);
    outgoing[v]!.push(id2);
  }

  for (const list of outgoing) {
    list.sort((a, b) => halfEdges[a]!.angle - halfEdges[b]!.angle);
  }

  // Build next-edge pointer for minimal face cycles: at vertex v = e.to, take the
  // outgoing half-edge immediately clockwise (previous in CCW order) from e.twin.
  const nextEdge = new Array<number>(halfEdges.length);
  for (let eId = 0; eId < halfEdges.length; eId++) {
    const e = halfEdges[eId]!;
    const vList = outgoing[e.to]!;
    const idx = vList.indexOf(e.twin);
    const prevIdx = (idx + vList.length - 1) % vList.length;
    nextEdge[eId] = vList[prevIdx]!;
  }

  // 5. Trace all half-edge face cycles.
  const faces: number[][] = [];
  for (let eId = 0; eId < halfEdges.length; eId++) {
    if (halfEdges[eId]!.face !== -1) continue;
    const faceId = faces.length;
    const cycle: number[] = [];
    let cur = eId;
    while (halfEdges[cur]!.face === -1) {
      halfEdges[cur]!.face = faceId;
      cycle.push(cur);
      cur = nextEdge[cur]!;
    }
    faces.push(cycle);
  }

  // 6. Classify each face using an exact guaranteed interior probe point
  //    (midpoint of an edge shifted inward along left normal by half the distance
  //    to the first arrangement segment hit along that normal ray).
  const keepFace = new Array<boolean>(faces.length).fill(false);

  const evalOp = (inA: boolean, inB: boolean): boolean => {
    switch (op) {
      case 'union':
        return inA || inB;
      case 'intersect':
        return inA && inB;
      case 'subtract':
        return inA && !inB;
      case 'xor':
        return inA !== inB;
    }
  };

  for (let fId = 0; fId < faces.length; fId++) {
    const cycle = faces[fId]!;
    let bestT = Infinity;
    let bestMx = 0;
    let bestMy = 0;
    let bestNx = 0;
    let bestNy = 0;

    // Pick the edge whose inward left normal ray hits another arrangement segment
    // at a finite distance > 0 (preferring a well-conditioned hit distance).
    for (const eId of cycle) {
      const he = halfEdges[eId]!;
      const p0 = verts[he.from]!;
      const p1 = verts[he.to]!;
      const dx = p1[0] - p0[0];
      const dy = p1[1] - p0[1];
      const len = Math.hypot(dx, dy);
      if (len <= SNAP_EPS) continue;
      const mx = (p0[0] + p1[0]) / 2;
      const my = (p0[1] + p1[1]) / 2;
      // Left unit normal points into the face on the left of he.
      const nx = -dy / len;
      const ny = dx / len;

      let minHit = Infinity;
      for (const [eu, ev] of atomicEdges) {
        if ((eu === he.from && ev === he.to) || (eu === he.to && ev === he.from)) continue;
        const a = verts[eu]!;
        const b = verts[ev]!;
        const tHit = raySegmentHitT(mx, my, nx, ny, a[0], a[1], b[0], b[1]);
        if (tHit < minHit) minHit = tHit;
      }
      if (Number.isFinite(minHit) && minHit > 1e-11) {
        if (!Number.isFinite(bestT) || minHit > bestT) {
          bestT = minHit;
          bestMx = mx;
          bestMy = my;
          bestNx = nx;
          bestNy = ny;
        }
      }
    }

    if (!Number.isFinite(bestT)) {
      // Unbounded outer exterior face: outside both A and B.
      keepFace[fId] = false;
      continue;
    }

    const step = bestT * 0.5;
    const probeX = bestMx + step * bestNx;
    const probeY = bestMy + step * bestNy;
    const inA = validA.length > 0 && pointInRingsStatus(probeX, probeY, validA, 1e-13).inPolygon;
    const inB = validB.length > 0 && pointInRingsStatus(probeX, probeY, validB, 1e-13).inPolygon;
    keepFace[fId] = evalOp(inA, inB);
  }

  // 7. Keep boundary half-edges whose own face is kept and twin's face is NOT kept.
  const keptSet = new Set<number>();
  const keptOut: number[][] = Array.from({ length: verts.length }, () => []);
  for (let eId = 0; eId < halfEdges.length; eId++) {
    const he = halfEdges[eId]!;
    if (keepFace[he.face] && !keepFace[halfEdges[he.twin]!.face]) {
      keptSet.add(eId);
      keptOut[he.from]!.push(eId);
    }
  }
  if (keptSet.size === 0) return [];

  // 8. Stitch kept half-edges into simple loops. At pinch vertices (out-degree > 1),
  //    choose the unused outgoing kept half-edge with the smallest positive
  //    clockwise turn from the reverse incoming direction (keeps interior on the left).
  const used = new Set<number>();
  const rawLoops: Ring2D[] = [];

  for (const startId of keptSet) {
    if (used.has(startId)) continue;
    const loop: Ring2D = [];
    let curId = startId;
    while (!used.has(curId)) {
      used.add(curId);
      const he = halfEdges[curId]!;
      loop.push([verts[he.from]![0], verts[he.from]![1]]);
      const candidates = keptOut[he.to]!.filter((cid) => !used.has(cid));
      if (candidates.length === 0) break;
      if (candidates.length === 1) {
        curId = candidates[0]!;
        continue;
      }
      // Reverse angle of incoming edge: angle from he.to back to he.from.
      const backAngle = halfEdges[he.twin]!.angle;
      let bestCand = candidates[0]!;
      let bestCw = Infinity;
      for (const cid of candidates) {
        const outAngle = halfEdges[cid]!.angle;
        let cw = (backAngle - outAngle) % (2 * Math.PI);
        if (cw <= 0) cw += 2 * Math.PI;
        if (cw < bestCw) {
          bestCw = cw;
          bestCand = cid;
        }
      }
      curId = bestCand;
    }
    const cleaned = cleanRing2D(loop, SNAP_EPS);
    if (cleaned.length >= 3) rawLoops.push(cleaned);
  }

  return rawLoops;
}
