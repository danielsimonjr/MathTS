/**
 * N-dimensional tensor-product splines and KD-tree nearest-neighbor interpolation
 * for `#1642` (`FN-NUM-6-p2`).
 *
 * Implements:
 * - {@link NdBSpline} (`scipy.interpolate.NdBSpline`)
 * - {@link NdPPoly} (`scipy.interpolate.NdPPoly`)
 * - {@link NearestNDInterpolator} (`scipy.interpolate.NearestNDInterpolator`)
 *
 * @packageDocumentation
 */

import {
  p2AssertFinite,
  p2AssertFiniteScalar,
  p2AssertIntRange,
  p2AssertNonDecreasing,
  p2AssertStrictIncreasing,
  p2BasisDerivatives,
  p2BasisFuns,
  p2BSplineDerivativeTuple,
  p2FindSpan,
  p2ToMatrix,
  p2ToVector,
  type P2MatrixInput,
  type P2VectorInput,
} from './p2-core.js';

/** Recursive nested numeric array type for N-D coefficient tensors. */
export type P2NDNumericArray = number | readonly P2NDNumericArray[];

/** Options for {@link NdBSpline}. */
export interface NdBSplineOptions {
  /** Whether to extrapolate polynomial boundary pieces outside `[t[d][k[d]], t[d][n[d]]]` (default `true`). */
  extrapolate?: boolean;
}

/** Evaluation options for {@link NdBSpline.evaluate}. */
export interface NdBSplineEvalOptions {
  /** Derivative order per axis (scalar broadcast or length-`ndim` integer array, default all `0`). */
  nu?: number | readonly number[];
  /** Override extrapolation mode for this call. */
  extrapolate?: boolean;
}

/** Options for {@link NdPPoly}. */
export interface NdPPolyOptions {
  /** Whether to extrapolate boundary polynomial pieces outside `[x[d][0], x[d][-1]]` (default `true`). */
  extrapolate?: boolean;
}

/** Options for {@link NearestNDInterpolator}. */
export interface NearestNDInterpolatorOptions {
  /** Rescale coordinates to `[0, 1]` span before distance queries (default `false`, matching SciPy). */
  rescale?: boolean;
}

// =============================================================================
// Internal N-D tensor shape/flat helpers
// =============================================================================

/** Inspect and flatten a rectangular nested numeric array into row-major `flat` + `shape`. */
function flattenNDTensor(
  fnName: string,
  arr: P2NDNumericArray,
  label: string
): { shape: number[]; flat: number[] } {
  if (!Array.isArray(arr)) {
    throw new TypeError(`${fnName}: ${label} must be a nested numeric array`);
  }
  const shape: number[] = [];
  let cur: unknown = arr;
  while (Array.isArray(cur)) {
    shape.push(cur.length);
    cur = cur.length > 0 ? cur[0] : undefined;
  }
  const flat: number[] = [];
  const visit = (node: unknown, depth: number): void => {
    if (depth === shape.length) {
      if (typeof node !== 'number') {
        throw new TypeError(`${fnName}: ${label} must contain only numbers`);
      }
      if (!Number.isFinite(node)) {
        throw new RangeError(`${fnName}: ${label} contains non-finite value ${String(node)}`);
      }
      flat.push(node);
      return;
    }
    if (!Array.isArray(node) || node.length !== shape[depth]) {
      throw new RangeError(`${fnName}: ${label} must be rectangular`);
    }
    for (let i = 0; i < node.length; i++) {
      visit(node[i], depth + 1);
    }
  };
  visit(arr, 0);
  return { shape, flat };
}

/** Reshape a flat row-major numeric array into a nested JS array of `shape`. */
function unflattenNDTensor(flat: readonly number[], shape: readonly number[]): P2NDNumericArray {
  if (shape.length === 0) return flat[0];
  let offset = 0;
  const build = (depth: number): P2NDNumericArray[] => {
    const len = shape[depth];
    if (depth === shape.length - 1) {
      const slice = flat.slice(offset, offset + len);
      offset += len;
      return slice;
    }
    const out: P2NDNumericArray[] = new Array(len);
    for (let i = 0; i < len; i++) {
      out[i] = build(depth + 1);
    }
    return out;
  };
  return build(0);
}

/** Compute row-major strides for `shape`. */
function computeStrides(shape: readonly number[]): number[] {
  const strides = new Array<number>(shape.length);
  let acc = 1;
  for (let d = shape.length - 1; d >= 0; d--) {
    strides[d] = acc;
    acc *= shape[d];
  }
  return strides;
}

/** Parse single point `number[]` or batch `number[][]` of dimension `ndim`. */
function parseNDQueryPoints(
  fnName: string,
  xp: number | P2VectorInput | P2MatrixInput,
  ndim: number
): { pts: number[][]; single: boolean } {
  if (typeof xp === 'number') {
    if (ndim !== 1) {
      throw new RangeError(`${fnName}: scalar query is only valid for 1-D (got ndim=${ndim})`);
    }
    return { pts: [[xp]], single: true };
  }
  if (Array.isArray(xp)) {
    if (xp.length === 0) {
      return { pts: [], single: false };
    }
    if (typeof xp[0] === 'number') {
      const vec = p2ToVector(fnName, xp as readonly number[], 'x');
      if (vec.length === ndim) {
        return { pts: [vec], single: true };
      }
      if (ndim === 1) {
        return { pts: vec.map((v) => [v]), single: false };
      }
      throw new RangeError(`${fnName}: query point must have length ${ndim} (got ${vec.length})`);
    }
    const mat = p2ToMatrix(fnName, xp as readonly (readonly number[])[], 'x');
    if (mat[0].length !== ndim) {
      throw new RangeError(
        `${fnName}: query matrix must have ${ndim} columns (got ${mat[0].length})`
      );
    }
    return { pts: mat, single: false };
  }
  if (xp instanceof Float64Array) {
    const vec = Array.from(xp);
    if (vec.length === ndim) return { pts: [vec], single: true };
    if (ndim === 1) return { pts: vec.map((v) => [v]), single: false };
    throw new RangeError(`${fnName}: query point must have length ${ndim} (got ${vec.length})`);
  }
  const mat = p2ToMatrix(fnName, xp as P2MatrixInput, 'x');
  if (mat[0].length !== ndim) {
    throw new RangeError(
      `${fnName}: query matrix must have ${ndim} columns (got ${mat[0].length})`
    );
  }
  return { pts: mat, single: false };
}

