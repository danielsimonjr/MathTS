/**
 * 2-D Constructive Solid Geometry (CSG) decomposition (`decsg`) and border
 * deletion (`csgdel`), following MATLAB PDE Toolbox's decomposed geometry
 * matrix (`dl`) convention.
 *
 * Supported primitive types in columns of `gd`:
 * - `1`: Circle `[1, xc, yc, R]`
 * - `2`: Polygon `[2, n, x1..xn, y1..yn]`
 * - `3`: Rectangle `[3, 4, x1, x2, x3, x4, y1, y2, y3, y4]`
 * - `4`: Ellipse `[4, xc, yc, a, b, rot]`
 *
 * @packageDocumentation
 */

import { assertFiniteNumber } from '../pde-core/validation.js';

/** Result returned by {@link decsg}. */
export interface PDEDecsgResult {
  /** Decomposed geometry matrix `dl` (`7 × Ne`, `10 × Ne`, or `12 × Ne`). */
  dl: number[][];
  /** Boolean table `bt` (`nPrimitives × nSubdomains`, 1 if subdomain lies inside primitive). */
  bt: number[][];
}

/** 2-D primitive curve of the CSG code (line segment, circle arc, or ellipse arc). */
export interface AtomicEdge {
  type: 1 | 2 | 4;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  xc?: number;
  yc?: number;
  r?: number;
  rb?: number;
  rot?: number;
  tStart?: number;
  tEnd?: number;
}

/** Parsed CSG primitive geometry. */
interface CSGPrimitive {
  index: number;
  name: string;
  type: 1 | 2 | 3 | 4;
  contains: (x: number, y: number) => boolean;
  curves: AtomicEdge[];
}

const GEOM_EPS = 1e-10;

/** Signed polygon area (positive for CCW). */
export function polygonSignedArea(pts: ReadonlyArray<readonly [number, number]>): number {
  let s = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % n];
    s += x1 * y2 - x2 * y1;
  }
  return 0.5 * s;
}

