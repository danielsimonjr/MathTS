/**
 * Interpolants through nodes: the Krogh (Hermite) polynomial, the pole-free
 * Floater-Hormann rational function, Bulirsch-Stoer rational extrapolation,
 * the Thiele continued fraction, and nearest-neighbour interpolation.
 */

import { KDTree } from '@danielsimonjr/mathts-geometry';
import {
  assertFiniteArray,
  isNestedSequence,
  toNumericArray,
  toNumericMatrix,
  type SplineVectorInput,
} from '../splines-and-interpolation/helpers.js';
import {
  barycentricPolyDesc,
  complexPolyRootsDesc,
  type ComplexRoot,
} from '../splines-and-interpolation/rational-and-barycentric.js';
import { readNodeValues, type NodeValues } from './value-columns.js';

function factorial(n: number): number {
  let f = 1;
  for (let i = 2; i <= n; i++) f *= i;
  return f;
}

/**
 * Interpolating polynomial through nodes with optional derivative values
 * (SciPy `KroghInterpolator`).
 *
 * A node that occurs `r` times in a row prescribes the value and the first
 * `r - 1` derivatives there, in that order. Values can be vectors (one row per
 * node). The method loses accuracy above a degree of about 30.
 *
 * @example
 * // p(0) = 0, p'(0) = 2, p(1) = 3
 * const p = new KroghInterpolator([0, 0, 1], [0, 2, 3]);
 * p.evaluate(2); // 8, because p(x) = x^2 + 2 x
 */
export class KroghInterpolator {
  /** Nodes. */
  public readonly xi: readonly number[];
  private readonly coef: number[][];
  private readonly scalar: boolean;

  /**
   * Interpolate the values and derivatives.
   *
   * @param xi - Nodes; equal nodes must be adjacent
   * @param yi - Values and derivatives, `xi.length` numbers or rows
   */
  public constructor(xi: SplineVectorInput, yi: NodeValues) {
    const fnName = 'KroghInterpolator';
    const x = toNumericArray(fnName, xi, 'xi');
    if (x.length === 0) throw new RangeError(`${fnName}: xi must not be empty`);
    assertFiniteArray(fnName, x, 'xi');
    const { rows, scalar } = readNodeValues(fnName, yi, x.length);
    const n = x.length;
    const width = rows[0].length;
    const c: number[][] = [rows[0]];
    let column: number[][] = [];
    for (let k = 1; k < n; k++) {
      let s = 0;
      while (s < k && x[k - s - 1] === x[k]) s++;
      const next: number[][] = [rows[k].map((v) => v / factorial(s))];
      for (let i = 0; i < k - s; i++) {
        const h = x[i] - x[k];
        if (h === 0) throw new RangeError(`${fnName}: equal nodes must be adjacent`);
        const previous = s === 0 ? c[i] : column[i + 1];
        next.push(Array.from({ length: width }, (_, d) => (previous[d] - next[i][d]) / h));
      }
      // The next repeated node divides the differences of this one.
      column = next;
      c.push(next[k - s]);
    }
    this.xi = x;
    this.coef = c;
    this.scalar = scalar;
  }

  /** Derivatives of the orders `0 .. count - 1` at one point, `[order][component]`. */
  private taylor(x: number, count: number): number[][] {
    const n = this.coef.length;
    const width = this.coef[0].length;
    const out = Array.from({ length: count }, () => new Array<number>(width).fill(0));
    // Horner scheme on the Newton form, carrying the scaled derivatives along.
    for (let k = n - 1; k >= 0; k--) {
      const h = x - this.xi[k];
      for (let r = count - 1; r >= 0; r--) {
        for (let d = 0; d < width; d++) {
          out[r][d] = out[r][d] * h + (r > 0 ? out[r - 1][d] : this.coef[k][d]);
        }
      }
    }
    return out.map((row, r) => row.map((v) => v * factorial(r)));
  }

  /**
   * Values at one or more points.
   *
   * @param x - Point or points
   * @returns One value per point: a number, or a row for vector-valued data
   */
  public evaluate(x: number): number | number[];
  public evaluate(x: SplineVectorInput): number[] | number[][];
  public evaluate(x: number | SplineVectorInput): number | number[] | number[][] {
    return this.derivative(x, 0);
  }

