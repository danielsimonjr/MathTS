/**
 * Continuous ODE step interpolants (`DenseOutput`, `HermiteDenseOutput`,
 * `PolynomialDenseOutput`) and piecewise solution evaluator (`OdeSolution`), mirroring
 * `scipy.integrate.DenseOutput` and `scipy.integrate.OdeSolution`.
 *
 * @packageDocumentation
 */

import { hermiteCubic } from '../ode/hermite-cubic.js';

/**
 * Abstract base class for a local continuous interpolant over a single ODE solver step
 * between `tOld` and `t`, mirroring `scipy.integrate.DenseOutput`.
 *
 * Evaluation outside `[tMin, tMax]` is permitted (matching SciPy), though accuracy is only
 * guaranteed inside `[tMin, tMax]`.
 */
export abstract class DenseOutput {
  /** Start time of the ODE step. */
  readonly tOld: number;
  /** End time of the ODE step. */
  readonly t: number;
  /** Lower bound `min(tOld, t)`. */
  readonly tMin: number;
  /** Upper bound `max(tOld, t)`. */
  readonly tMax: number;

  /**
   * Initialize the step time bounds `[tOld, t]`.
   *
   * @param tOld - Previous time point
   * @param t - Current time point
   * @throws TypeError when `tOld` or `t` is not a number
   * @throws RangeError when `tOld` or `t` is NaN
   */
  constructor(tOld: number, t: number) {
    if (typeof tOld !== 'number' || typeof t !== 'number') {
      throw new TypeError('DenseOutput: tOld and t must be numbers');
    }
    if (Number.isNaN(tOld) || Number.isNaN(t)) {
      throw new RangeError('DenseOutput: tOld and t must not be NaN');
    }
    this.tOld = tOld;
    this.t = t;
    this.tMin = Math.min(tOld, t);
    this.tMax = Math.max(tOld, t);
  }

  /**
   * Evaluate the local interpolant at a scalar time `t` or a 1-D array of times `ts`.
   *
   * - Scalar `t`: returns a state vector `number[]` of length `n`.
   * - Array `ts` of length `m`: returns a 2-D array `number[][]` of shape `(n, m)` where
   *   `y[i][j]` is state component `i` at time `ts[j]` (matching SciPy `DenseOutput.__call__`).
   *
   * @param t - Scalar evaluation time or 1-D array of evaluation times
   * @returns State vector (scalar `t`) or `(n, m)` matrix (array `t`)
   * @throws TypeError when `t` is neither a number nor a 1-D array of numbers
   */
  evaluate(t: number): number[];
  evaluate(t: readonly number[] | Float64Array): number[][];
  evaluate(t: number | readonly number[] | Float64Array): number[] | number[][];
  evaluate(t: number | readonly number[] | Float64Array): number[] | number[][] {
    if (typeof t === 'number') {
      return this.evalScalar(t);
    }
    if (Array.isArray(t) || t instanceof Float64Array) {
      const len = t.length;
      if (len === 0) {
        return Array.from({ length: this.stateDimension }, () => []);
      }
      const cols: number[][] = new Array<number[]>(len);
      for (let j = 0; j < len; j++) {
        const tj = t[j];
        if (typeof tj !== 'number') {
          throw new TypeError('DenseOutput.evaluate: all time entries must be numbers');
        }
        cols[j] = this.evalScalar(tj);
      }
      const n = cols[0].length;
      const out: number[][] = Array.from({ length: n }, () => new Array<number>(len));
      for (let j = 0; j < len; j++) {
        for (let i = 0; i < n; i++) {
          out[i][j] = cols[j][i];
        }
      }
      return out;
    }
    throw new TypeError('DenseOutput.evaluate: t must be a number or a 1-D array of numbers');
  }

  /** State-vector dimension `n` produced by this interpolant. */
  protected abstract get stateDimension(): number;

  /** Evaluate the interpolant at a single scalar time `t`. */
  protected abstract evalScalar(t: number): number[];
}

/**
 * Cubic-Hermite C¹ continuous ODE step interpolant (`O(h^4)` accurate) built from
 * endpoint states `(yOld, yNew)` and endpoint derivatives `(fOld, fNew)`.
 */
export class HermiteDenseOutput extends DenseOutput {
  private readonly yOld: number[];
  private readonly yNew: number[];
  private readonly fOld: number[];
  private readonly fNew: number[];