/** Standard ray-casting point-in-polygon test. */
export function pointInPolygon2D(
  x: number,
  y: number,
  poly: ReadonlyArray<readonly [number, number]>
): boolean {
  let inside = false;
  const n = poly.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Parse one column of `gd` into a geometric primitive. */
function parsePrimitive(col: number[], index: number, name: string): CSGPrimitive {
  const kind = col[0];
  if (kind === 1) {
    const xc = assertFiniteNumber('decsg', `gd[1][${index}]`, col[1]);
    const yc = assertFiniteNumber('decsg', `gd[2][${index}]`, col[2]);
    const r = assertFiniteNumber('decsg', `gd[3][${index}]`, col[3]);
    if (!(r > 0)) throw new RangeError(`decsg: circle radius must be > 0 (got ${r})`);
    const curves: AtomicEdge[] = [];
    // Split full circle into 4 CCW quarter-arcs matching MATLAB's decsg convention
    for (let q = 0; q < 4; q++) {
      const a0 = (q * Math.PI) / 2;
      const a1 = ((q + 1) * Math.PI) / 2;
      curves.push({
        type: 1,
        x1: xc + r * Math.cos(a0),
        y1: yc + r * Math.sin(a0),
        x2: xc + r * Math.cos(a1),
        y2: yc + r * Math.sin(a1),
        xc,
        yc,
        r,
        tStart: a0,
        tEnd: a1,
      });
    }
    return {
      index,
      name,
      type: 1,
      contains: (x, y) => (x - xc) * (x - xc) + (y - yc) * (y - yc) < r * r,
      curves,
    };
  }

  if (kind === 2 || kind === 3) {
    const nVerts = Math.round(assertFiniteNumber('decsg', `gd[1][${index}]`, col[1]));
    if (nVerts < 3 || col.length < 2 + 2 * nVerts) {
      throw new RangeError(
        `decsg: polygon column ${index} needs at least ${2 + 2 * nVerts} entries`
      );
    }
    const pts: Array<[number, number]> = [];
    for (let i = 0; i < nVerts; i++) {
      pts.push([
        assertFiniteNumber('decsg', `gd[${2 + i}][${index}]`, col[2 + i]),
        assertFiniteNumber('decsg', `gd[${2 + nVerts + i}][${index}]`, col[2 + nVerts + i]),
      ]);
    }
    // Ensure CCW orientation so interior is always on the LEFT of each edge
    if (polygonSignedArea(pts) < 0) pts.reverse();
    const curves: AtomicEdge[] = [];
    for (let i = 0; i < pts.length; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % pts.length];
      if (Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) > GEOM_EPS) {
        curves.push({ type: 2, x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1] });
      }
    }
    return {
      index,
      name,
      type: kind,
      contains: (x, y) => pointInPolygon2D(x, y, pts),
      curves,
    };
  }

  if (kind === 4) {
    const xc = assertFiniteNumber('decsg', `gd[1][${index}]`, col[1]);
    const yc = assertFiniteNumber('decsg', `gd[2][${index}]`, col[2]);
    const a = assertFiniteNumber('decsg', `gd[3][${index}]`, col[3]);
    const b = assertFiniteNumber('decsg', `gd[4][${index}]`, col[4]);
    const rot = col[5] !== undefined ? assertFiniteNumber('decsg', `gd[5][${index}]`, col[5]) : 0;
    if (!(a > 0) || !(b > 0)) {
      throw new RangeError(`decsg: ellipse semi-axes must be > 0 (got ${a}, ${b})`);
    }
    const cosR = Math.cos(rot);
    const sinR = Math.sin(rot);
    const evalE = (theta: number): [number, number] => {
      const ex = a * Math.cos(theta);
      const ey = b * Math.sin(theta);
      return [xc + ex * cosR - ey * sinR, yc + ex * sinR + ey * cosR];
    };
    const curves: AtomicEdge[] = [];
    for (let q = 0; q < 4; q++) {
      const a0 = (q * Math.PI) / 2;
      const a1 = ((q + 1) * Math.PI) / 2;
      const [x1, y1] = evalE(a0);
      const [x2, y2] = evalE(a1);
      curves.push({
        type: 4,
        x1,
        y1,
        x2,
        y2,
        xc,
        yc,
        r: a,
        rb: b,
        rot,
        tStart: a0,
        tEnd: a1,
      });
    }
    return {
      index,
      name,
      type: 4,
      contains: (x, y) => {
        const dx = x - xc;
        const dy = y - yc;
        const lx = dx * cosR + dy * sinR;
        const ly = -dx * sinR + dy * cosR;
        return (lx * lx) / (a * a) + (ly * ly) / (b * b) < 1;
      },
      curves,
    };
  }

  throw new TypeError(`decsg: unsupported primitive type ${String(kind)} in column ${index}`);
}

/** Evaluate a point and outward-left unit normal on an atomic curve at parameter `u ∈ [0, 1]`. */
export function evalAtomicCurve(
  edge: AtomicEdge,
  u: number
): { x: number; y: number; leftNx: number; leftNy: number; length: number } {
  if (edge.type === 2) {
    const dx = edge.x2 - edge.x1;
    const dy = edge.y2 - edge.y1;
    const len = Math.hypot(dx, dy);
    const nx = len > 0 ? -dy / len : 0;
    const ny = len > 0 ? dx / len : 0;
    return { x: edge.x1 + u * dx, y: edge.y1 + u * dy, leftNx: nx, leftNy: ny, length: len };
  }
  const xc = edge.xc ?? 0;
  const yc = edge.yc ?? 0;
  const a = edge.r ?? 1;
  const b = edge.type === 4 ? (edge.rb ?? a) : a;
  const rot = edge.type === 4 ? (edge.rot ?? 0) : 0;
  const t0 = edge.tStart ?? Math.atan2(edge.y1 - yc, edge.x1 - xc);
  let t1 = edge.tEnd ?? Math.atan2(edge.y2 - yc, edge.x2 - xc);
  if (t1 <= t0 + 1e-12) t1 += 2 * Math.PI;
  const t = t0 + u * (t1 - t0);
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  const ex = a * Math.cos(t);
  const ey = b * Math.sin(t);
  const x = xc + ex * cosR - ey * sinR;
  const y = yc + ex * sinR + ey * cosR;
  const dtx = -a * Math.sin(t);
  const dty = b * Math.cos(t);
  const tx = dtx * cosR - dty * sinR;
  const ty = dtx * sinR + dty * cosR;
  const tLen = Math.hypot(tx, ty);
  const leftNx = tLen > 0 ? -ty / tLen : 0;
  const leftNy = tLen > 0 ? tx / tLen : 0;
  const length = Math.abs(t1 - t0) * 0.5 * (a + b);
  return { x, y, leftNx, leftNy, length };
}