  /**
   * One derivative at one or more points.
   *
   * @param x - Point or points
   * @param der - Order of the derivative (default `1`)
   */
  public derivative(x: number | SplineVectorInput, der = 1): number | number[] | number[][] {
    if (!Number.isInteger(der) || der < 0) {
      throw new RangeError('KroghInterpolator: der must be a non-negative integer');
    }
    return this.derivatives(x, der + 1)[der];
  }

  /**
   * All derivatives of the orders `0 .. der - 1` at one or more points.
   *
   * @param x - Point or points
   * @param der - Number of orders (default: the number of nodes, that is all nonzero ones)
   * @returns `[order]` for a point, `[order][point]` for an array; vector-valued data adds one
   *   more dimension
   */
  public derivatives(
    x: number | SplineVectorInput,
    der: number = this.xi.length
  ): (number | number[] | number[][])[] {
    if (!Number.isInteger(der) || der < 1) {
      throw new RangeError('KroghInterpolator: der must be a positive integer');
    }
    const shape = (row: number[]): number | number[] => (this.scalar ? row[0] : row);
    if (typeof x === 'number') return this.taylor(x, der).map(shape);
    const pts = toNumericArray('KroghInterpolator', x, 'x').map((v) => this.taylor(v, der));
    return Array.from({ length: der }, (_, r) => {
      const line = pts.map((p) => shape(p[r]));
      return line as number[] | number[][];
    });
  }
}

/**
 * Evaluate the Krogh interpolating polynomial once (SciPy `krogh_interpolate`).
 *
 * @param xi - Nodes; a repeated node prescribes derivatives, see {@link KroghInterpolator}
 * @param yi - Values and derivatives at the nodes
 * @param x - Point or points
 * @param der - Order of the derivative (default `0`), a list of orders, or `null` for all
 *   orders below the number of nodes
 * @returns Values, or one entry per order when `der` is a list or `null`
 *
 * @example
 * krogh_interpolate([0, 1, 2], [0, 1, 4], 3); // 9
 * krogh_interpolate([0, 1, 2], [0, 1, 4], 3, [1, 2]); // [6, 2]
 */
export function krogh_interpolate(
  xi: SplineVectorInput,
  yi: NodeValues,
  x: number | SplineVectorInput,
  der: number | readonly number[] | null = 0
): number | number[] | number[][] | (number | number[] | number[][])[] {
  const p = new KroghInterpolator(xi, yi);
  if (typeof der === 'number') return p.derivative(x, der);
  if (der === null) return p.derivatives(x);
  if (der.length === 0) return [];
  if (der.some((r) => !Number.isInteger(r) || r < 0)) {
    throw new RangeError('krogh_interpolate: der must hold non-negative integers');
  }
  const all = p.derivatives(x, Math.max(...der) + 1);
  return der.map((r) => all[r]);
}

/** Options for {@link FloaterHormannInterpolator}. */
export interface FloaterHormannOptions {
  /** Degree of the blended local polynomials, `0 <= d < n` (default `3`). */
  d?: number;
}

/**
 * Floater-Hormann rational interpolant (SciPy `FloaterHormannInterpolator`).
 *
 * The interpolant blends local polynomials of degree `d`. It has no real poles
 * and an approximation order of `h^(d+1)`. Nodes with a NaN or infinite value
 * are dropped, and repeated nodes count once.
 *
 * Reference: M. S. Floater, K. Hormann, Numer. Math. 107 (2007) 315-331.
 *
 * @example
 * const x = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
 * const r = new FloaterHormannInterpolator(x, x.map((v) => 1 / (1 + v * v)));
 * r.evaluate(0.5);
 */
export class FloaterHormannInterpolator {
  /** Nodes in use, sorted. */
  public readonly supportPoints: readonly number[];
  /** Barycentric weights. */
  public readonly weights: readonly number[];
  /** Degree of the local polynomials. */
  public readonly d: number;
  private readonly rows: number[][];
  private readonly scalar: boolean;

