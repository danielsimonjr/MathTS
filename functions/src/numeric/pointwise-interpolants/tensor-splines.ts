/**
 * Tensor-product splines and piecewise polynomials in any number of
 * dimensions: `NdBSpline` and `NdPPoly` (SciPy names).
 */

import { BSpline } from '../splines-and-interpolation/bspline-ops.js';
import type { GridNDArray } from '../splines-and-interpolation/grid-nd.js';
import {
  assertFiniteArray,
  assertNonDecreasing,
  assertStrictIncreasing,
  isNestedSequence,
  isNumericSequence,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from '../splines-and-interpolation/helpers.js';
import { evalBSplineBasisOrder } from '../splines-and-interpolation/knots.js';

/** Dense row-major array. */
interface Block {
  shape: number[];
  data: Float64Array;
}

const product = (v: readonly number[]): number => v.reduce((a, b) => a * b, 1);

/** Flatten a rectangular nested array. */
function toBlock(fnName: string, value: GridNDArray): Block {
  const shape: number[] = [];
  let probe: unknown = value;
  while (Array.isArray(probe) || ArrayBuffer.isView(probe)) {
    const list = probe as ArrayLike<unknown>;
    shape.push(list.length);
    if (list.length === 0) throw new RangeError(`${fnName}: the coefficient array c is empty`);
    probe = list[0];
  }
  const data = new Float64Array(product(shape));
  let at = 0;
  const walk = (node: unknown, axis: number): void => {
    if (axis === shape.length) {
      if (typeof node !== 'number') throw new TypeError(`${fnName}: c must hold numbers`);
      data[at++] = node;
      return;
    }
    const list = node as ArrayLike<unknown>;
    if (!(Array.isArray(node) || ArrayBuffer.isView(node)) || list.length !== shape[axis]) {
      throw new RangeError(`${fnName}: c must be a rectangular array`);
    }
    for (let i = 0; i < list.length; i++) walk(list[i], axis + 1);
  };
  walk(value, 0);
  return { shape, data };
}

/** Nested arrays from a dense block. */
function fromBlock({ shape, data }: Block): GridNDArray {
  let at = 0;
  const build = (axis: number): GridNDArray =>
    axis === shape.length ? data[at++] : Array.from({ length: shape[axis] }, () => build(axis + 1));
  return build(0);
}

/** Apply a linear map to every line along one axis. */
function mapAxis(
  block: Block,
  axis: number,
  map: (line: Float64Array) => ArrayLike<number>
): Block {
  const { shape, data } = block;
  const size = shape[axis];
  const stride = product(shape.slice(axis + 1));
  const outer = product(shape.slice(0, axis));
  let next: Float64Array | null = null;
  let nextSize = 0;
  for (let o = 0; o < outer; o++) {
    for (let s = 0; s < stride; s++) {
      const line = new Float64Array(size);
      for (let i = 0; i < size; i++) line[i] = data[(o * size + i) * stride + s];
      const mapped = map(line);
      if (next === null) {
        nextSize = mapped.length;
        next = new Float64Array(outer * nextSize * stride);
      }
      for (let i = 0; i < nextSize; i++) next[(o * nextSize + i) * stride + s] = mapped[i];
    }
  }
  const out = [...shape];
  out[axis] = nextSize;
  return { shape: out, data: next ?? new Float64Array(0) };
}

/** Move two axes to the front, keeping the order of the others. */
function bringToFront(block: Block, first: number, second: number): Block {
  const rest = block.shape.map((_, i) => i).filter((i) => i !== first && i !== second);
  return permute(block, [first, second, ...rest]);
}

function permute({ shape, data }: Block, order: readonly number[]): Block {
  const strides = shape.map((_, i) => product(shape.slice(i + 1)));
  const outShape = order.map((i) => shape[i]);
  const out = new Float64Array(data.length);
  const index = new Array<number>(shape.length).fill(0);
  for (let at = 0; at < out.length; at++) {
    let from = 0;
    for (let i = 0; i < order.length; i++) from += index[i] * strides[order[i]];
    out[at] = data[from];
    for (let i = order.length - 1; i >= 0; i--) {
      if (++index[i] < outShape[i]) break;
      index[i] = 0;
    }
  }
  return { shape: outShape, data: out };
}

/** Read one point or an array of points of dimension `d`. */
function readQuery(
  fnName: string,
  xi: SplineVectorInput | readonly (readonly number[])[],
  d: number
): { pts: number[][]; single: boolean } {
  const single = !isNestedSequence(xi) && (xi as ArrayLike<number>).length !== 0;
  const pts = single
    ? [toNumericArray(fnName, xi as SplineVectorInput, 'xi')]
    : toNumericMatrix(fnName, xi as readonly (readonly number[])[], 'xi');
  if (pts.some((p) => p.length !== d)) {
    throw new RangeError(`${fnName}: every point must have ${d} coordinates`);
  }
  return { pts, single };
}

function readOrders(fnName: string, nu: readonly number[], d: number, signed: boolean): number[] {
  if (!Array.isArray(nu) || nu.length !== d) {
    throw new RangeError(`${fnName}: nu must have ${d} entries`);
  }
  if (nu.some((v) => !Number.isInteger(v) || (!signed && v < 0))) {
    throw new RangeError(`${fnName}: nu must hold ${signed ? '' : 'non-negative '}integers`);
  }
  return [...nu];
}

/** Shape a list of result rows by the trailing dimensions of the coefficients. */
function shapeResults(rows: Float64Array[], trailing: number[], single: boolean): GridNDArray {
  const out = rows.map((data) => fromBlock({ shape: trailing, data }));
  return single ? out[0] : out;
}

/** Options for the evaluation of {@link NdBSpline} and {@link NdPPoly}. */
export interface NdEvaluateOptions {
  /** Derivative order per dimension (default all `0`). */
  nu?: readonly number[];
  /** Continue the outer pieces outside the base box; otherwise return `NaN`. */
  extrapolate?: boolean;
}

/**
 * Tensor-product B-spline in any number of dimensions (SciPy `NdBSpline`).
 *
 * `f(x1, ..., xd) = sum c[i1]...[id] B_i1(x1) ... B_id(xd)`. Extra trailing
 * dimensions of `c` make the function array-valued.
 *
 * @example
 * // x * y on the unit square
 * const f = new NdBSpline([[0, 0, 1, 1], [0, 0, 1, 1]], [[0, 0], [0, 1]], 1);
 * f.evaluate([0.5, 0.25]); // 0.125
 */
export class NdBSpline {
  /** Knot vectors, one per dimension. */
  public readonly t: readonly number[][];
  /** Degrees, one per dimension. */
  public readonly k: readonly number[];
  /** Default for the evaluation outside the base box. */
  public readonly extrapolate: boolean;
  private readonly block: Block;

  /**
   * Create the spline from knots and coefficients.
   *
   * @param t - Knot vectors, one per dimension
   * @param c - Coefficients `[n1]...[nd]` with optional trailing dimensions
   * @param k - Degree, or one degree per dimension
   * @param extrapolate - Continue the outer pieces outside the base box (default `true`)
   */
  public constructor(
    t: readonly SplineVectorInput[],
    c: GridNDArray,
    k: number | readonly number[],
    extrapolate = true
  ) {
    const fnName = 'NdBSpline';
    const { knots, degrees } = readNdKnots(fnName, t, k);
    const block = toBlock(fnName, c);
    if (block.shape.length < knots.length) {
      throw new RangeError(`${fnName}: c must have at least ${knots.length} dimensions`);
    }
    assertFiniteArray(fnName, Array.from(block.data), 'c');
    knots.forEach((td, d) => {
      const n = td.length - degrees[d] - 1;
      if (block.shape[d] !== n) {
        throw new RangeError(
          `${fnName}: dimension ${d} needs ${n} coefficients, got ${block.shape[d]}`
        );
      }
    });
    this.t = knots;
    this.k = degrees;
    this.extrapolate = extrapolate;
    this.block = block;
  }

  /** Coefficients as nested arrays. */
  public get c(): GridNDArray {
    return fromBlock(this.block);
  }

  /**
   * Values or partial derivatives.
   *
   * @param xi - One point of `d` numbers, or an array of points
   * @param options - `nu`, `extrapolate`
   */
  public evaluate(
    xi: SplineVectorInput | readonly (readonly number[])[],
    options: NdEvaluateOptions = {}
  ): GridNDArray {
    const fnName = 'NdBSpline.evaluate';
    const d = this.t.length;
    const extrapolate = options.extrapolate ?? this.extrapolate;
    if (options.nu !== undefined) {
      const nu = readOrders(fnName, options.nu, d, false);
      if (nu.some((v) => v > 0)) {
        return this.derivative(nu).evaluate(xi, { extrapolate });
      }
    }
    const { pts, single } = readQuery(fnName, xi, d);
    const { shape, data } = this.block;
    const trailing = shape.slice(d);
    const width = product(trailing);
    const strides = shape.map((_, i) => product(shape.slice(i + 1)));
    const rows = pts.map((p) => {
      const out = new Float64Array(width);
      const outside = p.some((v, i) => v < this.t[i][this.k[i]] || v > this.t[i][shape[i]]);
      if (p.some(Number.isNaN) || (outside && !extrapolate)) return out.fill(NaN);
      const bases = p.map((v, i) => evalBSplineBasisOrder(this.t[i], this.k[i] + 1, v));
      const walk = (axis: number, offset: number, weight: number): void => {
        if (axis === d) {
          for (let q = 0; q < width; q++) out[q] += weight * data[offset + q];
          return;
        }
        const { span, values } = bases[axis];
        values.forEach((b, r) => {
          walk(axis + 1, offset + (span - this.k[axis] + r) * strides[axis], weight * b);
        });
      };
      walk(0, 0, 1);
      return out;
    });
    return shapeResults(rows, trailing, single);
  }

  /**
   * Partial derivative as a new spline.
   *
   * @param nu - Non-negative order per dimension
   */
  public derivative(nu: readonly number[]): NdBSpline {
    const orders = readOrders('NdBSpline.derivative', nu, this.t.length, false);
    let block = this.block;
    const t = this.t.map((v) => [...v]);
    const k = [...this.k];
    orders.forEach((order, axis) => {
      if (order === 0) return;
      const knots = t[axis];
      const degree = k[axis];
      let reduced = knots;
      block = mapAxis(block, axis, (line) => {
        const s = new BSpline(knots, line, degree).derivative(order);
        reduced = s.t;
        return s.c;
      });
      t[axis] = reduced;
      k[axis] = Math.max(degree - order, 0);
    });
    return new NdBSpline(t, fromBlock(block), k, this.extrapolate);
  }

  /**
   * Matrix of the basis functions at given points (SciPy `NdBSpline.design_matrix`,
   * which returns the same matrix in sparse form).
   *
   * @param xvals - Points `[m][d]`
   * @param t - Knot vectors
   * @param k - Degree, or one degree per dimension
   * @param extrapolate - Accept points outside the base box (default `true`)
   * @returns `m` rows; the columns are the coefficients in row-major order
   */
  public static designMatrix(
    xvals: readonly (readonly number[])[],
    t: readonly SplineVectorInput[],
    k: number | readonly number[],
    extrapolate = true
  ): number[][] {
    const fnName = 'NdBSpline.designMatrix';
    const { knots, degrees } = readNdKnots(fnName, t, k);
    const { pts } = readQuery(fnName, xvals, knots.length);
    const sizes = knots.map((v, i) => v.length - degrees[i] - 1);
    return pts.map((p) => {
      assertFiniteArray(fnName, p, 'xvals');
      let row = [1];
      p.forEach((v, i) => {
        if (!extrapolate && (v < knots[i][degrees[i]] || v > knots[i][sizes[i]])) {
          throw new RangeError(`${fnName}: ${v} is outside the base interval of dimension ${i}`);
        }
        const { span, values } = evalBSplineBasisOrder(knots[i], degrees[i] + 1, v);
        const line = new Array<number>(sizes[i]).fill(0);
        values.forEach((b, r) => {
          line[span - degrees[i] + r] = b;
        });
        row = row.flatMap((a) => line.map((b) => a * b));
      });
      return row;
    });
  }
}

function readNdKnots(
  fnName: string,
  t: readonly SplineVectorInput[],
  k: number | readonly number[]
): { knots: number[][]; degrees: number[] } {
  if (!Array.isArray(t) || t.length === 0 || !t.every((v) => isNumericSequence(v))) {
    throw new TypeError(`${fnName}: t must be an array of knot vectors`);
  }
  const degrees = typeof k === 'number' ? t.map(() => k) : [...k];
  if (degrees.length !== t.length || degrees.some((v) => !Number.isInteger(v) || v < 0)) {
    throw new RangeError(`${fnName}: k must give a non-negative integer degree per dimension`);
  }
  const knots = t.map((v, d) => {
    const arr = toNumericArray(fnName, v, `t[${d}]`);
    assertNonDecreasing(fnName, arr, 2 * degrees[d] + 2, `t[${d}]`);
    if (!(arr[degrees[d]] < arr[arr.length - degrees[d] - 1])) {
      throw new RangeError(`${fnName}: the base interval of dimension ${d} is empty`);
    }
    return arr;
  });
  return { knots, degrees };
}

/** Coefficient lines of a one-dimensional piecewise polynomial, `line[order * pieces + piece]`. */
type PieceMap = (at: (order: number, piece: number) => number) => number[][];

/**
 * Piecewise polynomial on a grid of boxes in any number of dimensions (SciPy `NdPPoly`).
 *
 * `c` has the shape `[k1]...[kd][m1]...[md]` with optional trailing dimensions:
 * first the powers in descending order, then the boxes. In each box the
 * polynomial is in the local coordinates `x_i - left_i`.
 *
 * @example
 * // f(x, y) = x * y on one box: powers (1, 0) x (1, 0)
 * const f = new NdPPoly([[[[1]], [[0]]], [[[0]], [[0]]]], [[0, 2], [0, 2]]);
 * f.evaluate([1.5, 0.5]); // 0.75
 * f.integrate([[0, 2], [0, 2]]); // 4
 */
export class NdPPoly {
  /** Breakpoints, one strictly increasing array per dimension. */
  public readonly x: readonly number[][];
  /** Default for the evaluation outside the grid. */
  public readonly extrapolate: boolean;
  private readonly block: Block;

  /**
   * Create the piecewise polynomial from its coefficients.
   *
   * @param c - Coefficients `[k1]...[kd][m1]...[md]` with optional trailing dimensions
   * @param x - Breakpoints: `m_i + 1` strictly increasing numbers per dimension
   * @param extrapolate - Continue the outer pieces outside the grid (default `true`)
   */
  public constructor(c: GridNDArray, x: readonly SplineVectorInput[], extrapolate = true) {
    const fnName = 'NdPPoly';
    if (!Array.isArray(x) || x.length === 0 || !x.every((v) => isNumericSequence(v))) {
      throw new TypeError(`${fnName}: x must be an array of breakpoint vectors`);
    }
    const breaks = x.map((v, d) => {
      const arr = toNumericArray(fnName, v, `x[${d}]`);
      assertStrictIncreasing(fnName, arr, 2, `x[${d}]`);
      return arr;
    });
    const block = toBlock(fnName, c);
    const d = breaks.length;
    if (block.shape.length < 2 * d) {
      throw new RangeError(`${fnName}: c must have at least ${2 * d} dimensions`);
    }
    breaks.forEach((v, i) => {
      if (block.shape[d + i] !== v.length - 1) {
        throw new RangeError(
          `${fnName}: x[${i}] has ${v.length - 1} intervals, c has ${block.shape[d + i]}`
        );
      }
    });
    this.x = breaks;
    this.extrapolate = extrapolate;
    this.block = block;
  }

  /** Coefficients as nested arrays. */
  public get c(): GridNDArray {
    return fromBlock(this.block);
  }

  private with(block: Block, x: readonly number[][] = this.x): NdPPoly {
    return new NdPPoly(fromBlock(block), x, this.extrapolate);
  }

  /**
   * Values or partial derivatives.
   *
   * @param xi - One point of `d` numbers, or an array of points
   * @param options - `nu`, `extrapolate`
   */
  public evaluate(
    xi: SplineVectorInput | readonly (readonly number[])[],
    options: NdEvaluateOptions = {}
  ): GridNDArray {
    const fnName = 'NdPPoly.evaluate';
    const d = this.x.length;
    const extrapolate = options.extrapolate ?? this.extrapolate;
    const nu = readOrders(fnName, options.nu ?? this.x.map(() => 0), d, false);
    const { pts, single } = readQuery(fnName, xi, d);
    const { shape, data } = this.block;
    const trailing = shape.slice(2 * d);
    const width = product(trailing);
    const strides = shape.map((_, i) => product(shape.slice(i + 1)));
    const rows = pts.map((p) => {
      const out = new Float64Array(width);
      const outside = p.some((v, i) => v < this.x[i][0] || v > this.x[i][this.x[i].length - 1]);
      if (p.some(Number.isNaN) || (outside && !extrapolate)) return out.fill(NaN);
      let base = 0;
      const powers = p.map((v, i) => {
        const x = this.x[i];
        let piece = 0;
        while (piece < x.length - 2 && v >= x[piece + 1]) piece++;
        base += piece * strides[d + i];
        return descendingPowers(shape[i], v - x[piece], nu[i]);
      });
      const walk = (axis: number, offset: number, weight: number): void => {
        if (weight === 0) return;
        if (axis === d) {
          for (let q = 0; q < width; q++) out[q] += weight * data[offset + q];
          return;
        }
        powers[axis].forEach((w, r) => walk(axis + 1, offset + r * strides[axis], weight * w));
      };
      walk(0, base, 1);
      return out;
    });
    return shapeResults(rows, trailing, single);
  }

  /** Apply a map to all one-dimensional pieces along a dimension. */
  private mapPieces(axis: number, map: PieceMap): Block {
    const d = this.x.length;
    const front = bringToFront(this.block, axis, d + axis);
    const [orders, pieces, ...rest] = front.shape;
    const merged: Block = { shape: [orders * pieces, ...rest], data: front.data };
    let outOrders = 0;
    let outPieces = 0;
    const mapped = mapAxis(merged, 0, (line) => {
      const next = map((order, piece) => line[order * pieces + piece]);
      outOrders = next.length;
      outPieces = next[0].length;
      return next.flat();
    });
    const shape = [outOrders, outPieces, ...rest];
    // Undo the permutation of bringToFront.
    const order = this.block.shape.map((_, i) => i).filter((i) => i !== axis && i !== d + axis);
    const position = this.block.shape.map((_, i) =>
      i === axis ? 0 : i === d + axis ? 1 : order.indexOf(i) + 2
    );
    return permute({ shape, data: mapped.data }, position);
  }

  /**
   * Partial derivative as a new piecewise polynomial; it can be discontinuous.
   *
   * @param nu - Order per dimension; a negative order gives an antiderivative
   */
  public derivative(nu: readonly number[]): NdPPoly {
    const orders = readOrders('NdPPoly.derivative', nu, this.x.length, true);
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- start of a fold over the axes
    let result: NdPPoly = this;
    orders.forEach((order, axis) => {
      if (order === 0) return;
      const breaks = this.x[axis];
      const pieces = breaks.length - 1;
      const size = result.block.shape[axis];
      result = result.with(
        result.mapPieces(axis, (at) =>
          order > 0
            ? differentiatePieces(at, size, pieces, order)
            : integratePieces(at, size, breaks, -order)
        )
      );
    });
    return result;
  }

  /**
   * Antiderivative as a new, continuous piecewise polynomial.
   *
   * @param nu - Order per dimension; a negative order gives a derivative
   */
  public antiderivative(nu: readonly number[]): NdPPoly {
    const orders = readOrders('NdPPoly.antiderivative', nu, this.x.length, true);
    return this.derivative(orders.map((v) => -v));
  }

  /**
   * Definite integral over one dimension.
   *
   * @param a - Lower limit
   * @param b - Upper limit
   * @param axis - Dimension of the integration, negative from the end
   * @param extrapolate - Continue the outer pieces outside the grid; otherwise a limit outside
   *   gives `NaN` (default as in the constructor)
   * @returns A piecewise polynomial in the remaining dimensions, or the value for one dimension
   */
  public integrate_1d(
    a: number,
    b: number,
    axis: number,
    extrapolate: boolean = this.extrapolate
  ): NdPPoly | GridNDArray {
    const fnName = 'NdPPoly.integrate_1d';
    const d = this.x.length;
    if (!Number.isInteger(axis) || axis < -d || axis >= d) {
      throw new RangeError(`${fnName}: axis must be an integer in [${-d}, ${d - 1}]`);
    }
    if (typeof a !== 'number' || typeof b !== 'number') {
      throw new TypeError(`${fnName}: the limits must be numbers`);
    }
    const at = axis < 0 ? axis + d : axis;
    const reduced = this.integrateBlock(at, a, b, extrapolate);
    if (d === 1) return fromBlock(reduced);
    return new NdPPoly(
      fromBlock(reduced),
      this.x.filter((_, i) => i !== at),
      extrapolate
    );
  }

  private integrateBlock(axis: number, a: number, b: number, extrapolate: boolean): Block {
    const breaks = this.x[axis];
    const pieces = breaks.length - 1;
    const size = this.block.shape[axis];
    const inside = (v: number): boolean => v >= breaks[0] && v <= breaks[pieces];
    const valid = !Number.isNaN(a + b) && (extrapolate || (inside(a) && inside(b)));
    const block = this.mapPieces(axis, (at) => {
      if (!valid) return [[NaN]];
      const anti = integratePieces(at, size, breaks, 1);
      const value = (v: number): number => {
        let piece = 0;
        while (piece < pieces - 1 && v >= breaks[piece + 1]) piece++;
        let acc = 0;
        for (const row of anti) acc = acc * (v - breaks[piece]) + row[piece];
        return acc;
      };
      return [[value(b) - value(a)]];
    });
    const d = this.x.length;
    return { shape: block.shape.filter((_, i) => i !== axis && i !== d + axis), data: block.data };
  }

  /**
   * Definite integral over a box.
   *
   * @param ranges - Limits `[a, b]` per dimension
   * @param extrapolate - As in {@link integrate_1d}
   */
  public integrate(
    ranges: readonly (readonly [number, number])[],
    extrapolate: boolean = this.extrapolate
  ): GridNDArray {
    if (!Array.isArray(ranges) || ranges.length !== this.x.length) {
      throw new RangeError(`NdPPoly.integrate: ranges must have ${this.x.length} entries`);
    }
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- start of a fold over the axes
    let current: NdPPoly | GridNDArray = this;
    for (const [a, b] of ranges) {
      current = (current as NdPPoly).integrate_1d(a, b, 0, extrapolate);
    }
    return current as GridNDArray;
  }
}

/** Factors of the descending coefficients for the `nu`-th derivative at the offset `s`. */
function descendingPowers(size: number, s: number, nu: number): number[] {
  return Array.from({ length: size }, (_, r) => {
    const power = size - 1 - r;
    if (power < nu) return 0;
    let factor = 1;
    for (let q = 0; q < nu; q++) factor *= power - q;
    return factor * s ** (power - nu);
  });
}

function differentiatePieces(
  at: (order: number, piece: number) => number,
  size: number,
  pieces: number,
  nu: number
): number[][] {
  if (size <= nu) return [new Array<number>(pieces).fill(0)];
  return Array.from({ length: size - nu }, (_, r) => {
    let factor = 1;
    for (let q = 0; q < nu; q++) factor *= size - 1 - r - q;
    return Array.from({ length: pieces }, (__, p) => factor * at(r, p));
  });
}

/** Repeated antiderivative that is continuous and vanishes at the first breakpoint. */
function integratePieces(
  at: (order: number, piece: number) => number,
  size: number,
  breaks: readonly number[],
  times: number
): number[][] {
  const pieces = breaks.length - 1;
  let rows = Array.from({ length: size }, (_, r) =>
    Array.from({ length: pieces }, (__, p) => at(r, p))
  );
  for (let step = 0; step < times; step++) {
    const count = rows.length;
    const next = rows.map((row, r) => row.map((v) => v / (count - r)));
    const constants = [0];
    for (let p = 0; p < pieces - 1; p++) {
      const h = breaks[p + 1] - breaks[p];
      let acc = 0;
      for (const row of next) acc = (acc + row[p]) * h;
      constants.push(acc + constants[p]);
    }
    next.push(constants);
    rows = next;
  }
  return rows;
}