function areConcentricCircles(e1: AtomicEdge, e2: AtomicEdge): boolean {
  if (e1.type !== 1 || e2.type !== 1) return false;
  return Math.hypot((e1.xc ?? 0) - (e2.xc ?? 0), (e1.yc ?? 0) - (e2.yc ?? 0)) <= 1e-12;
}

/** Signed residual of a point with respect to the line or conic that carries a curve. */
function implicitCurve(edge: AtomicEdge): (x: number, y: number) => number {
  if (edge.type === 2) {
    const dx = edge.x2 - edge.x1;
    const dy = edge.y2 - edge.y1;
    const len = Math.hypot(dx, dy);
    return (x, y) => ((x - edge.x1) * dy - (y - edge.y1) * dx) / len;
  }
  const a = edge.r ?? 1;
  const b = edge.type === 4 ? (edge.rb ?? a) : a;
  const cosR = Math.cos(edge.rot ?? 0);
  const sinR = Math.sin(edge.rot ?? 0);
  return (x, y) => {
    const dx = x - (edge.xc ?? 0);
    const dy = y - (edge.yc ?? 0);
    return ((dx * cosR + dy * sinR) / a) ** 2 + ((dy * cosR - dx * sinR) / b) ** 2 - 1;
  };
}

/** Parameter of a point on the line or conic that carries `edge`; in `[0, 1]` on the edge itself. */
export function curveParameter(edge: AtomicEdge, x: number, y: number): number {
  if (edge.type === 2) {
    const dx = edge.x2 - edge.x1;
    const dy = edge.y2 - edge.y1;
    return ((x - edge.x1) * dx + (y - edge.y1) * dy) / (dx * dx + dy * dy);
  }
  const a = edge.r ?? 1;
  const b = edge.type === 4 ? (edge.rb ?? a) : a;
  const cosR = Math.cos(edge.rot ?? 0);
  const sinR = Math.sin(edge.rot ?? 0);
  const dx = x - (edge.xc ?? 0);
  const dy = y - (edge.yc ?? 0);
  const t0 = edge.tStart ?? 0;
  const span = (edge.tEnd ?? 0.5 * Math.PI) - t0;
  const turn = 2 * Math.PI;
  const angle = Math.atan2((dy * cosR - dx * sinR) / b, (dx * cosR + dy * sinR) / a);
  const offset = (((angle - t0) % turn) + turn) % turn;
  // A point just before the start of the arc has an offset just below a full turn
  return (offset > turn - 1e-7 ? offset - turn : offset) / span;
}

/**
 * Intersection parameters of `e1` for a pair of curves with an ellipse, or for two
 * circles with one center. The residual of `e2` along `e1` is a trigonometric or
 * algebraic polynomial of degree two, so 128 samples separate its simple roots.
 */
function conicIntersectionParams(e1: AtomicEdge, e2: AtomicEdge): number[] {
  const residual = implicitCurve(e2);
  const at = (u: number): number => {
    const p = evalAtomicCurve(e1, u);
    return residual(p.x, p.y);
  };
  const n = 128;
  const values = Array.from({ length: n + 1 }, (_, i) => at(i / n));
  const interior = (u: number): boolean => u > 1e-9 && u < 1 - 1e-9;
  if (values.every((v) => Math.abs(v) < 1e-9)) {
    // The curves coincide: split where e2 ends
    return [curveParameter(e1, e2.x1, e2.y1), curveParameter(e1, e2.x2, e2.y2)].filter(interior);
  }
  const params: number[] = [];
  for (let i = 0; i < n; i++) {
    let lo = i / n;
    let hi = (i + 1) / n;
    let fLo = values[i];
    if (fLo === 0) params.push(lo);
    if (fLo === 0 || fLo * values[i + 1] >= 0) continue;
    for (let k = 0; k < 60; k++) {
      const mid = 0.5 * (lo + hi);
      const fMid = at(mid);
      if (fMid * fLo > 0) {
        lo = mid;
        fLo = fMid;
      } else hi = mid;
    }
    params.push(0.5 * (lo + hi));
  }
  return params.filter((u) => {
    const p = evalAtomicCurve(e1, u);
    const w = curveParameter(e2, p.x, p.y);
    return interior(u) && w >= -1e-9 && w <= 1 + 1e-9;
  });
}

