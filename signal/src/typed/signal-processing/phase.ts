import {
  matrixResult,
  matrixVector,
  vectorResult,
  type OutputMatrix,
} from '@danielsimonjr/mathts-geometry/internal';
import {
  collectionSize,
  matrixRows,
  vectorCoordinates,
  vectorMatrixEntries,
  type ScientificVector,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { toSamples } from '@danielsimonjr/mathts-core/factory-substrate';

/** 64-bit float (default for decimals) */
type f64 = number;
/** 32-bit signed integer */
type i32 = number;

// =============================================================================
// Group Delay
// =============================================================================

/**
 * Compute the group delay of a digital filter defined by numerator and
 * denominator polynomial coefficients.
 *
 * Group delay is the negative derivative of the phase response with
 * respect to angular frequency.
 *
 * @param b - Numerator coefficients (FIR for IIR: b/a)
 * @param a - Denominator coefficients (use [1] for FIR)
 * @param w - Optional array of angular frequencies; defaults to 512 points in [0, pi]
 * @returns Object with { w: number[], delay: number[] }
 */
export const groupDelay = /* @__PURE__ */ mathTyped('groupDelay', {
  'any, any': groupDelayValue,
  'any, any, any': groupDelayValue,
}) as typeof groupDelayValue;

function groupDelayValue(
  numerator: ScientificVector,
  denominator: ScientificVector,
  frequencies?: ScientificVector
): { w: number[]; delay: number[] } {
  const b = vectorCoordinates('groupDelay', numerator);
  const a = vectorCoordinates('groupDelay', denominator);
  const w = frequencies === undefined ? undefined : vectorCoordinates('groupDelay', frequencies);
  const nFreqs: i32 = w ? w.length : 512;
  const freqs: number[] = w
    ? w
    : Array.from({ length: nFreqs }, (_, i) => (i * Math.PI) / (nFreqs - 1));

  const delay: number[] = new Array(nFreqs);

  for (let fi: i32 = 0; fi < nFreqs; fi++) {
    const omega: f64 = freqs[fi];

    // Evaluate B(e^jw) and its derivative
    let bRe: f64 = 0,
      bIm: f64 = 0,
      dbRe: f64 = 0,
      dbIm: f64 = 0;
    for (let k: i32 = 0; k < b.length; k++) {
      const c: f64 = Math.cos(k * omega);
      const s: f64 = Math.sin(k * omega);
      bRe += b[k] * c;
      bIm -= b[k] * s;
      dbRe -= k * b[k] * s;
      dbIm -= k * b[k] * c;
    }

    // Evaluate A(e^jw) and its derivative
    let aRe: f64 = 0,
      aIm: f64 = 0,
      daRe: f64 = 0,
      daIm: f64 = 0;
    for (let k: i32 = 0; k < a.length; k++) {
      const c: f64 = Math.cos(k * omega);
      const s: f64 = Math.sin(k * omega);
      aRe += a[k] * c;
      aIm -= a[k] * s;
      daRe -= k * a[k] * s;
      daIm -= k * a[k] * c;
    }

    // H = B/A, group delay = -d(angle(H))/dw
    // Using: gd = Re{ (B'*A - B*A') / (B*A) } where ' = d/dw (complex)
    // Simplification: gd = Re{B'/B} - Re{A'/A}
    const bMagSq: f64 = bRe * bRe + bIm * bIm;
    const aMagSq: f64 = aRe * aRe + aIm * aIm;

    if (bMagSq < 1e-30 || aMagSq < 1e-30) {
      delay[fi] = 0;
    } else {
      // gd = -Im{H'/H} = Im{A'/A} - Im{B'/B}
      // Im{X'/X} = (X'_im * X_re - X'_re * X_im) / |X|^2
      const imBB: f64 = (dbIm * bRe - dbRe * bIm) / bMagSq;
      const imAA: f64 = (daIm * aRe - daRe * aIm) / aMagSq;
      delay[fi] = imAA - imBB;
    }
  }

  return { w: freqs, delay };
}

// =============================================================================
// Unwrap Phase
// =============================================================================

/**
 * Floating-point remainder with the sign of the divisor, as `numpy.mod` (`npy_divmod`) for
 * floats. A zero result is +0 for a positive divisor. A NaN or an infinite dividend gives NaN.
 * `((a % b) + b) % b` is not the same: its addition rounds.
 */
function floatMod(a: f64, b: f64): f64 {
  let r: f64 = a % b;
  if (r !== 0) {
    if (r < 0 !== b < 0) r += b;
  } else {
    // A zero remainder takes the sign of the divisor (`copysign(0, b)` in `npy_divmod`).
    r = b < 0 ? -0 : 0;
  }
  return r;
}

/**
 * Options for `unwrapPhase` matching `numpy.unwrap` and MATLAB `unwrap`.
 */
export interface UnwrapPhaseOptions {
  /**
   * Maximum discontinuity threshold before unwrapping (default `period / 2`).
   * Values smaller than `period / 2` behave as `period / 2`, matching `numpy.unwrap`.
   */
  discont?: number;
  /**
   * MATLAB spelling of `discont`: jump tolerance in radians (or period units).
   * Takes effect when `discont` is omitted.
   */
  tol?: number;
  /**
   * Axis along which to unwrap (`0` or `-1` for 1-D inputs; `0`, `1`, `-1`, or `-2` for 2-D inputs).
   * Defaults to `-1` (the last axis) when options are provided.
   */
  axis?: number;
  /**
   * MATLAB 1-based dimension along which to unwrap (`1` for columns, `2` for rows).
   * Takes effect when `axis` is omitted.
   */
  dim?: number;
  /**
   * Range period over which the phase wraps (default `2 * Math.PI`).
   */
  period?: number;
}

/** Public call signatures for `unwrapPhase`. */
export interface UnwrapPhaseCallable {
  (phase: number[] | Float64Array, options?: UnwrapPhaseOptions): number[];
  (phase: number[][], options: UnwrapPhaseOptions): number[][];
  (phase: VectorMatrix, options?: UnwrapPhaseOptions): OutputMatrix;
  readonly name: string;
  readonly signatures: Readonly<Record<string, (...args: readonly unknown[]) => unknown>>;
}

/**
 * Unwrap phase angles by adding multiples of `period`, so no step between neighbours exceeds
 * `max(discont, period / 2)`.
 *
 * This matches `numpy.unwrap(phase, discont=..., axis=..., period=...)` with defaults
 * `period = 2 * Math.PI` and `discont = period / 2`: each correction comes from the raw difference
 * of two neighbours, and the corrections add up in one pass, so the cost is O(n) at any phase
 * value. A step of exactly `-period/2` becomes `+period/2` when the raw step was positive.
 * A step that is NaN, infinite or overflows has no wrapped value: that entry and every later
 * entry are NaN, as in NumPy.
 *
 * When called with one argument (`unwrapPhase(phase)`), input validation is unchanged: nested
 * arrays and non-vector matrices are rejected. Pass an options object (for example `{ axis: 1 }`
 * or `{ period: 360 }` or MATLAB `{ tol: Math.PI, dim: 1 }`) to unwrap 2-D arrays or matrices.
 *
 * @param phase - Phase values (1-D array, typed array, vector Matrix, or 2-D array/Matrix with options)
 * @param options - Optional `{ discont, tol, axis, dim, period }` settings matching `numpy.unwrap` / MATLAB `unwrap`
 * @returns Unwrapped phase values preserving array shape or matrix storage class
 * @throws TypeError for invalid input or option types, or a nested Array without options
 * @throws RangeError for invalid `period`, `discont`/`tol`, out-of-bounds `axis`/`dim`, or ragged 2-D input
 */
export const unwrapPhase: UnwrapPhaseCallable = /* @__PURE__ */ mathTyped('unwrapPhase', {
  any: (phase: unknown) => unwrapPhaseImpl(phase, undefined),
  'any, Object | undefined': (phase: unknown, options?: UnwrapPhaseOptions) =>
    unwrapPhaseImpl(phase, options),
}) as UnwrapPhaseCallable;

function parseUnwrapOptions(options: UnwrapPhaseOptions | undefined): {
  period: f64;
  threshold: f64;
  axis: number | undefined;
} {
  if (options === undefined) {
    return { period: 2 * Math.PI, threshold: Math.PI, axis: undefined };
  }
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new TypeError('unwrapPhase: options must be a plain object');
  }

  let period: f64 = 2 * Math.PI;
  if (options.period !== undefined) {
    if (typeof options.period !== 'number') {
      throw new TypeError('unwrapPhase: period must be a number');
    }
    if (!Number.isFinite(options.period) || !(options.period > 0)) {
      throw new RangeError('unwrapPhase: period must be a finite positive number');
    }
    period = options.period;
  }

  const half: f64 = period / 2;
  let threshold: f64 = half;
  const discontRaw = options.discont !== undefined ? options.discont : options.tol;
  if (discontRaw !== undefined) {
    if (typeof discontRaw !== 'number') {
      throw new TypeError('unwrapPhase: discont/tol must be a number');
    }
    if (Number.isNaN(discontRaw)) {
      throw new RangeError('unwrapPhase: discont/tol must not be NaN');
    }
    threshold = Math.max(discontRaw, half);
  }

  let axis: number | undefined = undefined;
  if (options.axis !== undefined) {
    if (typeof options.axis !== 'number') {
      throw new TypeError('unwrapPhase: axis must be an integer');
    }
    if (!Number.isInteger(options.axis)) {
      throw new RangeError('unwrapPhase: axis must be an integer');
    }
    axis = options.axis;
  } else if (options.dim !== undefined) {
    if (typeof options.dim !== 'number') {
      throw new TypeError('unwrapPhase: dim must be a positive integer');
    }
    if (!Number.isInteger(options.dim) || options.dim < 1) {
      throw new RangeError('unwrapPhase: dim must be a positive integer (1-based)');
    }
    axis = options.dim - 1;
  }

  return { period, threshold, axis };
}

