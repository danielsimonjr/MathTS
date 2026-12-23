/**
 * Boolean combination of 2-D regions with line, circle and ellipse boundaries.
 *
 * The boundary curves of the operands are split where they meet. A curve is kept
 * where the class of the points on its two sides differs, and the kept curves are
 * traced into faces. All curves stay exact.
 *
 * @packageDocumentation
 */

import {
  curveIntersectionParams,
  curvesToDL,
  evalAtomicCurve,
  splitAtomicCurve,
  type AtomicEdge,
} from './csg.js';
import type { PDEGeometry } from './geometry-base.js';

/** Boundary curve with the label of the region on each side (`0` outside). */
export interface PlanarBoundaryCurve {
  /** The curve; its left side is on the left of the direction of travel. */
  readonly edge: AtomicEdge;
  /** Label on the left. */
  readonly left: number;
  /** Label on the right. */
  readonly right: number;
}

/** Result of {@link combinePlanarRegions}. */
export interface PlanarCombination {
  /** Decomposed geometry matrix; empty when the result is empty. */
  readonly dl: number[][];
  /** Class of each face, in the order of the face IDs `1, 2, ...`. */
  readonly classes: string[];
}

const TURN = 2 * Math.PI;

/** Boundary curves of a 2-D geometry, labelled with its face IDs. */
export function planarCurvesOf(gm: PDEGeometry): PlanarBoundaryCurve[] {
  return gm.Edges.map((e) => {
    const [x1, y1] = gm.Vertices[e.startVertex - 1];
    const [x2, y2] = gm.Vertices[e.endVertex - 1];
    const sides = { left: e.leftFace, right: e.rightFace };
    if (e.curveType === 'line' || !e.center || !e.radius) {
      return { edge: { type: 2, x1, y1, x2, y2 }, ...sides };
    }
    const [xc, yc] = e.center;
    const r = e.radius;
    const isEllipse = e.curveType === 'ellipse';
    const rb = isEllipse ? (e.radiusB ?? r) : r;
    const rot = isEllipse ? (e.rotation ?? 0) : 0;
    const angleOf = (x: number, y: number): number => {
      const dx = x - xc;
      const dy = y - yc;
      return Math.atan2(
        (dy * Math.cos(rot) - dx * Math.sin(rot)) / rb,
        (dx * Math.cos(rot) + dy * Math.sin(rot)) / r
      );
    };
    const tStart = angleOf(x1, y1);
    let tEnd = angleOf(x2, y2);
    if (tEnd <= tStart + 1e-10) tEnd += TURN;
    const arc = { x1, y1, x2, y2, xc, yc, r, tStart, tEnd };
    return {
      edge: isEllipse ? { type: 4, ...arc, rb, rot } : { type: 1, ...arc },
      ...sides,
    };
  });
}

/** Boundary segments of a polygon with holes, labelled `label` inside. */
export function planarCurvesOfPolygon(
  polygon: ReadonlyArray<readonly [number, number]>,
  holes: ReadonlyArray<ReadonlyArray<readonly [number, number]>> | undefined,
  label: number
): PlanarBoundaryCurve[] {
  const curves: PlanarBoundaryCurve[] = [];
  for (const [index, loop] of [polygon, ...(holes ?? [])].entries()) {
    let area = 0;
    for (let i = 0; i < loop.length; i++) {
      const [x1, y1] = loop[i];
      const [x2, y2] = loop[(i + 1) % loop.length];
      area += x1 * y2 - x2 * y1;
    }
    const insideLeft = area > 0 === (index === 0);
    for (let i = 0; i < loop.length; i++) {
      const [x1, y1] = loop[i];
      const [x2, y2] = loop[(i + 1) % loop.length];
      curves.push({
        edge: { type: 2, x1, y1, x2, y2 },
        left: insideLeft ? label : 0,
        right: insideLeft ? 0 : label,
      });
    }
  }
  return curves;
}

// The ray direction is not aligned with any usual edge, so it meets no vertex.
const RAY_X = /* @__PURE__ */ Math.cos(0.7390851332151607);
const RAY_Y = /* @__PURE__ */ Math.sin(0.7390851332151607);