/** Find parameter splits `u ∈ (0, 1)` where curve `e1` intersects curve `e2`. */
export function curveIntersectionParams(e1: AtomicEdge, e2: AtomicEdge): number[] {
  const params: number[] = [];
  if (e1.type === 4 || e2.type === 4 || areConcentricCircles(e1, e2)) {
    return conicIntersectionParams(e1, e2);
  }
  if (e1.type === 2 && e2.type === 2) {
    const dx1 = e1.x2 - e1.x1;
    const dy1 = e1.y2 - e1.y1;
    const dx2 = e2.x2 - e2.x1;
    const dy2 = e2.y2 - e2.y1;
    const denom = dx1 * dy2 - dy1 * dx2;
    if (Math.abs(denom) > 1e-12) {
      const t = ((e2.x1 - e1.x1) * dy2 - (e2.y1 - e1.y1) * dx2) / denom;
      const u = ((e2.x1 - e1.x1) * dy1 - (e2.y1 - e1.y1) * dx1) / denom;
      if (t > 1e-9 && t < 1 - 1e-9 && u >= -1e-9 && u <= 1 + 1e-9) {
        params.push(t);
      }
    } else {
      // Collinear overlap: project e2 endpoints onto e1
      const lenSq = dx1 * dx1 + dy1 * dy1;
      if (lenSq > 1e-20) {
        for (const [px, py] of [
          [e2.x1, e2.y1],
          [e2.x2, e2.y2],
        ]) {
          const cross = (px - e1.x1) * dy1 - (py - e1.y1) * dx1;
          if (Math.abs(cross) < 1e-8 * Math.sqrt(lenSq)) {
            const t = ((px - e1.x1) * dx1 + (py - e1.y1) * dy1) / lenSq;
            if (t > 1e-9 && t < 1 - 1e-9) params.push(t);
          }
        }
      }
    }
    return params;
  }

  if (e1.type === 2 && e2.type === 1) {
    const xc = e2.xc ?? 0;
    const yc = e2.yc ?? 0;
    const r = e2.r ?? 1;
    const dx = e1.x2 - e1.x1;
    const dy = e1.y2 - e1.y1;
    const fx = e1.x1 - xc;
    const fy = e1.y1 - yc;
    const a = dx * dx + dy * dy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    const disc = b * b - 4 * a * c;
    if (disc >= 0 && a > 1e-20) {
      const s = Math.sqrt(Math.max(0, disc));
      for (const t of [(-b - s) / (2 * a), (-b + s) / (2 * a)]) {
        if (t > 1e-9 && t < 1 - 1e-9) params.push(t);
      }
    }
    return params;
  }

  if (e1.type === 1 && e2.type === 2) {
    const xc = e1.xc ?? 0;
    const yc = e1.yc ?? 0;
    const r = e1.r ?? 1;
    const dx = e2.x2 - e2.x1;
    const dy = e2.y2 - e2.y1;
    const fx = e2.x1 - xc;
    const fy = e2.y1 - yc;
    const a = dx * dx + dy * dy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    const disc = b * b - 4 * a * c;
    if (disc >= 0 && a > 1e-20) {
      const s = Math.sqrt(Math.max(0, disc));
      const t0 = e1.tStart ?? 0;
      const t1 = e1.tEnd ?? 0.5 * Math.PI;
      for (const u of [(-b - s) / (2 * a), (-b + s) / (2 * a)]) {
        if (u >= -1e-9 && u <= 1 + 1e-9) {
          const px = e2.x1 + u * dx;
          const py = e2.y1 + u * dy;
          let ang = Math.atan2(py - yc, px - xc);
          while (ang < t0 - 1e-9) ang += 2 * Math.PI;
          while (ang > t0 + 2 * Math.PI + 1e-9) ang -= 2 * Math.PI;
          if (ang > t0 + 1e-9 && ang < t1 - 1e-9) {
            params.push((ang - t0) / (t1 - t0));
          }
        }
      }
    }
    return params;
  }

  if (e1.type === 1 && e2.type === 1) {
    const x1 = e1.xc ?? 0;
    const y1 = e1.yc ?? 0;
    const r1 = e1.r ?? 1;
    const x2 = e2.xc ?? 0;
    const y2 = e2.yc ?? 0;
    const r2 = e2.r ?? 1;
    const d = Math.hypot(x2 - x1, y2 - y1);
    if (d > 1e-12 && d < r1 + r2 + 1e-9 && d > Math.abs(r1 - r2) - 1e-9) {
      const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
      const hSq = Math.max(0, r1 * r1 - a * a);
      const h = Math.sqrt(hSq);
      const xm = x1 + (a * (x2 - x1)) / d;
      const ym = y1 + (a * (y2 - y1)) / d;
      const rx = (-(y2 - y1) * h) / d;
      const ry = ((x2 - x1) * h) / d;
      const t0 = e1.tStart ?? 0;
      const t1 = e1.tEnd ?? 0.5 * Math.PI;
      for (const [px, py] of [
        [xm + rx, ym + ry],
        [xm - rx, ym - ry],
      ]) {
        let ang = Math.atan2(py - y1, px - x1);
        while (ang < t0 - 1e-9) ang += 2 * Math.PI;
        while (ang > t0 + 2 * Math.PI + 1e-9) ang -= 2 * Math.PI;
        if (ang > t0 + 1e-9 && ang < t1 - 1e-9) {
          params.push((ang - t0) / (t1 - t0));
        }
      }
    }
    return params;
  }

  return params;
}