  /**
   * Compute the barycentric weights of the interpolant.
   *
   * @param points - Finite nodes in any order
   * @param values - Values at the nodes, numbers or rows
   * @param options - `d`
   */
  public constructor(
    points: SplineVectorInput,
    values: NodeValues,
    options: FloaterHormannOptions = {}
  ) {
    const fnName = 'FloaterHormannInterpolator';
    const x = toNumericArray(fnName, points, 'points');
    assertFiniteArray(fnName, x, 'points');
    const d = options.d ?? 3;
    if (!Number.isInteger(d) || d < 0 || d >= x.length) {
      throw new RangeError(`${fnName}: d must satisfy 0 <= d < ${x.length}`);
    }
    const read = readNodeValues(fnName, values, x.length, false);
    const order = x
      .map((_, i) => i)
      .filter((i) => read.rows[i].every((v) => Number.isFinite(v)))
      .sort((a, b) => x[a] - x[b] || a - b)
      .filter((i, q, all) => q === 0 || x[i] !== x[all[q - 1]]);
    const z = order.map((i) => x[i]);
    const n = z.length;
    if (n <= d) throw new RangeError(`${fnName}: only ${n} usable nodes for d = ${d}`);
    this.supportPoints = z;
    this.d = d;
    this.rows = order.map((i) => read.rows[i]);
    this.scalar = read.scalar;
    this.weights = z.map((zk, k) => {
      let sum = 0;
      for (let i = Math.max(k - d, 0); i <= Math.min(k, n - d - 1); i++) {
        let product = 1;
        for (let j = i; j <= i + d; j++) if (j !== k) product *= Math.abs(zk - z[j]);
        sum += 1 / product;
      }
      return (k - d) % 2 === 0 ? sum : -sum;
    });
  }

  private at(x: number): number[] {
    const { supportPoints: z, weights: w, rows } = this;
    const width = rows[0].length;
    if (Number.isNaN(x)) return new Array<number>(width).fill(NaN);
    const hit = z.indexOf(x);
    if (hit >= 0) return [...rows[hit]];
    const infinite = !Number.isFinite(x);
    const num = new Array<number>(width).fill(0);
    let den = 0;
    for (let j = 0; j < z.length; j++) {
      const q = infinite ? w[j] : w[j] / (x - z[j]);
      den += q;
      for (let c = 0; c < width; c++) num[c] += q * rows[j][c];
    }
    return num.map((v) => v / den);
  }

  /**
   * Values at one or more points; an infinite point gives the limit.
   *
   * @param x - Point or points
   */
  public evaluate(x: number | SplineVectorInput): number | number[] | number[][] {
    const shape = (row: number[]): number | number[] => (this.scalar ? row[0] : row);
    if (typeof x === 'number') return shape(this.at(x));
    const pts = toNumericArray('FloaterHormannInterpolator', x, 'x');
    return pts.map((v) => shape(this.at(v))) as number[] | number[][];
  }

  /**
   * Zeros of `sum_j q_j / (z - z_j)`, polished on the partial fractions.
   * `degree` is the largest possible degree of the numerator.
   */
  private partialFractionZeros(q: readonly number[], degree: number): ComplexRoot[] {
    const z = this.supportPoints;
    const n = z.length;
    if (n < 2) return [];
    const mid = (z[0] + z[n - 1]) / 2;
    const scale = (z[n - 1] - z[0]) / 2;
    const nodes = z.map((v) => (v - mid) / scale);
    const polynomial = barycentricPolyDesc(nodes, q).slice(-(degree + 1));
    return complexPolyRootsDesc(polynomial).map((start) => {
      let { re, im } = start;
      for (let iter = 0; iter < 8; iter++) {
        let gr = 0;
        let gi = 0;
        let dr = 0;
        let di = 0;
        for (let j = 0; j < n; j++) {
          const a = re - nodes[j];
          const m2 = a * a + im * im;
          if (m2 === 0) return { re: mid + scale * re, im: 0 };
          const ur = a / m2;
          const ui = -im / m2;
          gr += q[j] * ur;
          gi += q[j] * ui;
          dr -= q[j] * (ur * ur - ui * ui);
          di -= q[j] * 2 * ur * ui;
        }
        const d2 = dr * dr + di * di;
        if (!(d2 > 0)) break;
        const sr = (gr * dr + gi * di) / d2;
        const si = (gi * dr - gr * di) / d2;
        re -= sr;
        im -= si;
        if (Math.hypot(sr, si) <= 1e-16 * Math.hypot(re, im)) break;
      }
      return { re: mid + scale * re, im: scale * im };
    });
  }