// =============================================================================
// Row 14: NdBSpline
// =============================================================================

/**
 * Tensor-product B-spline in arbitrary dimension `D >= 1`
 * (`scipy.interpolate.NdBSpline`).
 *
 * Represents `S(x_0, ..., x_{D-1}) = sum_{i_0..i_{D-1}} c[i_0,...,i_{D-1}] * prod_d B_{i_d, k_d; t_d}(x_d)`.
 */
export class NdBSpline {
  /** Knot vectors along each axis (`length === ndim`). */
  public readonly t: number[][];
  /** Nested coefficient tensor of shape `[n_0, ..., n_{D-1}]`. */
  public readonly c: P2NDNumericArray;
  /** Spline degree along each axis (`length === ndim`). */
  public readonly k: number[];
  /** Number of coordinate dimensions `D`. */
  public readonly ndim: number;
  /** Default extrapolation flag (`true` = polynomial boundary continuation, `false` = `NaN`). */
  public readonly extrapolate: boolean;
  private readonly shape: number[];
  private readonly strides: number[];
  private readonly flatC: number[];

  /**
   * Construct an N-D tensor-product B-spline.
   *
   * @param t - Tuple/array of `D` 1-D non-decreasing knot vectors
   * @param c - Nested `D`-D coefficient array of shape `[t_0.length - k_0 - 1, ..., t_{D-1}.length - k_{D-1} - 1]`
   * @param k - Single degree (broadcast to all axes) or array of `D` non-negative integer degrees
   * @param options - Optional {@link NdBSplineOptions}
   */
  public constructor(
    t: readonly P2VectorInput[],
    c: P2NDNumericArray,
    k: number | readonly number[],
    options: NdBSplineOptions = {}
  ) {
    if (!Array.isArray(t) || t.length === 0) {
      throw new RangeError('NdBSpline: t must be a non-empty array of knot vectors');
    }
    const ndim = t.length;
    const ks: number[] =
      typeof k === 'number'
        ? new Array<number>(ndim).fill(p2AssertIntRange('NdBSpline', k, 0, 20, 'k'))
        : (() => {
            if (!Array.isArray(k) || k.length !== ndim) {
              throw new RangeError(`NdBSpline: k must be an integer or array of length ${ndim}`);
            }
            return k.map((kd, d) => p2AssertIntRange('NdBSpline', kd, 0, 20, `k[${d}]`));
          })();

    const knots = t.map((td, d) => {
      const vec = p2ToVector('NdBSpline', td, `t[${d}]`);
      p2AssertNonDecreasing('NdBSpline', vec, 2 * (ks[d] + 1), `t[${d}]`);
      return vec;
    });

    const { shape, flat } = flattenNDTensor('NdBSpline', c, 'c');
    if (shape.length !== ndim) {
      throw new RangeError(`NdBSpline: c must have ${ndim} dimensions (got ${shape.length})`);
    }
    for (let d = 0; d < ndim; d++) {
      const expected = knots[d].length - ks[d] - 1;
      if (shape[d] !== expected) {
        throw new RangeError(
          `NdBSpline: c axis ${d} has length ${shape[d]}, expected ${expected} (t[${d}].length - k[${d}] - 1)`
        );
      }
    }

    this.t = knots;
    this.k = ks;
    this.ndim = ndim;
    this.shape = shape;
    this.strides = computeStrides(shape);
    this.flatC = flat;
    this.c = unflattenNDTensor(flat, shape);
    this.extrapolate = options.extrapolate ?? true;
  }

  /**
   * Evaluate the tensor-product B-spline (or a mixed partial derivative `nu`) at
   * a single point `number[]` or batch of points `number[][]`.
   */
  public evaluate(xi: number, options?: NdBSplineEvalOptions): number;
  public evaluate(xi: readonly number[], options?: NdBSplineEvalOptions): number;
  public evaluate(
    xi: readonly (readonly number[])[] | P2MatrixInput,
    options?: NdBSplineEvalOptions
  ): number[];
  public evaluate(
    xi: number | P2VectorInput | P2MatrixInput,
    options: NdBSplineEvalOptions = {}
  ): number | number[] {
    const nu = this.parseNu('NdBSpline.evaluate', options.nu);
    const extrap = options.extrapolate ?? this.extrapolate;
    const { pts, single } = parseNDQueryPoints('NdBSpline.evaluate', xi, this.ndim);
    const results = pts.map((pt) => this.evalPoint(pt, nu, extrap));
    return single ? results[0] : results;
  }