/** Split an atomic curve at sorted interior parameters `u ∈ (0, 1)`. */
export function splitAtomicCurve(edge: AtomicEdge, cuts: number[]): AtomicEdge[] {
  const breaks = [0];
  for (const c of cuts.sort((a, b) => a - b)) {
    if (c > breaks[breaks.length - 1] + 1e-7 && c < 1 - 1e-7) {
      breaks.push(c);
    }
  }
  breaks.push(1);
  if (breaks.length === 2) return [edge];

  const out: AtomicEdge[] = [];
  for (let i = 0; i < breaks.length - 1; i++) {
    const u0 = breaks[i];
    const u1 = breaks[i + 1];
    const p0 = evalAtomicCurve(edge, u0);
    const p1 = evalAtomicCurve(edge, u1);
    if (edge.type === 2) {
      out.push({ type: 2, x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y });
    } else {
      const t0 = edge.tStart ?? 0;
      const t1 = edge.tEnd ?? 0.5 * Math.PI;
      out.push({
        ...edge,
        x1: p0.x,
        y1: p0.y,
        x2: p1.x,
        y2: p1.y,
        tStart: t0 + u0 * (t1 - t0),
        tEnd: t0 + u1 * (t1 - t0),
      });
    }
  }
  return out;
}

/** Evaluate a boolean set formula string (`+`, `-`, `*`, parentheses) for a membership map. */
function evaluateSetFormula(formula: string, membership: Map<string, boolean>): boolean {
  const tokens: string[] = [];
  let i = 0;
  while (i < formula.length) {
    const ch = formula[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '(' || ch === ')') {
      tokens.push(ch);
      i++;
      continue;
    }
    let j = i;
    while (j < formula.length && /[A-Za-z0-9_]/.test(formula[j])) j++;
    if (j === i) {
      throw new SyntaxError(`decsg: unexpected character '${ch}' in set formula '${formula}'`);
    }
    tokens.push(formula.slice(i, j));
    i = j;
  }

  let pos = 0;
  function parseExpr(): boolean {
    let left = parseTerm();
    while (pos < tokens.length && (tokens[pos] === '+' || tokens[pos] === '-')) {
      const op = tokens[pos++];
      const right = parseTerm();
      left = op === '+' ? left || right : left && !right;
    }
    return left;
  }
  function parseTerm(): boolean {
    let left = parseFactor();
    while (pos < tokens.length && tokens[pos] === '*') {
      pos++;
      const right = parseFactor();
      left = left && right;
    }
    return left;
  }
  function parseFactor(): boolean {
    const tok = tokens[pos];
    if (tok === undefined) {
      throw new SyntaxError(`decsg: unexpected end of set formula '${formula}'`);
    }
    if (tok === '(') {
      pos++;
      const val = parseExpr();
      if (tokens[pos] !== ')') {
        throw new SyntaxError(`decsg: missing closing ')' in set formula '${formula}'`);
      }
      pos++;
      return val;
    }
    pos++;
    if (!membership.has(tok)) {
      throw new RangeError(`decsg: unknown solid name '${tok}' in set formula '${formula}'`);
    }
    return membership.get(tok) === true;
  }

  const result = parseExpr();
  if (pos !== tokens.length) {
    throw new SyntaxError(`decsg: unexpected token '${tokens[pos]}' in set formula '${formula}'`);
  }
  return result;
}