function unwrap1D(samples: ArrayLike<number>, period: f64, threshold: f64): number[] {
  const n: i32 = samples.length;
  if (n === 0) return [];
  const half: f64 = period / 2;
  const result: number[] = new Array<number>(n);
  let previous: f64 = samples[0];
  result[0] = previous;
  let cumulative: f64 = 0;
  for (let i: i32 = 1; i < n; i++) {
    const current: f64 = samples[i];
    const diff: f64 = current - previous;
    previous = current;
    // A step below threshold keeps its value: its correction is zero, so the remainder (a slow
    // fmod) runs only for a step >= threshold, or a NaN step, whose correction is NaN.
    if (!(Math.abs(diff) < threshold)) {
      let wrapped: f64 = floatMod(diff + half, period) - half;
      if (wrapped === -half && diff > 0) wrapped = half;
      cumulative += wrapped - diff;
    }
    result[i] = current + cumulative;
  }
  return result;
}

function unwrap2DRows(
  rows: readonly (readonly number[])[],
  axis: number,
  period: f64,
  threshold: f64
): number[][] {
  const resolved = axis < 0 ? axis + 2 : axis;
  if (resolved !== 0 && resolved !== 1) {
    throw new RangeError(`unwrapPhase: axis ${axis} is out of bounds for 2-D input`);
  }
  const nRows = rows.length;
  if (nRows === 0) return [];
  const nCols = rows[0].length;
  for (let r = 1; r < nRows; r++) {
    if (rows[r].length !== nCols) {
      throw new RangeError('unwrapPhase: 2-D phase array must be rectangular');
    }
  }
  if (resolved === 1) {
    const out: number[][] = new Array<number[]>(nRows);
    for (let r = 0; r < nRows; r++) {
      out[r] = unwrap1D(rows[r], period, threshold);
    }
    return out;
  }
  const out: number[][] = Array.from({ length: nRows }, () => new Array<number>(nCols));
  const col = new Array<number>(nRows);
  for (let c = 0; c < nCols; c++) {
    for (let r = 0; r < nRows; r++) col[r] = rows[r][c];
    const unwrapped = unwrap1D(col, period, threshold);
    for (let r = 0; r < nRows; r++) out[r][c] = unwrapped[r];
  }
  return out;
}