/** Number of times the ray from `(x, y)` crosses a curve. */
function rayCrossings(edge: AtomicEdge, x: number, y: number): number {
  const along = (px: number, py: number): number => (px - x) * RAY_X + (py - y) * RAY_Y;
  const across = (px: number, py: number): number => (py - y) * RAY_X - (px - x) * RAY_Y;
  if (edge.type === 2) {
    const w1 = across(edge.x1, edge.y1);
    const w2 = across(edge.x2, edge.y2);
    if (w1 > 0 === w2 > 0) return 0;
    const u1 = along(edge.x1, edge.y1);
    const u2 = along(edge.x2, edge.y2);
    return u1 + ((u2 - u1) * w1) / (w1 - w2) > 0 ? 1 : 0;
  }
  const { xc = 0, yc = 0, r = 1, rb = r, rot = 0, tStart = 0, tEnd = TURN } = edge;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  // across(point(t)) = w0 + A cos t + B sin t
  const w0 = across(xc, yc);
  const A = r * (sinR * RAY_X - cosR * RAY_Y);
  const B = rb * (cosR * RAY_X + sinR * RAY_Y);
  const amplitude = Math.hypot(A, B);
  if (Math.abs(w0) >= amplitude) return 0;
  const phase = Math.atan2(B, A);
  const half = Math.acos(-w0 / amplitude);
  let count = 0;
  for (const t of [phase + half, phase - half]) {
    const offset = (((t - tStart) % TURN) + TURN) % TURN;
    if (offset >= tEnd - tStart) continue;
    const px = xc + r * Math.cos(t) * cosR - rb * Math.sin(t) * sinR;
    const py = yc + r * Math.cos(t) * sinR + rb * Math.sin(t) * cosR;
    if (along(px, py) > 0) count++;
  }
  return count;
}

/** Label of the region that contains a point (`0` outside); the smallest label wins. */
export function planarLabelAt(
  curves: readonly PlanarBoundaryCurve[],
  x: number,
  y: number
): number {
  const parity = new Map<number, boolean>();
  for (const { edge, left, right } of curves) {
    if (rayCrossings(edge, x, y) % 2 === 0) continue;
    for (const label of [left, right]) {
      if (label > 0) parity.set(label, !(parity.get(label) ?? false));
    }
  }
  const inside = [...parity].filter(([, odd]) => odd).map(([label]) => label);
  return inside.length > 0 ? Math.min(...inside) : 0;
}

/** Curve that is kept, with the classes of its two sides. */
interface KeptCurve {
  edge: AtomicEdge;
  classes: [left: string | null, right: string | null];
}

/** Directed use of a kept curve, with its face on the left. */
interface HalfEdge {
  curve: number;
  /** `0`: along the curve; `1`: against it. */
  side: 0 | 1;
  from: number;
  to: number;
  /** Direction at the start and curvature to the left, for the order around a vertex. */
  angle: number;
  curvature: number;
}

/** Direction (angle) and signed curvature at the start of a directed curve. */
function departure(edge: AtomicEdge, side: 0 | 1): { angle: number; curvature: number } {
  const start = evalAtomicCurve(edge, side);
  const sign = side === 0 ? 1 : -1;
  const angle = Math.atan2(-start.leftNx * sign, start.leftNy * sign);
  if (edge.type === 2) return { angle, curvature: 0 };
  const { r = 1, rb = r, tStart = 0, tEnd = 0 } = edge;
  const t = side === 0 ? tStart : tEnd;
  const speed = Math.hypot(r * Math.sin(t), rb * Math.cos(t));
  return { angle, curvature: (sign * r * rb) / speed ** 3 };
}

/** Twice-area integral `½ ∮ (x dy - y dx)` of a curve in its own direction. */
function areaIntegral(edge: AtomicEdge): number {
  const chord = 0.5 * (edge.x1 * edge.y2 - edge.x2 * edge.y1);
  if (edge.type === 2) return chord;
  const { r = 1, rb = r, tStart = 0, tEnd = 0 } = edge;
  const span = tEnd - tStart;
  return chord + 0.5 * r * rb * (span - Math.sin(span));
}

/** Give nearby end points the same coordinates and return the vertex index of each. */
function weldEndPoints(kept: readonly KeptCurve[], tolerance: number): Array<[number, number]> {
  const vertices: Array<[number, number]> = [];
  const indexOf = (x: number, y: number): number => {
    const found = vertices.findIndex(([vx, vy]) => Math.hypot(vx - x, vy - y) <= tolerance);
    if (found >= 0) return found;
    vertices.push([x, y]);
    return vertices.length - 1;
  };
  return kept.map(({ edge }) => {
    const from = indexOf(edge.x1, edge.y1);
    const to = indexOf(edge.x2, edge.y2);
    [edge.x1, edge.y1] = vertices[from];
    [edge.x2, edge.y2] = vertices[to];
    return [from, to];
  });
}