  /**
   * Return a new {@link NdBSpline} representing the partial derivative of orders
   * `nu` (`nu[d] >= 0` along axis `d`).
   */
  public derivative(nu: number | readonly number[]): NdBSpline {
    const orders = this.parseNu('NdBSpline.derivative', nu);
    const newT = this.t.map((td) => [...td]);
    const newK = [...this.k];
    let curShape = [...this.shape];
    let curFlat = [...this.flatC];

    for (let axis = 0; axis < this.ndim; axis++) {
      const order = orders[axis];
      if (order === 0) continue;
      const axisLen = curShape[axis];
      const innerStride = computeStrides(curShape)[axis];
      const outerCount = curFlat.length / (axisLen * innerStride);

      // Differentiate a representative 1-D slice to get new knot vector & degree
      const sample = new Array<number>(axisLen).fill(0);
      const sampleDer = p2BSplineDerivativeTuple(newT[axis], sample, newK[axis], order);
      const nextAxisLen = sampleDer.c.length;
      const nextShape = [...curShape];
      nextShape[axis] = nextAxisLen;
      const nextFlat = new Array<number>(outerCount * nextAxisLen * innerStride).fill(0);

      for (let outer = 0; outer < outerCount; outer++) {
        const srcBase = outer * axisLen * innerStride;
        const dstBase = outer * nextAxisLen * innerStride;
        for (let inner = 0; inner < innerStride; inner++) {
          const slice = new Array<number>(axisLen);
          for (let i = 0; i < axisLen; i++) slice[i] = curFlat[srcBase + i * innerStride + inner];
          const der = p2BSplineDerivativeTuple(newT[axis], slice, newK[axis], order);
          for (let i = 0; i < nextAxisLen; i++) {
            nextFlat[dstBase + i * innerStride + inner] = der.c[i];
          }
        }
      }

      newT[axis] = sampleDer.t;
      newK[axis] = sampleDer.k;
      curShape = nextShape;
      curFlat = nextFlat;
    }

    return new NdBSpline(newT, unflattenNDTensor(curFlat, curShape), newK, {
      extrapolate: this.extrapolate,
    });
  }

  /**
   * Construct the tensor-product B-spline design matrix evaluated at `xvals`
   * (`scipy.interpolate.NdBSpline.design_matrix`).
   *
   * Returns a dense matrix of shape `[xvals.length, prod(n_d)]` in row-major
   * coefficient order matching `c.flat()`.
   */
  public static design_matrix(
    xvals: P2MatrixInput,
    t: readonly P2VectorInput[],
    k: number | readonly number[],
    extrapolate = true
  ): number[][] {
    const pts = p2ToMatrix('NdBSpline.design_matrix', xvals, 'xvals');
    if (!Array.isArray(t) || t.length === 0) {
      throw new RangeError('NdBSpline.design_matrix: t must be non-empty');
    }
    const ndim = t.length;
    if (pts[0].length !== ndim) {
      throw new RangeError(
        `NdBSpline.design_matrix: xvals must have ${ndim} columns (got ${pts[0].length})`
      );
    }
    const ks: number[] =
      typeof k === 'number'
        ? new Array<number>(ndim).fill(p2AssertIntRange('NdBSpline.design_matrix', k, 0, 20, 'k'))
        : k.map((kd, d) => p2AssertIntRange('NdBSpline.design_matrix', kd, 0, 20, `k[${d}]`));
    const knots = t.map((td, d) => {
      const vec = p2ToVector('NdBSpline.design_matrix', td, `t[${d}]`);
      p2AssertNonDecreasing('NdBSpline.design_matrix', vec, 2 * (ks[d] + 1), `t[${d}]`);
      return vec;
    });
    const shape = knots.map((td, d) => td.length - ks[d] - 1);
    const strides = computeStrides(shape);
    const totalCols = shape.reduce((a, b) => a * b, 1);

    return pts.map((pt) => {
      const row = new Array<number>(totalCols).fill(0);
      const spans = new Array<number>(ndim);
      const basisPerAxis: number[][] = new Array(ndim);
      for (let d = 0; d < ndim; d++) {
        const xd = pt[d];
        const td = knots[d];
        const kd = ks[d];
        const nd = shape[d];
        if (!extrapolate && (xd < td[kd] || xd > td[nd])) {
          throw new RangeError(
            `NdBSpline.design_matrix: x=${xd} out of bounds [${td[kd]}, ${td[nd]}] on axis ${d}`
          );
        }
        const span = p2FindSpan(nd, kd, xd, td);
        spans[d] = span;
        basisPerAxis[d] = p2BasisFuns(span, xd, kd, td);
      }

      const recurse = (d: number, colOffset: number, prod: number): void => {
        if (d === ndim) {
          row[colOffset] = prod;
          return;
        }
        const b = basisPerAxis[d];
        const baseIdx = spans[d] - ks[d];
        const stride = strides[d];
        for (let j = 0; j <= ks[d]; j++) {
          if (b[j] === 0) continue;
          recurse(d + 1, colOffset + (baseIdx + j) * stride, prod * b[j]);
        }
      };
      recurse(0, 0, 1);
      return row;
    });
  }

  /** CamelCase alias for {@link NdBSpline.design_matrix}. */
  public static designMatrix = NdBSpline.design_matrix;

  private parseNu(fnName: string, nu: number | readonly number[] | undefined): number[] {
    if (nu === undefined) return new Array<number>(this.ndim).fill(0);
    if (typeof nu === 'number') {
      const v = p2AssertIntRange(fnName, nu, 0, 20, 'nu');
      return new Array<number>(this.ndim).fill(v);
    }
    if (!Array.isArray(nu) || nu.length !== this.ndim) {
      throw new RangeError(`${fnName}: nu must be an integer or array of length ${this.ndim}`);
    }
    return nu.map((v, d) => p2AssertIntRange(fnName, v, 0, 20, `nu[${d}]`));
  }