  /**
   * Construct a cubic-Hermite dense output over `[tOld, t]`.
   *
   * @param tOld - Step start time
   * @param t - Step end time
   * @param yOld - State vector at `tOld`
   * @param yNew - State vector at `t`
   * @param fOld - Time derivative `y'(tOld)`
   * @param fNew - Time derivative `y'(t)`
   * @throws TypeError or RangeError if vectors are invalid or have mismatched lengths
   */
  constructor(
    tOld: number,
    t: number,
    yOld: readonly number[],
    yNew: readonly number[],
    fOld: readonly number[],
    fNew: readonly number[]
  ) {
    super(tOld, t);
    if (
      !Array.isArray(yOld) ||
      !Array.isArray(yNew) ||
      !Array.isArray(fOld) ||
      !Array.isArray(fNew)
    ) {
      throw new TypeError(
        'HermiteDenseOutput: yOld, yNew, fOld, and fNew must be arrays of numbers'
      );
    }
    const n = yOld.length;
    if (n === 0 || yNew.length !== n || fOld.length !== n || fNew.length !== n) {
      throw new RangeError(
        'HermiteDenseOutput: state and derivative arrays must be non-empty and match in length'
      );
    }
    this.yOld = yOld.slice();
    this.yNew = yNew.slice();
    this.fOld = fOld.slice();
    this.fNew = fNew.slice();
  }

  protected get stateDimension(): number {
    return this.yOld.length;
  }

  protected evalScalar(t: number): number[] {
    return hermiteCubic(this.tOld, this.t, this.yOld, this.yNew, this.fOld, this.fNew, t);
  }
}

/**
 * Polynomial (Runge-Kutta) step dense output `y(tOld + theta * h) = yOld + h * Σ_{j=1}^{p} Q[i][j-1] * theta^j`,
 * matching `scipy.integrate.RkDenseOutput`.
 */
export class PolynomialDenseOutput extends DenseOutput {
  private readonly yOld: number[];
  private readonly qMatrix: number[][];
  private readonly h: number;

  /**
   * Construct a polynomial dense output over `[tOld, t]`.
   *
   * @param tOld - Step start time
   * @param t - Step end time
   * @param yOld - State vector at `tOld` (length `n`)
   * @param qMatrix - Polynomial coefficient matrix of shape `(n, order)`
   */
  constructor(
    tOld: number,
    t: number,
    yOld: readonly number[],
    qMatrix: readonly (readonly number[])[]
  ) {
    super(tOld, t);
    if (!Array.isArray(yOld) || !Array.isArray(qMatrix)) {
      throw new TypeError('PolynomialDenseOutput: yOld and qMatrix must be arrays');
    }
    if (yOld.length === 0 || qMatrix.length !== yOld.length) {
      throw new RangeError('PolynomialDenseOutput: qMatrix row count must match yOld length');
    }
    this.yOld = yOld.slice();
    this.qMatrix = qMatrix.map((row) => row.slice());
    this.h = t - tOld;
  }

  protected get stateDimension(): number {
    return this.yOld.length;
  }

  protected evalScalar(t: number): number[] {
    const n = this.yOld.length;
    if (this.h === 0) return this.yOld.slice();
    const x = (t - this.tOld) / this.h;
    const out = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      const row = this.qMatrix[i];
      // Horner evaluation of x * (row[0] + x * (row[1] + ...))
      let poly = 0;
      for (let j = row.length - 1; j >= 0; j--) {
        poly = poly * x + row[j];
      }
      out[i] = this.yOld[i] + this.h * x * poly;
    }
    return out;
  }
}

/**
 * Continuous piecewise ODE solution built from a sequence of {@link DenseOutput} step
 * interpolants, mirroring `scipy.integrate.OdeSolution(ts, interpolants, alt_segment=False)`.
 *
 * Supports strictly increasing or strictly decreasing time grids (plus a 2-point zero segment).
 */
export class OdeSolution {
  /** Breakpoint time grid of length `nSegments + 1`. */
  readonly ts: readonly number[];
  /** Local {@link DenseOutput} interpolants (length `nSegments`). */
  readonly interpolants: readonly DenseOutput[];
  /** Number of segments. */
  readonly nSegments: number;
  /** Minimum time covered by `ts`. */
  readonly tMin: number;
  /** Maximum time covered by `ts`. */
  readonly tMax: number;
  /** Whether integration runs forward (`+1`) or backward (`-1`). */
  readonly ascending: boolean;

  private readonly tsSorted: number[];
  private readonly altSegment: boolean;

  /**
   * Construct a continuous {@link OdeSolution}.
   *
   * @param ts - Strictly monotonic breakpoint array of length `nSegments + 1`
   * @param interpolants - Local {@link DenseOutput} objects, one per interval `[ts[i], ts[i + 1]]`
   * @param altSegment - When `true`, select the upper-index segment at interior breakpoints
   * @throws TypeError on invalid argument types
   * @throws RangeError when `ts` is not strictly monotonic or length does not match `interpolants.length + 1`
   */
  constructor(
    ts: readonly number[],
    interpolants: readonly DenseOutput[],
    altSegment: boolean = false
  ) {
    if (!Array.isArray(ts) || !Array.isArray(interpolants)) {
      throw new TypeError('OdeSolution: ts and interpolants must be arrays');
    }
    if (ts.length < 2) {
      throw new RangeError('OdeSolution: ts must have at least 2 points');
    }
    if (ts.length !== interpolants.length + 1) {
      throw new RangeError('OdeSolution: ts must have length interpolants.length + 1');
    }
    for (let i = 0; i < ts.length; i++) {
      if (typeof ts[i] !== 'number' || Number.isNaN(ts[i])) {
        throw new RangeError('OdeSolution: ts entries must be non-NaN numbers');
      }
    }

    const zeroSegment = ts.length === 2 && ts[0] === ts[1];
    let inc = true;
    let dec = true;
    for (let i = 1; i < ts.length; i++) {
      if (!(ts[i] > ts[i - 1])) inc = false;
      if (!(ts[i] < ts[i - 1])) dec = false;
    }
    if (!zeroSegment && !inc && !dec) {
      throw new RangeError('OdeSolution: ts must be strictly increasing or strictly decreasing');
    }

    this.ts = ts.slice();
    this.interpolants = interpolants.slice();
    this.nSegments = interpolants.length;
    this.ascending = !dec || zeroSegment;
    this.tsSorted = this.ascending ? ts.slice() : ts.slice().reverse();
    this.tMin = this.tsSorted[0];
    this.tMax = this.tsSorted[this.tsSorted.length - 1];
    this.altSegment = altSegment;
  }