/** Extract solid names from `ns` (either string array or MATLAB char-code column matrix). */
function parseSolidNames(nCols: number, ns?: string[] | number[][]): string[] {
  if (ns === undefined) {
    return Array.from({ length: nCols }, (_, i) => `S${i + 1}`);
  }
  if (!Array.isArray(ns)) {
    throw new TypeError('decsg: ns must be an array of strings or character-code matrix');
  }
  if (ns.length === 0) {
    throw new RangeError('decsg: ns must not be empty');
  }
  if (typeof ns[0] === 'string') {
    const strArr = ns as string[];
    if (strArr.length !== nCols) {
      throw new RangeError(`decsg: ns length (${strArr.length}) must match gd columns (${nCols})`);
    }
    return strArr.map((s) => s.trim());
  }
  const mat = ns as number[][];
  const names: string[] = [];
  for (let c = 0; c < nCols; c++) {
    let s = '';
    for (let r = 0; r < mat.length; r++) {
      const code = mat[r][c];
      if (typeof code === 'number' && code > 0) s += String.fromCharCode(code);
    }
    names.push(s.trim() || `S${c + 1}`);
  }
  return names;
}

/** Write curves with their left and right subdomain IDs as a decomposed geometry matrix. */
export function curvesToDL(
  kept: ReadonlyArray<{ edge: AtomicEdge; left: number; right: number }>
): number[][] {
  const hasEllipses = kept.some((k) => k.edge.type === 4);
  const hasCircles = kept.some((k) => k.edge.type === 1);
  const nRows = hasEllipses ? 12 : hasCircles ? 10 : 7;
  const nEdges = kept.length;
  const dl: number[][] = Array.from({ length: nRows }, () => new Array<number>(nEdges).fill(0));

  for (let i = 0; i < nEdges; i++) {
    const { edge, left, right } = kept[i];
    dl[0][i] = edge.type;
    dl[1][i] = edge.x1;
    dl[2][i] = edge.x2;
    dl[3][i] = edge.y1;
    dl[4][i] = edge.y2;
    dl[5][i] = left;
    dl[6][i] = right;
    if (nRows >= 10 && (edge.type === 1 || edge.type === 4)) {
      dl[7][i] = edge.xc ?? 0;
      dl[8][i] = edge.yc ?? 0;
      dl[9][i] = edge.r ?? 0;
    }
    if (nRows >= 12 && edge.type === 4) {
      dl[10][i] = edge.rb ?? edge.r ?? 0;
      dl[11][i] = edge.rot ?? 0;
    }
  }
  return dl;
}

/**
 * Decompose a 2-D Constructive Solid Geometry (CSG) matrix `gd` into minimal
 * regions and boundary segments (`dl`, `bt`), matching MATLAB's `decsg`.
 *
 * Accepts either column-major `gd` (`nRows × nSolids`, MATLAB convention) or a
 * single 1-D primitive vector `[type, ...]`.
 *
 * @param gd - Geometry description matrix (`nRows × nSolids`) or single primitive column vector
 * @param sf - Optional boolean set formula (e.g. `'R1+R2'`, `'R1-C1'`, `'R1*R2'`; default union of all)
 * @param ns - Optional solid names (`string[]` or MATLAB char-code matrix matching `gd` columns)
 * @returns `{ dl, bt }` where `dl` is the decomposed geometry matrix and `bt` is the boolean table
 */
