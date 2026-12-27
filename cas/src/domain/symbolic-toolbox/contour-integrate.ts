/**
 * Integral of an expression along a contour, by the residue theorem (Mathematica
 * `ContourIntegrate`).
 *
 * @packageDocumentation
 */
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxDiv,
  cxMul,
  cxScale,
  cxSub,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { rootsLegendre } from '../../../../functions/src/numeric/quadrature/gauss-nodes.js';
import { compileAnalytic, functionPoles, type FunctionPole } from './function-poles.js';

/** A circle; `turns` is 1 for once counterclockwise (default), -1 for once clockwise. */
export interface CirclePath {
  center: number | Complex;
  radius: number;
  turns?: number;
}

/** The segments between consecutive points; `closed` adds the one back to the first point. */
export interface PolygonPath {
  points: readonly (number | Complex)[];
  closed?: boolean;
}

/** Result of {@link contourIntegrate}. */
export interface ContourIntegrateResult {
  /** Value of the integral. */
  value: Complex;
  /**
   * `'residues'`: `2 pi i` times the sum of the residues, confirmed by quadrature.
   * `'quadrature'`: the numeric integral, for an open contour, or when the integrand has a branch
   * cut or an essential singularity inside.
   */
  method: 'residues' | 'quadrature';
  /** The poles that the contour encloses, with the winding number of the contour around each. */
  enclosed: (FunctionPole & { winding: number })[];
}

const NAME = 'contourIntegrate';
const GAUSS_POINTS = 24;
/** Largest number of bisections of one piece of the contour. */
const MAX_DEPTH = 40;
/** Largest number of panels of one integral. */
const MAX_PANELS = 200_000;

/** One smooth piece `z(t)`, `0 <= t <= 1`, with its derivative. */
interface Piece {
  at: (t: number) => Cx;
  slope: (t: number) => Cx;
}

/** A checked contour. */
interface Path {
  pieces: Piece[];
  closed: boolean;
  /** Winding number around a point off the contour. */
  winding: (p: Cx) => number;
  /** Distance of a point to the contour. */
  distance: (p: Cx) => number;
  region: { re: [number, number]; im: [number, number] };
}

function readPoint(label: string, value: unknown): Cx {
  const isNumber = typeof value === 'number';
  if (!isNumber && !isComplex(value)) {
    throw new TypeError(`${NAME}: ${label} must be a number or Complex`);
  }
  const z = isNumber ? { re: value, im: 0 } : { re: value.re, im: value.im };
  if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) {
    throw new RangeError(`${NAME}: ${label} must be finite`);
  }
  return z;
}

function circlePath({ center, radius, turns = 1 }: CirclePath): Path {
  const c = readPoint('center', center);
  if (typeof radius !== 'number') throw new TypeError(`${NAME}: radius must be a number`);
  if (!(radius > 0) || !Number.isFinite(radius)) {
    throw new RangeError(`${NAME}: radius must be positive and finite, got ${radius}`);
  }
  if (!Number.isInteger(turns) || turns === 0) {
    throw new RangeError(`${NAME}: turns must be a non-zero integer, got ${turns}`);
  }
  const quarters = Array.from({ length: 4 * Math.abs(turns) }, (_, i) => i);
  const step = (Math.PI / 2) * Math.sign(turns);
  return {
    pieces: quarters.map((i) => ({
      at: (t) => ({
        re: c.re + radius * Math.cos((i + t) * step),
        im: c.im + radius * Math.sin((i + t) * step),
      }),
      slope: (t) => ({
        re: -radius * step * Math.sin((i + t) * step),
        im: radius * step * Math.cos((i + t) * step),
      }),
    })),
    closed: true,
    winding: (p) => (cxAbs(cxSub(p, c)) < radius ? turns : 0),
    distance: (p) => Math.abs(cxAbs(cxSub(p, c)) - radius),
    region: { re: [c.re - radius, c.re + radius], im: [c.im - radius, c.im + radius] },
  };
}