  /**
   * Build an {@link OdeSolution} from discrete ODE trajectory `(ts, ys, fs)` using
   * cubic-Hermite {@link HermiteDenseOutput} interpolants on every step.
   *
   * @param ts - Monotonic time grid of length `m >= 2`
   * @param ys - State vectors `ys[k]` at each time `ts[k]`
   * @param fs - Derivative vectors `fs[k] = f(ts[k], ys[k])` (or a forcing callback `(t, y) => dy`)
   * @returns Continuous {@link OdeSolution}
   */
  static fromTrajectory(
    ts: readonly number[],
    ys: readonly (readonly number[])[],
    fs: readonly (readonly number[])[] | ((t: number, y: number[]) => number[])
  ): OdeSolution {
    if (ts.length < 2 || ys.length !== ts.length) {
      throw new RangeError('OdeSolution.fromTrajectory: ts and ys must have the same length >= 2');
    }
    const derivs: readonly (readonly number[])[] =
      typeof fs === 'function' ? ts.map((tk, k) => fs(tk, ys[k].slice())) : fs;
    if (derivs.length !== ts.length) {
      throw new RangeError('OdeSolution.fromTrajectory: fs length must match ts length');
    }
    const interps: HermiteDenseOutput[] = [];
    for (let i = 0; i < ts.length - 1; i++) {
      interps.push(
        new HermiteDenseOutput(ts[i], ts[i + 1], ys[i], ys[i + 1], derivs[i], derivs[i + 1])
      );
    }
    return new OdeSolution(ts, interps);
  }

  /** Locate the segment index in `0 .. nSegments - 1` for scalar time `t`. */
  private segmentIndex(t: number): number {
    const arr = this.tsSorted;
    const m = arr.length;
    // SciPy searchsorted side: 'left' when (ascending !== altSegment), 'right' otherwise
    const useRight = this.ascending === this.altSegment;
    let lo = 0;
    let hi = m;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (useRight ? arr[mid] <= t : arr[mid] < t) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    let idx = lo - 1;
    if (idx < 0) idx = 0;
    if (idx > this.nSegments - 1) idx = this.nSegments - 1;
    return this.ascending ? idx : this.nSegments - 1 - idx;
  }

  /**
   * Evaluate the continuous ODE solution at scalar time `t` or a 1-D array of times `ts`.
   *
   * - Scalar `t`: returns `number[]` of length `n` (state vector at `t`).
   * - Array `ts` of length `m`: returns `number[][]` of shape `(n, m)`.
   *
   * @param t - Evaluation time or 1-D array of evaluation times
   * @returns Interpolated state vector or `(n, m)` matrix
   * @throws TypeError when `t` is neither a number nor a 1-D array of numbers
   */
  evaluate(t: number): number[];
  evaluate(t: readonly number[] | Float64Array): number[][];
  evaluate(t: number | readonly number[] | Float64Array): number[] | number[][];
  evaluate(t: number | readonly number[] | Float64Array): number[] | number[][] {
    if (typeof t === 'number') {
      const seg = this.segmentIndex(t);
      return this.interpolants[seg].evaluate(t);
    }
    if (Array.isArray(t) || t instanceof Float64Array) {
      const len = t.length;
      if (len === 0) {
        const probe = this.interpolants[0].evaluate(this.ts[0]);
        return Array.from({ length: probe.length }, () => []);
      }
      const cols: number[][] = new Array<number[]>(len);
      for (let j = 0; j < len; j++) {
        const tj = t[j];
        if (typeof tj !== 'number') {
          throw new TypeError('OdeSolution.evaluate: all time entries must be numbers');
        }
        cols[j] = this.interpolants[this.segmentIndex(tj)].evaluate(tj);
      }
      const n = cols[0].length;
      const out: number[][] = Array.from({ length: n }, () => new Array<number>(len));
      for (let j = 0; j < len; j++) {
        for (let i = 0; i < n; i++) {
          out[i][j] = cols[j][i];
        }
      }
      return out;
    }
    throw new TypeError('OdeSolution.evaluate: t must be a number or a 1-D array of numbers');
  }
}