export function decsg(
  gd: number[][] | number[],
  sf?: string,
  ns?: string[] | number[][]
): PDEDecsgResult {
  if (!Array.isArray(gd) || gd.length === 0) {
    throw new TypeError('decsg: gd must be a non-empty geometry description matrix or array');
  }

  let columns: number[][];
  if (typeof gd[0] === 'number') {
    columns = [gd as number[]];
  } else if (Array.isArray(gd[0])) {
    const mat = gd as number[][];
    const nCols = mat[0].length;
    if (nCols === 0) throw new RangeError('decsg: gd must have at least one column');
    columns = Array.from({ length: nCols }, (_, c) => mat.map((row) => row[c] ?? 0));
  } else {
    throw new TypeError('decsg: gd must be a 1-D or 2-D numeric array');
  }

  const names = parseSolidNames(columns.length, ns);
  const formula = sf !== undefined ? sf : names.join('+');
  if (typeof formula !== 'string' || formula.trim().length === 0) {
    throw new TypeError('decsg: sf must be a non-empty set formula string');
  }

  const primitives = columns.map((col, idx) => parsePrimitive(col, idx, names[idx]));

  // Collect all curves from all primitives and split at pairwise intersections
  const allRaw: AtomicEdge[] = [];
  for (const prim of primitives) {
    for (const c of prim.curves) allRaw.push(c);
  }

  const splitEdges: AtomicEdge[] = [];
  for (let i = 0; i < allRaw.length; i++) {
    const cuts: number[] = [];
    for (let j = 0; j < allRaw.length; j++) {
      if (i === j) continue;
      const p = curveIntersectionParams(allRaw[i], allRaw[j]);
      for (const t of p) cuts.push(t);
    }
    for (const seg of splitAtomicCurve(allRaw[i], cuts)) {
      splitEdges.push(seg);
    }
  }

  // Classify minimal regions via primitive membership bitmasks
  const regionMap = new Map<string, number>();
  const regionMasks: boolean[][] = [];
  const evaluatePointRegion = (x: number, y: number): number => {
    const bits: boolean[] = [];
    const map = new Map<string, boolean>();
    let key = '';
    for (const prim of primitives) {
      const inside = prim.contains(x, y);
      bits.push(inside);
      map.set(prim.name, inside);
      key += inside ? '1' : '0';
    }
    if (!evaluateSetFormula(formula, map)) return 0;
    let id = regionMap.get(key);
    if (id === undefined) {
      id = regionMasks.length + 1;
      regionMap.set(key, id);
      regionMasks.push(bits);
    }
    return id;
  };

  // Deduplicate coinciding segments (same midpoint and endpoints up to orientation)
  const seenKeys = new Set<string>();
  const kept: Array<{ edge: AtomicEdge; left: number; right: number }> = [];
  const roundKey = (v: number) => Math.round(v * 1e6);

  for (const edge of splitEdges) {
    const mid = evalAtomicCurve(edge, 0.5);
    if (mid.length < 1e-10) continue;
    const probe = Math.max(1e-7, Math.min(1e-4, mid.length * 1e-3));
    const leftId = evaluatePointRegion(mid.x + probe * mid.leftNx, mid.y + probe * mid.leftNy);
    const rightId = evaluatePointRegion(mid.x - probe * mid.leftNx, mid.y - probe * mid.leftNy);

    if (leftId === rightId) continue; // Interior-to-same or exterior-to-exterior

    const segKey = `${edge.type}:${roundKey(mid.x)},${roundKey(mid.y)}`;
    if (seenKeys.has(segKey)) continue;
    seenKeys.add(segKey);

    kept.push({ edge, left: leftId, right: rightId });
  }

  if (kept.length === 0) {
    return { dl: [], bt: [] };
  }

  const dl = curvesToDL(kept);

  const nSub = regionMasks.length;
  const bt: number[][] = Array.from({ length: primitives.length }, (_, pIdx) =>
    Array.from({ length: nSub }, (_, sIdx) => (regionMasks[sIdx][pIdx] ? 1 : 0))
  );

  return { dl, bt };
}