function validate2DNumberArray(phase: readonly unknown[]): number[][] {
  const out: number[][] = new Array<number[]>(phase.length);
  for (let r = 0; r < phase.length; r++) {
    const row = phase[r];
    if (!Array.isArray(row)) {
      throw new TypeError('unwrapPhase: 2-D phase array must contain numeric rows');
    }
    const numRow = new Array<number>(row.length);
    for (let c = 0; c < row.length; c++) {
      const v = row[c];
      if (typeof v !== 'number') {
        throw new TypeError('unwrapPhase: 2-D phase array entries must be numbers');
      }
      numRow[c] = v;
    }
    out[r] = numRow;
  }
  return out;
}

function unwrapPhaseImpl(
  phase: unknown,
  options: UnwrapPhaseOptions | undefined
): number[] | number[][] | OutputMatrix {
  const { period, threshold, axis } = parseUnwrapOptions(options);

  if (matrixVector(phase)) {
    const shape = collectionSize(phase);
    if (options === undefined) {
      const samples = vectorMatrixEntries('unwrapPhase', phase) as number[];
      return vectorResult(phase, unwrap1D(samples, period, threshold));
    }
    if (shape.length === 1) {
      if (axis !== undefined && axis !== 0 && axis !== -1) {
        throw new RangeError(`unwrapPhase: axis ${axis} is out of bounds for 1-D input`);
      }
      const samples = vectorMatrixEntries('unwrapPhase', phase) as number[];
      return vectorResult(phase, unwrap1D(samples, period, threshold));
    }
    if (shape.length === 2) {
      const [nRows, nCols] = shape;
      if (axis === undefined && (nRows === 1 || nCols === 1)) {
        const samples = vectorMatrixEntries('unwrapPhase', phase) as number[];
        return vectorResult(phase, unwrap1D(samples, period, threshold));
      }
      const rows = validate2DNumberArray(matrixRows('unwrapPhase', phase));
      const unwrapped = unwrap2DRows(rows, axis ?? -1, period, threshold);
      return matrixResult(phase, unwrapped, [nRows, nCols]);
    }
    throw new RangeError('unwrapPhase: only 1-D and 2-D matrices are supported');
  }

  if (Array.isArray(phase) && Array.isArray(phase[0])) {
    if (options === undefined) {
      throw new TypeError('unwrapPhase: phase must be a 1-D array or a typed array');
    }
    const rows = validate2DNumberArray(phase);
    return unwrap2DRows(rows, axis ?? -1, period, threshold);
  }

  if (axis !== undefined && axis !== 0 && axis !== -1) {
    throw new RangeError(`unwrapPhase: axis ${axis} is out of bounds for 1-D input`);
  }

  // An array is read in place: a Float64Array copy of it costs more than the loop. Any other
  // value goes through toSamples, which converts a typed array and rejects the rest by name.
  const samples: ArrayLike<number> = Array.isArray(phase)
    ? (phase as number[])
    : toSamples('unwrapPhase', phase, 'phase');
  return unwrap1D(samples, period, threshold);
}