function segmentDistance(p: Cx, a: Cx, b: Cx): number {
  const d = cxSub(b, a);
  const q = cxSub(p, a);
  const t = (q.re * d.re + q.im * d.im) / (d.re * d.re + d.im * d.im);
  return cxAbs(cxSub(q, cxScale(d, Math.min(1, Math.max(0, t)))));
}

function polygonPath({ points, closed = false }: PolygonPath): Path {
  if (!Array.isArray(points)) throw new TypeError(`${NAME}: points must be an array`);
  if (typeof closed !== 'boolean') throw new TypeError(`${NAME}: closed must be a boolean`);
  const corners = points.map((p, i) => readPoint(`point ${i}`, p));
  if (corners.length < 2) throw new RangeError(`${NAME}: a path needs at least 2 points`);
  const first = corners[0];
  const last = corners[corners.length - 1];
  const returns = first.re === last.re && first.im === last.im;
  if (closed && !returns) corners.push(first);
  const segments = corners
    .slice(1)
    .map((b, i): [Cx, Cx] => [corners[i], b])
    .filter(([a, b]) => cxAbs(cxSub(b, a)) > 0);
  const res = corners.map((p) => p.re);
  const ims = corners.map((p) => p.im);
  return {
    pieces: segments.map(([a, b]) => ({
      at: (t) => cxAdd(cxScale(a, 1 - t), cxScale(b, t)),
      slope: () => cxSub(b, a),
    })),
    closed: closed || returns,
    winding: (p) => {
      let angle = 0;
      for (const [a, b] of segments) {
        const ratio = cxDiv(cxSub(b, p), cxSub(a, p));
        angle += Math.atan2(ratio.im, ratio.re);
      }
      return Math.round(angle / (2 * Math.PI));
    },
    distance: (p) => Math.min(Infinity, ...segments.map(([a, b]) => segmentDistance(p, a, b))),
    region: {
      re: [Math.min(...res), Math.max(...res)],
      im: [Math.min(...ims), Math.max(...ims)],
    },
  };
}

function readPath(contour: unknown): Path {
  if (Array.isArray(contour)) return polygonPath({ points: contour });
  if (typeof contour !== 'object' || contour === null) {
    throw new TypeError(`${NAME}: the contour must be a circle, a polygon or an array of points`);
  }
  if ('center' in contour) return circlePath(contour as CirclePath);
  if ('points' in contour) return polygonPath(contour as PolygonPath);
  throw new TypeError(`${NAME}: the contour needs { center, radius } or { points }`);
}

/** Adaptive Gauss-Legendre quadrature over the pieces of the path. */
function quadrature(f: (z: Cx) => Cx, path: Path): Cx {
  const { nodes, weights } = rootsLegendre(GAUSS_POINTS);
  let panels = 0;
  const panel = (piece: Piece, a: number, b: number): Cx => {
    if (++panels > MAX_PANELS) throw new RangeError(`${NAME}: the integral does not converge`);
    let sum: Cx = { re: 0, im: 0 };
    for (let i = 0; i < GAUSS_POINTS; i++) {
      const t = (a + b) / 2 + ((b - a) / 2) * nodes[i];
      sum = cxAdd(sum, cxScale(cxMul(f(piece.at(t)), piece.slope(t)), weights[i]));
    }
    return cxScale(sum, (b - a) / 2);
  };
  let scale = 0;
  const refine = (piece: Piece, a: number, b: number, whole: Cx, depth: number): Cx => {
    const mid = (a + b) / 2;
    const left = panel(piece, a, mid);
    const right = panel(piece, mid, b);
    const sum = cxAdd(left, right);
    scale = Math.max(scale, cxAbs(left), cxAbs(right));
    const difference = cxAbs(cxSub(sum, whole));
    if (difference <= 1e-13 * scale || (depth === 0 && difference <= 1e-9 * scale)) return sum;
    if (depth === 0 || Number.isNaN(difference)) {
      throw new RangeError(`${NAME}: the integral does not converge; a singularity is on the path`);
    }
    return cxAdd(refine(piece, a, mid, left, depth - 1), refine(piece, mid, b, right, depth - 1));
  };
  let total: Cx = { re: 0, im: 0 };
  for (const piece of path.pieces) {
    total = cxAdd(total, refine(piece, 0, 1, panel(piece, 0, 1), MAX_DEPTH));
  }
  return total;
}