/**
 * Remove border segments between adjacent minimal subdomains in a decomposed
 * geometry matrix `dl` (MATLAB's `csgdel`).
 *
 * @param dl - Decomposed geometry matrix (`>= 7` rows)
 * @param bt - Optional boolean table (`nSolids × nSubdomains`)
 * @param bl - Optional 1-based border segment IDs to delete (defaults to all interior borders)
 * @returns Updated `{ dl, bt }` with merged subdomain IDs
 */
export function csgdel(dl: number[][], bt?: number[][], bl?: number[]): PDEDecsgResult {
  if (!Array.isArray(dl) || dl.length < 7 || !Array.isArray(dl[0])) {
    throw new TypeError('csgdel: dl must be a decomposed geometry matrix with at least 7 rows');
  }
  const nRows = dl.length;
  const nEdges = dl[0].length;

  // Determine which edges to delete
  const deleteSet = new Set<number>();
  if (bl !== undefined) {
    if (!Array.isArray(bl)) throw new TypeError('csgdel: bl must be an array of 1-based edge IDs');
    for (const id of bl) {
      if (!Number.isInteger(id) || id < 1 || id > nEdges) {
        throw new RangeError(`csgdel: edge ID ${id} out of range [1, ${nEdges}]`);
      }
      const left = dl[5][id - 1];
      const right = dl[6][id - 1];
      if (left > 0 && right > 0) deleteSet.add(id - 1);
    }
  } else {
    for (let i = 0; i < nEdges; i++) {
      if (dl[5][i] > 0 && dl[6][i] > 0) deleteSet.add(i);
    }
  }

  // Union-find to merge subdomain labels separated by deleted borders
  let maxSub = 0;
  for (let i = 0; i < nEdges; i++) {
    maxSub = Math.max(maxSub, dl[5][i], dl[6][i]);
  }
  const parent = Array.from({ length: maxSub + 1 }, (_, i) => i);
  const find = (x: number): number => {
    let r = x;
    while (parent[r] !== r) r = parent[r];
    let c = x;
    while (parent[c] !== r) {
      const next = parent[c];
      parent[c] = r;
      c = next;
    }
    return r;
  };
  const union = (a: number, b: number): void => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) {
      if (ra < rb) parent[rb] = ra;
      else parent[ra] = rb;
    }
  };

  for (const idx of deleteSet) {
    union(dl[5][idx], dl[6][idx]);
  }

  // Compact surviving subdomain IDs to 1..K
  const remap = new Map<number, number>([[0, 0]]);
  let nextSub = 1;
  for (let s = 1; s <= maxSub; s++) {
    const root = find(s);
    if (!remap.has(root)) remap.set(root, nextSub++);
    remap.set(s, remap.get(root) ?? 1);
  }

  const keptIndices: number[] = [];
  for (let i = 0; i < nEdges; i++) {
    if (deleteSet.has(i)) continue;
    const nl = remap.get(dl[5][i]) ?? 0;
    const nr = remap.get(dl[6][i]) ?? 0;
    if (nl === nr) continue;
    keptIndices.push(i);
  }

  const newDl: number[][] = Array.from({ length: nRows }, () =>
    new Array<number>(keptIndices.length).fill(0)
  );
  for (let k = 0; k < keptIndices.length; k++) {
    const orig = keptIndices[k];
    for (let r = 0; r < nRows; r++) {
      newDl[r][k] = dl[r][orig];
    }
    newDl[5][k] = remap.get(dl[5][orig]) ?? 0;
    newDl[6][k] = remap.get(dl[6][orig]) ?? 0;
  }

  let newBt: number[][] = [];
  if (bt && bt.length > 0) {
    const nNewSubs = nextSub - 1;
    newBt = Array.from({ length: bt.length }, () => new Array<number>(nNewSubs).fill(0));
    for (let s = 1; s <= maxSub; s++) {
      const mapped = remap.get(s);
      if (mapped && mapped >= 1 && s - 1 < (bt[0]?.length ?? 0)) {
        for (let p = 0; p < bt.length; p++) {
          if (bt[p][s - 1]) newBt[p][mapped - 1] = 1;
        }
      }
    }
  }

  return { dl: newDl, bt: newBt };
}