  private evalPoint(pt: readonly number[], nu: readonly number[], extrapolate: boolean): number {
    for (let d = 0; d < this.ndim; d++) {
      if (Number.isNaN(pt[d])) return NaN;
      if (!extrapolate && (pt[d] < this.t[d][this.k[d]] || pt[d] > this.t[d][this.shape[d]])) {
        return NaN;
      }
      if (nu[d] > this.k[d]) return 0;
    }

    const spans = new Array<number>(this.ndim);
    const basisPerAxis: number[][] = new Array(this.ndim);
    for (let d = 0; d < this.ndim; d++) {
      const span = p2FindSpan(this.shape[d], this.k[d], pt[d], this.t[d]);
      spans[d] = span;
      basisPerAxis[d] =
        nu[d] === 0
          ? p2BasisFuns(span, pt[d], this.k[d], this.t[d])
          : p2BasisDerivatives(span, pt[d], this.k[d], this.t[d], nu[d])[nu[d]];
    }

    let total = 0;
    const sumTensor = (d: number, flatIdx: number, weight: number): void => {
      if (d === this.ndim) {
        total += weight * this.flatC[flatIdx];
        return;
      }
      const b = basisPerAxis[d];
      const base = spans[d] - this.k[d];
      const stride = this.strides[d];
      for (let j = 0; j <= this.k[d]; j++) {
        if (b[j] === 0) continue;
        sumTensor(d + 1, flatIdx + (base + j) * stride, weight * b[j]);
      }
    };
    sumTensor(0, 0, 1);
    return total;
  }
}

// =============================================================================
// Row 15: NdPPoly
// =============================================================================

/**
 * N-dimensional tensor-product piecewise polynomial in local power basis
 * (`scipy.interpolate.NdPPoly`).
 *
 * Coefficient tensor `c` has shape `[k_0, ..., k_{D-1}, m_0, ..., m_{D-1}]` where
 * `m_d = x[d].length - 1` and powers are ordered highest-first (`k_d - 1 - j_d`) on
 * each interval `[x[d][i_d], x[d][i_d + 1]]`:
 *
 * `P(xp) = sum_{j_0..j_{D-1}} c[j_0,...,j_{D-1}, i_0,...,i_{D-1}] * prod_d (xp[d] - x[d][i_d])^{k_d - 1 - j_d}`
 */
export class NdPPoly {
  /** Coefficient tensor of shape `[k_0, ..., k_{D-1}, m_0, ..., m_{D-1}]`. */
  public readonly c: P2NDNumericArray;
  /** Breakpoint vectors along each axis (`x[d].length === m_d + 1`). */
  public readonly x: number[][];
  /** Number of coordinate dimensions `D`. */
  public readonly ndim: number;
  /** Polynomial orders `[k_0, ..., k_{D-1}]` (`degree + 1` per axis). */
  public readonly orders: number[];
  /** Number of intervals `[m_0, ..., m_{D-1}]` per axis. */
  public readonly intervals: number[];
  /** Default extrapolation flag. */
  public readonly extrapolate: boolean;
  private readonly fullShape: number[];
  private readonly strides: number[];
  private readonly flatC: number[];

  /** Construct an N-D tensor-product piecewise polynomial from `(c, x)`. */
  public constructor(
    c: P2NDNumericArray,
    x: readonly P2VectorInput[],
    options: NdPPolyOptions = {}
  ) {
    if (!Array.isArray(x) || x.length === 0) {
      throw new RangeError('NdPPoly: x must be a non-empty array of breakpoint vectors');
    }
    const ndim = x.length;
    const xs = x.map((xd, d) => {
      const vec = p2ToVector('NdPPoly', xd, `x[${d}]`);
      p2AssertStrictIncreasing('NdPPoly', vec, 2, `x[${d}]`);
      return vec;
    });
    const { shape, flat } = flattenNDTensor('NdPPoly', c, 'c');
    if (shape.length !== 2 * ndim) {
      throw new RangeError(
        `NdPPoly: c must have ${2 * ndim} dimensions ([k_0..k_{D-1}, m_0..m_{D-1}], got ${shape.length})`
      );
    }
    const orders = shape.slice(0, ndim);
    const intervals = shape.slice(ndim, 2 * ndim);
    for (let d = 0; d < ndim; d++) {
      if (orders[d] < 1) {
        throw new RangeError(`NdPPoly: polynomial order on axis ${d} must be >= 1`);
      }
      if (intervals[d] !== xs[d].length - 1) {
        throw new RangeError(
          `NdPPoly: c interval count on axis ${d} (${intervals[d]}) must equal x[${d}].length - 1 (${xs[d].length - 1})`
        );
      }
    }

    this.x = xs;
    this.ndim = ndim;
    this.orders = orders;
    this.intervals = intervals;
    this.fullShape = shape;
    this.strides = computeStrides(shape);
    this.flatC = flat;
    this.c = unflattenNDTensor(flat, shape);
    this.extrapolate = options.extrapolate ?? true;
  }

  /** Evaluate the piecewise polynomial (or partial derivative `nu`) at point(s) `xp`. */
  public evaluate(xp: number, nu?: number | readonly number[], extrapolate?: boolean): number;
  public evaluate(
    xp: readonly number[],
    nu?: number | readonly number[],
    extrapolate?: boolean
  ): number;
  public evaluate(
    xp: readonly (readonly number[])[] | P2MatrixInput,
    nu?: number | readonly number[],
    extrapolate?: boolean
  ): number[];
  public evaluate(
    xp: number | P2VectorInput | P2MatrixInput,
    nu?: number | readonly number[],
    extrapolate: boolean = this.extrapolate
  ): number | number[] {
    if (nu !== undefined) {
      const d = this.derivative(nu);
      return typeof xp === 'number'
        ? d.evaluate(xp, undefined, extrapolate)
        : d.evaluate(xp as P2MatrixInput, undefined, extrapolate);
    }
    const { pts, single } = parseNDQueryPoints('NdPPoly.evaluate', xp, this.ndim);
    const results = pts.map((pt) => this.evalPoint(pt, extrapolate));
    return single ? results[0] : results;
  }