  /** Poles of the interpolant; none of them is real. */
  public poles(): ComplexRoot[] {
    // The denominator has the degree n - 1 - d; the higher coefficients cancel.
    return this.partialFractionZeros(this.weights, this.weights.length - 1 - this.d);
  }

  /** Residues at {@link poles}, in the same order. Scalar data only. */
  public residues(): ComplexRoot[] {
    this.requireScalar('residues');
    const { supportPoints: z, weights: w, rows } = this;
    return this.poles().map((p) => {
      let nr = 0;
      let ni = 0;
      let dr = 0;
      let di = 0;
      for (let j = 0; j < z.length; j++) {
        const a = p.re - z[j];
        const m2 = a * a + p.im * p.im;
        const ur = a / m2;
        const ui = -p.im / m2;
        nr += w[j] * rows[j][0] * ur;
        ni += w[j] * rows[j][0] * ui;
        dr -= w[j] * (ur * ur - ui * ui);
        di -= w[j] * 2 * ur * ui;
      }
      const d2 = dr * dr + di * di;
      return { re: (nr * dr + ni * di) / d2, im: (ni * dr - nr * di) / d2 };
    });
  }

  /** Zeros of the interpolant. Scalar data only. */
  public roots(): ComplexRoot[] {
    this.requireScalar('roots');
    const terms = this.weights.map((w, j) => w * this.rows[j][0]);
    return this.partialFractionZeros(terms, terms.length - 1);
  }

  private requireScalar(method: string): void {
    if (!this.scalar) {
      throw new RangeError(`FloaterHormannInterpolator.${method}: only for scalar data`);
    }
  }
}

/** Nodes and values of the Mathcad functions: distinct, finite, equal length. */
function readNodes(
  fnName: string,
  vx: SplineVectorInput,
  vy: SplineVectorInput
): [number[], number[]] {
  const x = toNumericArray(fnName, vx, 'vx');
  const y = toNumericArray(fnName, vy, 'vy');
  if (x.length === 0 || x.length !== y.length) {
    throw new RangeError(`${fnName}: vx and vy must be non-empty and equally long`);
  }
  assertFiniteArray(fnName, x, 'vx');
  assertFiniteArray(fnName, y, 'vy');
  if (new Set(x).size !== x.length) throw new RangeError(`${fnName}: vx must be distinct`);
  return [x, y];
}

/**
 * Diagonal rational interpolation at a point after Bulirsch and Stoer
 * (Mathcad `rationalint`).
 *
 * @param vx - Distinct nodes
 * @param vy - Values
 * @param x - Point
 * @returns `[value, error estimate]`; the estimate is the last correction of the tableau
 * @throws RangeError when the interpolating function has a pole at `x`
 *
 * @example
 * // 1 / (1 + x) is reproduced exactly
 * rationalint([0, 1, 2], [1, 1 / 2, 1 / 3], 4)[0]; // 0.2
 */