/**
 * Integral of `expr` along a contour of the complex plane (Mathematica
 * `ContourIntegrate[f, z in contour]`).
 *
 * For a closed contour the poles inside come from `functionPoles`, and the value is
 * `2 pi i sum winding * residue`. An adaptive quadrature along the contour checks it, and gives the
 * value itself when the integrand is not meromorphic inside (a branch cut, or an essential
 * singularity as in `exp(1/z)`) or when the contour is open.
 *
 * @param expr - The integrand, for example `'exp(z) / z^3'`
 * @param varName - The variable, for example `'z'`
 * @param contour - A circle `{ center, radius, turns }`, a polygon `{ points, closed }`, or an
 *   array of points (open unless the last point is the first one)
 * @throws RangeError when a pole lies on the contour, or the integral does not converge
 *
 * @example
 * // 2 pi i / 2! = 3.141592653589793i
 * contourIntegrate('exp(z) / z^3', 'z', { center: 0, radius: 1 }).value
 */
export function contourIntegrate(
  expr: string,
  varName: string,
  contour: CirclePath | PolygonPath | readonly (number | Complex)[]
): ContourIntegrateResult {
  if (typeof expr !== 'string') {
    throw new TypeError(`${NAME}: expr must be a string, got ${typeof expr}`);
  }
  if (typeof varName !== 'string' || varName.trim() === '') {
    throw new TypeError(`${NAME}: the variable name must be a non-empty string`);
  }
  const path = readPath(contour);
  const f = compileAnalytic(NAME, expr, varName);
  let poles: FunctionPole[] | undefined;
  try {
    poles = functionPoles(expr, varName, { region: path.region });
  } catch (error) {
    // The poles are not known; the quadrature below needs none.
    if (!(error instanceof RangeError)) throw error;
  }
  const size = Math.max(...path.region.re.map(Math.abs), ...path.region.im.map(Math.abs));
  for (const { location } of poles ?? []) {
    if (path.distance(location) < 1e-12 * (1 + size)) {
      throw new RangeError(`${NAME}: the pole at ${location.toString()} lies on the contour`);
    }
  }
  const numeric = quadrature(f, path);
  const enclosed = path.closed
    ? (poles ?? [])
        .map((pole) => ({ ...pole, winding: path.winding(pole.location) }))
        .filter((pole) => pole.winding !== 0)
    : [];
  if (path.closed && poles !== undefined) {
    let sum: Cx = { re: 0, im: 0 };
    let largest = 0;
    for (const { residue, winding } of enclosed) {
      sum = cxAdd(sum, cxScale(residue, winding));
      largest = Math.max(largest, cxAbs(residue) * Math.abs(winding));
    }
    const value = { re: 0 - 2 * Math.PI * sum.im, im: 2 * Math.PI * sum.re };
    let along = 0;
    for (const piece of path.pieces) {
      for (const t of [0.1, 0.5, 0.9]) along += cxAbs(cxMul(f(piece.at(t)), piece.slope(t)));
    }
    if (cxAbs(cxSub(value, numeric)) <= 1e-9 * (along + largest)) {
      return { value: new Complex(value.re, value.im), method: 'residues', enclosed };
    }
  }
  return { value: new Complex(numeric.re, numeric.im), method: 'quadrature', enclosed };
}