  /** Return a new {@link NdPPoly} differentiated `nu[d]` times along each axis `d`. */
  public derivative(nu: number | readonly number[]): NdPPoly {
    const orders = this.parseAxisOrders('NdPPoly.derivative', nu);
    let curShape = [...this.fullShape];
    let curFlat = [...this.flatC];

    for (let d = 0; d < this.ndim; d++) {
      const der = orders[d];
      if (der === 0) continue;
      if (der < 0) {
        const anti = new NdPPoly(unflattenNDTensor(curFlat, curShape), this.x, {
          extrapolate: this.extrapolate,
        }).antiderivative(Array.from({ length: this.ndim }, (_, ax) => (ax === d ? -der : 0)));
        curShape = [...anti.fullShape];
        curFlat = [...anti.flatC];
        continue;
      }

      const kd = curShape[d];
      const nextKd = Math.max(1, kd - der);
      const nextShape = [...curShape];
      nextShape[d] = nextKd;
      const srcStrides = computeStrides(curShape);
      const dstStrides = computeStrides(nextShape);
      const totalDst = nextShape.reduce((a, b) => a * b, 1);
      const nextFlat = new Array<number>(totalDst).fill(0);

      if (der < kd) {
        const idx = new Array<number>(2 * this.ndim).fill(0);
        const walk = (dim: number, srcOff: number, dstOff: number): void => {
          if (dim === 2 * this.ndim) {
            const p = kd - 1 - idx[d];
            let factor = 1;
            for (let r = 0; r < der; r++) factor *= p - r;
            nextFlat[dstOff] = curFlat[srcOff] * factor;
            return;
          }
          const limit = dim === d ? nextKd : curShape[dim];
          for (let i = 0; i < limit; i++) {
            idx[dim] = i;
            walk(dim + 1, srcOff + i * srcStrides[dim], dstOff + i * dstStrides[dim]);
          }
        };
        walk(0, 0, 0);
      }

      curShape = nextShape;
      curFlat = nextFlat;
    }

    return new NdPPoly(unflattenNDTensor(curFlat, curShape), this.x, {
      extrapolate: this.extrapolate,
    });
  }

  /** Return a new {@link NdPPoly} antiderivative of order `nu[d]` along each axis `d`. */
  public antiderivative(nu: number | readonly number[]): NdPPoly {
    const orders = this.parseAxisOrders('NdPPoly.antiderivative', nu);
    let curShape = [...this.fullShape];
    let curFlat = [...this.flatC];

    for (let d = 0; d < this.ndim; d++) {
      const steps = orders[d];
      if (steps === 0) continue;
      if (steps < 0) {
        const der = new NdPPoly(unflattenNDTensor(curFlat, curShape), this.x, {
          extrapolate: this.extrapolate,
        }).derivative(Array.from({ length: this.ndim }, (_, ax) => (ax === d ? -steps : 0)));
        curShape = [...der.fullShape];
        curFlat = [...der.flatC];
        continue;
      }

      for (let step = 0; step < steps; step++) {
        const kd = curShape[d];
        const md = curShape[this.ndim + d];
        const nextKd = kd + 1;
        const nextShape = [...curShape];
        nextShape[d] = nextKd;
        const srcStrides = computeStrides(curShape);
        const dstStrides = computeStrides(nextShape);
        const totalDst = nextShape.reduce((a, b) => a * b, 1);
        const nextFlat = new Array<number>(totalDst).fill(0);

        // Iterate over all coordinates except power-axis `d` and interval-axis `ndim + d`
        const walkOther = (dim: number, srcBase: number, dstBase: number): void => {
          if (dim === 2 * this.ndim) {
            // Integrate 1-D PPoly along axis `d` across intervals `0..md-1`
            let runningConst = 0;
            for (let m = 0; m < md; m++) {
              const sBase = srcBase + m * srcStrides[this.ndim + d];
              const dBase = dstBase + m * dstStrides[this.ndim + d];
              const h = this.x[d][m + 1] - this.x[d][m];
              let endVal = runningConst;
              let hPow = 1;
              // Place constant term at index `nextKd - 1`
              nextFlat[dBase + (nextKd - 1) * dstStrides[d]] = runningConst;
              for (let j = kd - 1; j >= 0; j--) {
                const power = kd - j; // integrated power >= 1
                const cNew = curFlat[sBase + j * srcStrides[d]] / power;
                nextFlat[dBase + j * dstStrides[d]] = cNew;
                hPow *= h;
                endVal += cNew * hPow;
              }
              runningConst = endVal;
            }
            return;
          }
          if (dim === d || dim === this.ndim + d) {
            walkOther(dim + 1, srcBase, dstBase);
            return;
          }
          for (let i = 0; i < curShape[dim]; i++) {
            walkOther(dim + 1, srcBase + i * srcStrides[dim], dstBase + i * dstStrides[dim]);
          }
        };
        walkOther(0, 0, 0);
        curShape = nextShape;
        curFlat = nextFlat;
      }
    }

    return new NdPPoly(unflattenNDTensor(curFlat, curShape), this.x, {
      extrapolate: this.extrapolate,
    });
  }