export function rationalint(
  vx: SplineVectorInput,
  vy: SplineVectorInput,
  x: number
): [number, number] {
  const fnName = 'rationalint';
  const [xs, ys] = readNodes(fnName, vx, vy);
  if (typeof x !== 'number') throw new TypeError(`${fnName}: x must be a number`);
  if (Number.isNaN(x)) return [NaN, NaN];
  const n = xs.length;
  const hit = xs.indexOf(x);
  if (hit >= 0) return [ys[hit], 0];
  let nearest = 0;
  for (let i = 1; i < n; i++) if (Math.abs(x - xs[i]) < Math.abs(x - xs[nearest])) nearest = i;
  const c = [...ys];
  const d = [...ys];
  let value = ys[nearest--];
  let correction = 0;
  for (let m = 1; m < n; m++) {
    for (let i = 0; i < n - m; i++) {
      const w = c[i + 1] - d[i];
      const t = ((xs[i] - x) * d[i]) / (xs[i + m] - x);
      const den = t - c[i + 1];
      if (den === 0) {
        // Two equal entries give a zero correction; anything else is a pole.
        if (w !== 0) throw new RangeError(`${fnName}: the interpolating function has a pole at x`);
        c[i] = 0;
        d[i] = 0;
      } else {
        d[i] = (c[i + 1] * w) / den;
        c[i] = (t * w) / den;
      }
    }
    correction = 2 * (nearest + 1) < n - m ? c[nearest + 1] : d[nearest--];
    value += correction;
  }
  return [value, Math.abs(correction)];
}

/**
 * Coefficients of the Thiele continued fraction through the given points
 * (Mathcad `Thielecoeff`).
 *
 * They are the inverse differences `a` of
 * `y = a0 + (x - x0) / (a1 + (x - x1) / (a2 + ...))`. When the points lie on a
 * rational function of lower degree, the list ends as soon as the fraction
 * reproduces all points.
 *
 * @param vx - Distinct nodes
 * @param vy - Values
 * @returns Coefficients for {@link Thiele}
 * @throws RangeError when an inverse difference is infinite, for example for equal adjacent
 *   values; another order of the points can help
 *
 * @example
 * Thielecoeff([0, 1, 2], [1, 1 / 2, 1 / 3]); // [1, -2, -1]
 */
export function Thielecoeff(vx: SplineVectorInput, vy: SplineVectorInput): number[] {
  const fnName = 'Thielecoeff';
  const [x, y] = readNodes(fnName, vx, vy);
  let column = [...y];
  const out = [y[0]];
  for (let k = 1; k < x.length; k++) {
    const rest = column.slice(1).map((v) => v - column[0]);
    if (rest.every((v) => v === 0)) break;
    column = rest.map((v, i) => {
      if (v === 0) {
        throw new RangeError(
          `${fnName}: point ${k + i} gives an infinite inverse difference; reorder the points`
        );
      }
      return (x[k + i] - x[k - 1]) / v;
    });
    out.push(column[0]);
  }
  return out;
}

/**
 * Value of a Thiele continued fraction (Mathcad `Thiele`).
 *
 * @param vx - Nodes that were given to {@link Thielecoeff}
 * @param coeff - Coefficients from {@link Thielecoeff}
 * @param x - Point or points
 * @returns The interpolated value or values
 *
 * @example
 * const vx = [0, 1, 2];
 * Thiele(vx, Thielecoeff(vx, [1, 1 / 2, 1 / 3]), 4); // 0.2
 */
export function Thiele(vx: SplineVectorInput, coeff: SplineVectorInput, x: number): number;
export function Thiele(
  vx: SplineVectorInput,
  coeff: SplineVectorInput,
  x: SplineVectorInput
): number[];
export function Thiele(
  vx: SplineVectorInput,
  coeff: SplineVectorInput,
  x: number | SplineVectorInput
): number | number[] {
  const fnName = 'Thiele';
  const nodes = toNumericArray(fnName, vx, 'vx');
  const a = toNumericArray(fnName, coeff, 'coeff');
  if (a.length === 0 || a.length > nodes.length) {
    throw new RangeError(`${fnName}: coeff must have 1 to vx.length entries`);
  }
  assertFiniteArray(fnName, nodes, 'vx');
  assertFiniteArray(fnName, a, 'coeff');
  const at = (v: number): number => {
    let acc = a[a.length - 1];
    for (let i = a.length - 2; i >= 0; i--)
      acc = v === nodes[i] ? a[i] : a[i] + (v - nodes[i]) / acc;
    return acc;
  };
  return typeof x === 'number' ? at(x) : toNumericArray(fnName, x, 'x').map(at);
}

/** Options for {@link NearestNDInterpolator}. */
export interface NearestNDInterpolatorOptions {
  /** Scale every coordinate to unit range first (default `false`). */
  rescale?: boolean;
  /** Options of the k-d tree. */
  tree_options?: {
    /** Largest number of points in a leaf (default `10`). */
    leafsize?: number;
  };
}