/** Closed chains of half edges, each with its face on the left. */
function traceLoops(
  kept: readonly KeptCurve[],
  ends: ReadonlyArray<[number, number]>
): HalfEdge[][] {
  const halves: HalfEdge[] = [];
  const leaving = new Map<number, HalfEdge[]>();
  kept.forEach(({ edge }, curve) => {
    for (const side of [0, 1] as const) {
      const from = ends[curve][side];
      const half = { curve, side, from, to: ends[curve][1 - side], ...departure(edge, side) };
      halves.push(half);
      leaving.set(from, [...(leaving.get(from) ?? []), half]);
    }
  });
  const order = (a: HalfEdge, b: HalfEdge): number =>
    Math.abs(a.angle - b.angle) > 1e-7 ? a.angle - b.angle : a.curvature - b.curvature;
  for (const list of leaving.values()) list.sort(order);

  const loops: HalfEdge[][] = [];
  const used = new Set<HalfEdge>();
  for (const start of halves) {
    if (used.has(start) || kept[start.curve].classes[start.side] === null) continue;
    const loop: HalfEdge[] = [];
    let current = start;
    while (!used.has(current)) {
      used.add(current);
      loop.push(current);
      const around = leaving.get(current.to) ?? [];
      const twin = around.findIndex((h) => h.curve === current.curve && h.side !== current.side);
      current = around[(twin - 1 + around.length) % around.length];
    }
    loops.push(loop);
  }
  return loops;
}

/**
 * Combine regions into a new planar decomposition.
 *
 * @param regions - Boundary curves of each operand
 * @param classify - Class of a point from its label in each operand; `null` means
 *   that the point is not part of the result. Borders between points of one class vanish.
 */
export function combinePlanarRegions(
  regions: ReadonlyArray<readonly PlanarBoundaryCurve[]>,
  classify: (labels: readonly number[]) => string | null
): PlanarCombination {
  const all = regions.flatMap((r) => r.map((c) => c.edge));
  const size = all.reduce(
    (m, e) => Math.max(m, Math.abs(e.x1), Math.abs(e.y1), Math.abs(e.x2), Math.abs(e.y2)),
    0
  );
  const tolerance = 1e-9 * Math.max(size, 1e-300);
  const classAt = (x: number, y: number): string | null =>
    classify(regions.map((region) => planarLabelAt(region, x, y)));

  const kept: KeptCurve[] = [];
  const midpoints: Array<[number, number]> = [];
  for (const edge of all) {
    const cuts = all.flatMap((other) =>
      other === edge ? [] : curveIntersectionParams(edge, other)
    );
    for (const piece of splitAtomicCurve({ ...edge }, cuts)) {
      const mid = evalAtomicCurve(piece, 0.5);
      if (mid.length <= tolerance) continue;
      if (midpoints.some(([x, y]) => Math.hypot(x - mid.x, y - mid.y) <= tolerance)) continue;
      const probe = 1e-5 * Math.min(mid.length, size);
      const left = classAt(mid.x + probe * mid.leftNx, mid.y + probe * mid.leftNy);
      const right = classAt(mid.x - probe * mid.leftNx, mid.y - probe * mid.leftNy);
      if (left === right) continue;
      midpoints.push([mid.x, mid.y]);
      kept.push({ edge: { ...piece }, classes: [left, right] });
    }
  }
  if (kept.length === 0) return { dl: [], classes: [] };

  const loops = traceLoops(kept, weldEndPoints(kept, 10 * tolerance));
  const areas = loops.map((loop) =>
    loop.reduce((s, h) => s + (h.side === 0 ? 1 : -1) * areaIntegral(kept[h.curve].edge), 0)
  );
  const outlines = loops.map((loop) =>
    loop.map((h): PlanarBoundaryCurve => ({ edge: kept[h.curve].edge, left: 1, right: 0 }))
  );
  const outer = areas.flatMap((a, i) => (a > 0 ? [i] : []));
  const sides = kept.map((): [number, number] => [0, 0]);
  const classes: string[] = [];
  outer.forEach((loopIndex, faceIndex) => {
    const [first] = loops[loopIndex];
    classes.push(kept[first.curve].classes[first.side] ?? '');
    for (const h of loops[loopIndex]) sides[h.curve][h.side] = faceIndex + 1;
  });
  loops.forEach((loop, i) => {
    if (areas[i] > 0) return;
    // A hole belongs to the smallest outer loop around it
    const { curve, side } = loop[0];
    const mid = evalAtomicCurve(kept[curve].edge, 0.5);
    const shift = (side === 0 ? 1e-5 : -1e-5) * Math.min(mid.length, size);
    const x = mid.x + shift * mid.leftNx;
    const y = mid.y + shift * mid.leftNy;
    let host = -1;
    outer.forEach((loopIndex, faceIndex) => {
      if (planarLabelAt(outlines[loopIndex], x, y) === 0) return;
      if (host < 0 || areas[loopIndex] < areas[outer[host]]) host = faceIndex;
    });
    for (const h of loop) sides[h.curve][h.side] = host + 1;
  });
  return {
    dl: curvesToDL(kept.map(({ edge }, i) => ({ edge, left: sides[i][0], right: sides[i][1] }))),
    classes,
  };
}