  /**
   * Integrate along a single axis `axis` over `[a, b]` (`scipy.interpolate.NdPPoly.integrate_1d`).
   * Returns a `(D - 1)`-D {@link NdPPoly} for `D > 1`, or a scalar `number` for `D === 1`.
   */
  public integrate_1d(
    a: number,
    b: number,
    axis: number,
    extrapolate: boolean = this.extrapolate
  ): NdPPoly | number {
    const aVal = p2AssertFiniteScalar('NdPPoly.integrate_1d', a, 'a');
    const bVal = p2AssertFiniteScalar('NdPPoly.integrate_1d', b, 'b');
    const ax = p2AssertIntRange('NdPPoly.integrate_1d', axis, 0, this.ndim - 1, 'axis');

    const anti = this.antiderivative(
      Array.from({ length: this.ndim }, (_, d) => (d === ax ? 1 : 0))
    );
    const xs = this.x[ax];
    const domA = xs[0];
    const domB = xs[xs.length - 1];

    let lo = aVal;
    let hi = bVal;
    let sign = 1;
    if (lo > hi) {
      const tmp = lo;
      lo = hi;
      hi = tmp;
      sign = -1;
    }
    if (!extrapolate) {
      if (hi <= domA || lo >= domB) {
        if (this.ndim === 1) return 0;
        const remX = this.x.filter((_, d) => d !== ax);
        const remShape = [
          ...this.orders.filter((_, d) => d !== ax),
          ...this.intervals.filter((_, d) => d !== ax),
        ];
        const zeros = new Array<number>(remShape.reduce((p, q) => p * q, 1)).fill(0);
        return new NdPPoly(unflattenNDTensor(zeros, remShape), remX, {
          extrapolate: this.extrapolate,
        });
      }
      lo = Math.max(lo, domA);
      hi = Math.min(hi, domB);
    }

    const iLo = this.locateInterval(ax, lo);
    const iHi = this.locateInterval(ax, hi);
    const dLo = lo - xs[iLo];
    const dHi = hi - xs[iHi];
    const kAnti = anti.orders[ax];
    const antiStrides = anti.strides;

    const eval1DDiff = (baseOff: number): number => {
      let vHi = 0;
      let vLo = 0;
      const offHi = baseOff + iHi * antiStrides[this.ndim + ax];
      const offLo = baseOff + iLo * antiStrides[this.ndim + ax];
      for (let j = 0; j < kAnti; j++) {
        vHi = vHi * dHi + anti.flatC[offHi + j * antiStrides[ax]];
        vLo = vLo * dLo + anti.flatC[offLo + j * antiStrides[ax]];
      }
      return sign * (vHi - vLo);
    };

    if (this.ndim === 1) {
      return eval1DDiff(0);
    }

    const remX = this.x.filter((_, d) => d !== ax);
    const remShape = [
      ...this.orders.filter((_, d) => d !== ax),
      ...this.intervals.filter((_, d) => d !== ax),
    ];
    const remStrides = computeStrides(remShape);
    const remFlat = new Array<number>(remShape.reduce((p, q) => p * q, 1)).fill(0);

    const walk = (dim: number, antiOff: number, remDim: number, remOff: number): void => {
      if (dim === 2 * this.ndim) {
        remFlat[remOff] = eval1DDiff(antiOff);
        return;
      }
      if (dim === ax || dim === this.ndim + ax) {
        walk(dim + 1, antiOff, remDim, remOff);
        return;
      }
      const len = anti.fullShape[dim];
      for (let i = 0; i < len; i++) {
        walk(dim + 1, antiOff + i * antiStrides[dim], remDim + 1, remOff + i * remStrides[remDim]);
      }
    };
    walk(0, 0, 0, 0);
    return new NdPPoly(unflattenNDTensor(remFlat, remShape), remX, {
      extrapolate: this.extrapolate,
    });
  }

  /** CamelCase alias for {@link NdPPoly.integrate_1d}. */
  public integrate1d(
    a: number,
    b: number,
    axis: number,
    extrapolate: boolean = this.extrapolate
  ): NdPPoly | number {
    return this.integrate_1d(a, b, axis, extrapolate);
  }

  /**
   * Compute the exact `D`-D definite integral over a hyper-rectangle
   * (`scipy.interpolate.NdPPoly.integrate`).
   *
   * Accepts either `integrate([[a_0, b_0], ..., [a_{D-1}, b_{D-1}]], extrapolate?)`
   * OR `integrate([a_0, ..., a_{D-1}], [b_0, ..., b_{D-1}], extrapolate?)`.
   */
  public integrate(
    rangesOrLower: readonly (readonly [number, number])[] | P2VectorInput,
    upperOrExtrap?: P2VectorInput | boolean,
    extrapolate?: boolean
  ): number {
    let pairs: Array<[number, number]>;
    let extrap: boolean;
    if (
      Array.isArray(rangesOrLower) &&
      rangesOrLower.length > 0 &&
      Array.isArray(rangesOrLower[0])
    ) {
      const r = rangesOrLower as readonly (readonly [number, number])[];
      if (r.length !== this.ndim) {
        throw new RangeError(`NdPPoly.integrate: expected ${this.ndim} ranges (got ${r.length})`);
      }
      pairs = r.map((pair, d) => [
        p2AssertFiniteScalar('NdPPoly.integrate', pair[0], `ranges[${d}][0]`),
        p2AssertFiniteScalar('NdPPoly.integrate', pair[1], `ranges[${d}][1]`),
      ]);
      extrap = typeof upperOrExtrap === 'boolean' ? upperOrExtrap : this.extrapolate;
    } else {
      const aVec = p2ToVector('NdPPoly.integrate', rangesOrLower as P2VectorInput, 'a');
      const bVec = p2ToVector('NdPPoly.integrate', upperOrExtrap as P2VectorInput, 'b');
      if (aVec.length !== this.ndim || bVec.length !== this.ndim) {
        throw new RangeError(`NdPPoly.integrate: a and b must have length ${this.ndim}`);
      }
      p2AssertFinite('NdPPoly.integrate', aVec, 'a');
      p2AssertFinite('NdPPoly.integrate', bVec, 'b');
      pairs = aVec.map((av, d) => [av, bVec[d]]);
      extrap = extrapolate ?? this.extrapolate;
    }

    let cur: NdPPoly | number = this.integrate_1d(pairs[0][0], pairs[0][1], 0, extrap);
    for (let d = 1; d < this.ndim; d++) {
      if (typeof cur === 'number') break;
      cur = cur.integrate_1d(pairs[d][0], pairs[d][1], 0, extrap);
    }
    return typeof cur === 'number' ? cur : NaN;
  }