/** Options for {@link NearestNDInterpolator.evaluate}. */
export interface NearestQueryOptions {
  /** Minkowski norm, `1 <= p <= Infinity` (default `2`). */
  p?: number;
  /** Points without a neighbour closer than this distance get `NaN` (default no bound). */
  distance_upper_bound?: number;
}

/**
 * Nearest-neighbour interpolation of scattered data in any dimension
 * (SciPy `NearestNDInterpolator`).
 *
 * @example
 * const f = new NearestNDInterpolator([[0, 0], [1, 0], [0, 1]], [10, 20, 30]);
 * f.evaluate([[0.9, 0.2], [0.1, 0.8]]); // [20, 30]
 */
export class NearestNDInterpolator {
  private readonly tree: KDTree;
  private readonly rows: number[][];
  private readonly scalar: boolean;
  private readonly offset: number[];
  private readonly scale: number[];

  /**
   * Store the data points.
   *
   * @param x - Data points `[n][d]`
   * @param y - Values: `n` numbers or rows
   * @param options - `rescale`, `tree_options`
   */
  public constructor(
    x: readonly (readonly number[])[],
    y: NodeValues,
    options: NearestNDInterpolatorOptions = {}
  ) {
    const fnName = 'NearestNDInterpolator';
    const pts = toNumericMatrix(fnName, x, 'x');
    if (pts.length === 0 || pts[0].length === 0) {
      throw new RangeError(`${fnName}: x must hold at least one point`);
    }
    pts.forEach((p) => assertFiniteArray(fnName, p, 'x'));
    const { rows, scalar } = readNodeValues(fnName, y, pts.length, false);
    const d = pts[0].length;
    this.offset = new Array<number>(d).fill(0);
    this.scale = new Array<number>(d).fill(1);
    if (options.rescale === true) {
      for (let j = 0; j < d; j++) {
        let lo = Infinity;
        let hi = -Infinity;
        let sum = 0;
        for (const p of pts) {
          lo = Math.min(lo, p[j]);
          hi = Math.max(hi, p[j]);
          sum += p[j];
        }
        this.offset[j] = sum / pts.length;
        if (hi > lo) this.scale[j] = hi - lo;
      }
    }
    this.tree = new KDTree(
      pts.map((p) => this.normalise(p)),
      options.tree_options?.leafsize ?? 10
    );
    this.rows = rows;
    this.scalar = scalar;
  }

  private normalise(p: readonly number[]): number[] {
    return p.map((v, j) => (v - this.offset[j]) / this.scale[j]);
  }

  /**
   * Values of the nearest data points.
   *
   * @param xi - One point of `d` numbers, or an array of points
   * @param options - `p`, `distance_upper_bound` (measured after rescaling)
   * @returns One value (number or row) per point
   */
  public evaluate(
    xi: SplineVectorInput | readonly (readonly number[])[],
    options: NearestQueryOptions = {}
  ): number | number[] | number[][] {
    const fnName = 'NearestNDInterpolator.evaluate';
    const single = !isNestedSequence(xi) && (xi as ArrayLike<number>).length !== 0;
    const pts = single
      ? [toNumericArray(fnName, xi as SplineVectorInput, 'xi')]
      : toNumericMatrix(fnName, xi as readonly (readonly number[])[], 'xi');
    const width = this.rows[0].length;
    const out = pts.map((p) => {
      if (p.length !== this.offset.length) {
        throw new RangeError(`${fnName}: points must have ${this.offset.length} coordinates`);
      }
      assertFiniteArray(fnName, p, 'xi');
      const { indices } = this.tree.query([this.normalise(p)], {
        k: 1,
        p: options.p ?? 2,
        distance_upper_bound: options.distance_upper_bound ?? Infinity,
      }) as { indices: number[] };
      const row = this.rows[indices[0]] ?? new Array<number>(width).fill(NaN);
      return this.scalar ? row[0] : [...row];
    });
    return single ? out[0] : (out as number[] | number[][]);
  }
}