  private parseAxisOrders(fnName: string, nu: number | readonly number[]): number[] {
    if (typeof nu === 'number') {
      const v = p2AssertIntRange(fnName, nu, -20, 20, 'nu');
      return new Array<number>(this.ndim).fill(v);
    }
    if (!Array.isArray(nu) || nu.length !== this.ndim) {
      throw new RangeError(`${fnName}: nu must be an integer or array of length ${this.ndim}`);
    }
    return nu.map((v, d) => p2AssertIntRange(fnName, v, -20, 20, `nu[${d}]`));
  }

  private locateInterval(axis: number, val: number): number {
    const xs = this.x[axis];
    const m = this.intervals[axis];
    if (val <= xs[0]) return 0;
    if (val >= xs[m]) return m - 1;
    let lo = 0;
    let hi = m;
    while (hi - lo > 1) {
      const mid = (lo + hi) >>> 1;
      if (xs[mid] <= val) lo = mid;
      else hi = mid;
    }
    return lo;
  }

  private evalPoint(pt: readonly number[], extrapolate: boolean): number {
    const idxM = new Array<number>(this.ndim);
    const dx = new Array<number>(this.ndim);
    for (let d = 0; d < this.ndim; d++) {
      const v = pt[d];
      if (Number.isNaN(v)) return NaN;
      const xs = this.x[d];
      if (!extrapolate && (v < xs[0] || v > xs[this.intervals[d]])) return NaN;
      const m = this.locateInterval(d, v);
      idxM[d] = m;
      dx[d] = v - xs[m];
    }

    let baseM = 0;
    for (let d = 0; d < this.ndim; d++) {
      baseM += idxM[d] * this.strides[this.ndim + d];
    }

    // Recursive multivariate Horner evaluation
    const horner = (d: number, off: number): number => {
      if (d === this.ndim) return this.flatC[off];
      const kd = this.orders[d];
      const stride = this.strides[d];
      const delta = dx[d];
      let acc = horner(d + 1, off);
      for (let j = 1; j < kd; j++) {
        acc = acc * delta + horner(d + 1, off + j * stride);
      }
      return acc;
    };

    return horner(0, baseM);
  }
}

// =============================================================================
// Row 16: NearestNDInterpolator
// =============================================================================

interface KDNode {
  readonly pointIndex: number;
  readonly axis: number;
  readonly splitVal: number;
  readonly left: KDNode | null;
  readonly right: KDNode | null;
}

/**
 * Reusable KD-tree nearest-neighbor interpolator in `N >= 1` dimensions
 * (`scipy.interpolate.NearestNDInterpolator`).
 *
 * Supports scalar and multi-output values `y`, optional coordinate rescaling
 * (`rescale: true`), and fast $O(\log n)$ nearest-neighbor lookup for single
 * points or batches.
 */
export class NearestNDInterpolator {
  /** Number of input coordinate dimensions. */
  public readonly ndim: number;
  /** Number of sample points. */
  public readonly length: number;
  /** Whether coordinate rescaling is active. */
  public readonly rescale: boolean;
  private readonly scaledPoints: number[][];
  private readonly scales: number[];
  private readonly offsets: number[];
  private readonly valuesScalar: number[] | null;
  private readonly valuesVector: number[][] | null;
  private readonly root: KDNode | null;

  /**
   * Construct a reusable KD-tree nearest-neighbor interpolator.
   *
   * @param x - Sample coordinates (`number[][]` of shape `[n, d]`, matrix, or 1-D `number[]`)
   * @param y - Sample values (`number[]` of length `n`, or `number[][]` of shape `[n, m]`)
   * @param options - Optional {@link NearestNDInterpolatorOptions}
   */
  public constructor(
    x: P2VectorInput | P2MatrixInput,
    y: P2VectorInput | P2MatrixInput,
    options: NearestNDInterpolatorOptions = {}
  ) {
    let pts: number[][];
    if (
      (Array.isArray(x) && (x.length === 0 || typeof x[0] === 'number')) ||
      x instanceof Float64Array
    ) {
      const v = p2ToVector('NearestNDInterpolator', x as P2VectorInput, 'x');
      if (v.length === 0) {
        throw new RangeError('NearestNDInterpolator: x must not be empty');
      }
      p2AssertFinite('NearestNDInterpolator', v, 'x');
      pts = v.map((val) => [val]);
    } else {
      pts = p2ToMatrix('NearestNDInterpolator', x as P2MatrixInput, 'x');
      for (let i = 0; i < pts.length; i++) {
        p2AssertFinite('NearestNDInterpolator', pts[i], `x[${i}]`);
      }
    }

    const n = pts.length;
    const ndim = pts[0].length;
    this.ndim = ndim;
    this.length = n;
    this.rescale = options.rescale ?? false;

    if (
      (Array.isArray(y) && (y.length === 0 || typeof y[0] === 'number')) ||
      y instanceof Float64Array
    ) {
      const yVec = p2ToVector('NearestNDInterpolator', y as P2VectorInput, 'y');
      if (yVec.length !== n) {
        throw new RangeError(
          `NearestNDInterpolator: x and y must have the same number of points (${n} vs ${yVec.length})`
        );
      }
      this.valuesScalar = yVec;
      this.valuesVector = null;
    } else {
      const yMat = p2ToMatrix('NearestNDInterpolator', y as P2MatrixInput, 'y');
      if (yMat.length !== n) {
        throw new RangeError(
          `NearestNDInterpolator: x and y must have the same number of points (${n} vs ${yMat.length})`
        );
      }
      this.valuesScalar = null;
      this.valuesVector = yMat;
    }

    const offsets = new Array<number>(ndim).fill(0);
    const scales = new Array<number>(ndim).fill(1);
    if (this.rescale) {
      for (let d = 0; d < ndim; d++) {
        let lo = pts[0][d];
        let hi = pts[0][d];
        for (let i = 1; i < n; i++) {
          if (pts[i][d] < lo) lo = pts[i][d];
          if (pts[i][d] > hi) hi = pts[i][d];
        }
        offsets[d] = lo;
        const span = hi - lo;
        scales[d] = span > 0 ? span : 1;
      }
    }
    this.offsets = offsets;
    this.scales = scales;

    this.scaledPoints = pts.map((p) =>
      Array.from({ length: ndim }, (_, d) => (p[d] - offsets[d]) / scales[d])
    );

    const indices = Array.from({ length: n }, (_, i) => i);
    this.root = this.buildTree(indices, 0);
  }

  /** Evaluate nearest-neighbor value(s) at a single point or batch of points. */
  public evaluate(xi: number): number | number[];
  public evaluate(xi: readonly number[]): number | number[];
  public evaluate(xi: readonly (readonly number[])[] | P2MatrixInput): number[] | number[][];
  public evaluate(xi: number | P2VectorInput | P2MatrixInput): number | number[] | number[][] {
    const { pts, single } = parseNDQueryPoints('NearestNDInterpolator.evaluate', xi, this.ndim);
    if (this.valuesScalar !== null) {
      const vals = this.valuesScalar;
      const out = pts.map((q) => {
        for (let d = 0; d < this.ndim; d++) {
          if (Number.isNaN(q[d])) return NaN;
        }
        const idx = this.queryNearest(q);
        return vals[idx];
      });
      return single ? out[0] : out;
    }
    const vMat = this.valuesVector as number[][];
    const m = vMat[0].length;
    const out = pts.map((q) => {
      for (let d = 0; d < this.ndim; d++) {
        if (Number.isNaN(q[d])) return new Array<number>(m).fill(NaN);
      }
      const idx = this.queryNearest(q);
      return [...vMat[idx]];
    });
    return single ? out[0] : out;
  }

  private buildTree(indices: number[], depth: number): KDNode | null {
    if (indices.length === 0) return null;
    if (indices.length === 1) {
      const idx = indices[0];
      const axis = depth % this.ndim;
      return {
        pointIndex: idx,
        axis,
        splitVal: this.scaledPoints[idx][axis],
        left: null,
        right: null,
      };
    }
    // Split along axis with largest spread in current subset
    let bestAxis = depth % this.ndim;
    let bestSpread = -1;
    for (let d = 0; d < this.ndim; d++) {
      let lo = this.scaledPoints[indices[0]][d];
      let hi = lo;
      for (let i = 1; i < indices.length; i++) {
        const v = this.scaledPoints[indices[i]][d];
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
      if (hi - lo > bestSpread) {
        bestSpread = hi - lo;
        bestAxis = d;
      }
    }
    indices.sort((a, b) => this.scaledPoints[a][bestAxis] - this.scaledPoints[b][bestAxis]);
    const mid = indices.length >>> 1;
    const midIdx = indices[mid];
    return {
      pointIndex: midIdx,
      axis: bestAxis,
      splitVal: this.scaledPoints[midIdx][bestAxis],
      left: this.buildTree(indices.slice(0, mid), depth + 1),
      right: this.buildTree(indices.slice(mid + 1), depth + 1),
    };
  }

  private queryNearest(rawQ: readonly number[]): number {
    const q = Array.from(
      { length: this.ndim },
      (_, d) => (rawQ[d] - this.offsets[d]) / this.scales[d]
    );
    let bestIdx = 0;
    let bestDistSq = Number.POSITIVE_INFINITY;

    const search = (node: KDNode | null): void => {
      if (node === null) return;
      const p = this.scaledPoints[node.pointIndex];
      let d2 = 0;
      for (let d = 0; d < this.ndim; d++) {
        const diff = q[d] - p[d];
        d2 += diff * diff;
      }
      if (d2 < bestDistSq || (d2 === bestDistSq && node.pointIndex < bestIdx)) {
        bestDistSq = d2;
        bestIdx = node.pointIndex;
      }
      const diffAxis = q[node.axis] - node.splitVal;
      const first = diffAxis <= 0 ? node.left : node.right;
      const second = diffAxis <= 0 ? node.right : node.left;
      search(first);
      if (diffAxis * diffAxis <= bestDistSq) {
        search(second);
      }
    };

    search(this.root);
    return bestIdx;
  }
}
