/**
 * Two-dimensional correlation, lag indices, separable FIR filtering and order-statistic
 * filtering, matching `scipy.signal.correlate2d`, `correlation_lags`, `sepfir2d` and
 * `order_filter`.
 *
 * @packageDocumentation
 */
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { assertAllocSize } from '../../shared/limits.js';
import { reshapeToNested, shapeSize, unwrapRealND, type NdRealBuffer } from '../nd-fft-core.js';
import type { ConvMode } from './conv.js';

/** Boundary of {@link correlate2d}: constant padding, circular, or mirrored with the edge repeated. */
export type Correlate2dBoundary = 'fill' | 'wrap' | 'symm';

/** Options for {@link correlate2d}. */
export interface Correlate2dOptions {
  /** `'full'` (default), `'same'` (size of `in1`), or `'valid'`. */
  mode?: ConvMode;
  /** Boundary rule (default `'fill'`). */
  boundary?: Correlate2dBoundary;
  /** Padding value of the `'fill'` boundary (default `0`). */
  fillvalue?: number;
}

function checkMode(fn: string, mode: unknown): ConvMode {
  if (mode !== 'full' && mode !== 'same' && mode !== 'valid') {
    throw new RangeError(`${fn}: mode must be 'full', 'same' or 'valid' (got ${String(mode)})`);
  }
  return mode;
}

function read2D(fn: string, name: string, x: unknown): NdRealBuffer {
  const buf = unwrapRealND(fn, x);
  if (buf.shape.length !== 2) {
    throw new RangeError(`${fn}: ${name} must be a 2-D array (got ${buf.shape.length}-D)`);
  }
  if (buf.data.length === 0) throw new RangeError(`${fn}: ${name} must not be empty`);
  return buf;
}

/** Index of the sample that a boundary rule puts at position `i`, or `-1` for the fill value. */
function boundaryIndex(i: number, n: number, boundary: Correlate2dBoundary): number {
  if (i >= 0 && i < n) return i;
  if (boundary === 'fill') return -1;
  const period = boundary === 'wrap' ? n : 2 * n;
  const m = ((i % period) + period) % period;
  return m < n ? m : 2 * n - 1 - m;
}

/**
 * Cross-correlate two real 2-D arrays, matching
 * `scipy.signal.correlate2d(in1, in2, mode='full', boundary='fill', fillvalue=0)`.
 *
 * `out[k, l] = sum in1[i + k, j + l] * in2[i, j]`. In `'valid'` mode one array must be at least as
 * large as the other in both dimensions; when that is `in2`, the result is the reversed
 * correlation of the exchanged arrays, as in SciPy. (SciPy also accepts complex arrays.)
 *
 * @param in1 - First array
 * @param in2 - Second array
 * @param modeOrOpts - Output size, or `{ mode?, boundary?, fillvalue? }`
 * @param boundary - Boundary rule when the third argument is a mode
 * @param fillvalue - Fill value when the third argument is a mode
 * @returns Correlation array
 * @example
 * correlate2d([[1, 2], [3, 4]], [[1, 0], [0, 1]], 'valid'); // [[5]]
 */
export function correlate2d(
  in1: readonly (readonly number[])[],
  in2: readonly (readonly number[])[],
  modeOrOpts?: ConvMode | Correlate2dOptions,
  boundary?: Correlate2dBoundary,
  fillvalue?: number
): number[][] {
  const opts: Correlate2dOptions =
    typeof modeOrOpts === 'object' && modeOrOpts !== null
      ? modeOrOpts
      : { mode: modeOrOpts, boundary, fillvalue };
  const mode = checkMode('correlate2d', opts.mode ?? 'full');
  const rule = opts.boundary ?? 'fill';
  if (rule !== 'fill' && rule !== 'wrap' && rule !== 'symm') {
    throw new RangeError(
      `correlate2d: boundary must be 'fill', 'wrap' or 'symm' (got ${String(rule)})`
    );
  }
  const fill = opts.fillvalue ?? 0;
  if (typeof fill !== 'number') {
    throw new TypeError(`correlate2d: fillvalue must be a number (got ${typeof fill})`);
  }
  let a = read2D('correlate2d', 'in1', in1);
  let b = read2D('correlate2d', 'in2', in2);
  let swapped = false;
  if (mode === 'valid') {
    const covers = (x: NdRealBuffer, y: NdRealBuffer): boolean =>
      x.shape[0] >= y.shape[0] && x.shape[1] >= y.shape[1];
    if (!covers(a, b)) {
      if (!covers(b, a)) {
        throw new RangeError(
          "correlate2d: for 'valid' mode, one input must be at least as large as the other in every dimension"
        );
      }
      [a, b] = [b, a];
      swapped = true;
    }
  }
  const [m1, n1] = a.shape;
  const [m2, n2] = b.shape;
  // Size of an axis and the first index of `in1` that the first output sample reads.
  const axis = (s1: number, s2: number): [number, number] =>
    mode === 'full'
      ? [s1 + s2 - 1, 1 - s2]
      : mode === 'same'
        ? [s1, -((s2 - 1) >> 1)]
        : [s1 - s2 + 1, 0];
  const [rows, r0] = axis(m1, m2);
  const [cols, c0] = axis(n1, n2);
  assertAllocSize('correlate2d', [rows, cols]);
  const colIndex = Array.from({ length: cols + n2 - 1 }, (_, j) => boundaryIndex(c0 + j, n1, rule));
  const out = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < m2; i++) {
      const ri = boundaryIndex(r0 + r + i, m1, rule);
      for (let c = 0; c < cols; c++) {
        let sum = 0;
        for (let j = 0; j < n2; j++) {
          const ci = colIndex[c + j];
          sum += (ri < 0 || ci < 0 ? fill : a.data[ri * n1 + ci]) * b.data[i * n2 + j];
        }
        out[r][c] += sum;
      }
    }
  }
  return swapped ? out.reverse().map((row) => row.reverse()) : out;
}

/**
 * Lag of each element of a 1-D cross-correlation, matching
 * `scipy.signal.correlation_lags(in1_len, in2_len, mode='full')`.
 *
 * @param in1Len - Length of the first input (positive integer)
 * @param in2Len - Length of the second input (positive integer)
 * @param mode - Mode of the correlation: `'full'` (default), `'same'` or `'valid'`
 * @returns Lags of `in1` relative to `in2`, in the order of the correlation output
 * @example
 * correlationLags(4, 2); // [-1, 0, 1, 2, 3]
 */
export function correlationLags(in1Len: number, in2Len: number, mode: ConvMode = 'full'): number[] {
  for (const [name, n] of [
    ['in1Len', in1Len],
    ['in2Len', in2Len],
  ] as const) {
    if (typeof n !== 'number') {
      throw new TypeError(`correlationLags: ${name} must be a number (got ${typeof n})`);
    }
    if (!Number.isInteger(n) || n < 1) {
      throw new RangeError(`correlationLags: ${name} must be a positive integer (got ${n})`);
    }
  }
  const m = checkMode('correlationLags', mode);
  assertAllocSize('correlationLags', [in1Len + in2Len - 1]);
  const range = (from: number, to: number): number[] =>
    Array.from({ length: to - from }, (_, i) => from + i);
  if (m === 'valid') {
    const bound = in1Len - in2Len;
    return bound >= 0 ? range(0, bound + 1) : range(bound, 1);
  }
  const lags = range(1 - in2Len, in1Len);
  if (m === 'full') return lags;
  const start = (lags.length >> 1) - (in1Len >> 1);
  return lags.slice(start, start + in1Len);
}

/**
 * Convolve a 2-D array with a separable FIR filter, matching
 * `scipy.signal.sepfir2d(input, hrow, hcol)`.
 *
 * `hrow` filters along each row and `hcol` along each column. The input is extended by mirror
 * images that repeat the edge sample, as in the `'symm'` boundary of {@link correlate2d}.
 *
 * @param input - Real 2-D array
 * @param hrow - Row filter of odd length
 * @param hcol - Column filter of odd length
 * @returns Filtered array of the size of `input`
 * @example
 * sepfir2d([[0, 0, 0], [0, 1, 0], [0, 0, 0]], [1, 2, 1], [1, 2, 1]); // [[1, 2, 1], [2, 4, 2], [1, 2, 1]]
 */
export function sepfir2d(
  input: readonly (readonly number[])[],
  hrow: readonly number[] | Float64Array,
  hcol: readonly number[] | Float64Array
): number[][] {
  const buf = read2D('sepfir2d', 'input', input);
  const [rows, cols] = buf.shape;
  const row = numberVector('sepfir2d', hrow);
  const col = numberVector('sepfir2d', hcol);
  if (row.length % 2 !== 1 || col.length % 2 !== 1) {
    throw new RangeError('sepfir2d: hrow and hcol must have odd length');
  }
  const hr = row.length >> 1;
  const hc = col.length >> 1;
  const tmp = new Float64Array(rows * cols);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let sum = 0;
      for (let k = -hr; k <= hr; k++) {
        sum += row[k + hr] * buf.data[r * cols + boundaryIndex(c - k, cols, 'symm')];
      }
      tmp[r * cols + c] = sum;
    }
  }
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      let sum = 0;
      for (let k = -hc; k <= hc; k++) {
        sum += col[k + hc] * tmp[boundaryIndex(r - k, rows, 'symm') * cols + c];
      }
      return sum;
    })
  );
}

/**
 * Order-statistic filter of an N-D array, matching `scipy.signal.order_filter(a, domain, rank)`.
 *
 * Each output element is element number `rank` (from 0, or from the end when negative) of the
 * sorted input values under the nonzero elements of `domain`, which is centered on the output
 * element. Values outside the array are `0`.
 *
 * @param a - Real N-D array
 * @param domain - Mask with the same number of dimensions as `a` and an odd size in each
 * @param rank - Element to select from the sorted neighborhood
 * @returns Array of the shape of `a`
 * @example
 * orderFilter([4, 1, 3], [1, 1, 1], 1); // [1, 3, 1]
 */
export function orderFilter(
  a: readonly number[] | Float64Array,
  domain: readonly number[] | Float64Array,
  rank: number
): number[];
export function orderFilter(
  a: readonly (readonly number[])[],
  domain: readonly (readonly number[])[],
  rank: number
): number[][];
export function orderFilter(a: unknown, domain: unknown, rank: number): unknown;
export function orderFilter(a: unknown, domain: unknown, rank: number): unknown {
  const x = unwrapRealND('orderFilter', a);
  const mask = unwrapRealND('orderFilter', domain);
  if (x.shape.length !== mask.shape.length) {
    throw new RangeError(
      `orderFilter: domain must have as many dimensions as a (got ${mask.shape.length} and ${x.shape.length})`
    );
  }
  if (mask.shape.some((d) => d % 2 !== 1)) {
    throw new RangeError(
      'orderFilter: each dimension of domain must have an odd number of elements'
    );
  }
  if (typeof rank !== 'number') {
    throw new TypeError(`orderFilter: rank must be a number (got ${typeof rank})`);
  }
  const ndim = x.shape.length;
  const offsets: number[][] = [];
  for (let i = 0; i < mask.data.length; i++) {
    if (mask.data[i] === 0) continue;
    const offset = new Array<number>(ndim);
    let rest = i;
    for (let d = ndim - 1; d >= 0; d--) {
      offset[d] = (rest % mask.shape[d]) - (mask.shape[d] >> 1);
      rest = Math.floor(rest / mask.shape[d]);
    }
    offsets.push(offset);
  }
  const count = offsets.length;
  if (count === 0) throw new RangeError('orderFilter: domain must have a nonzero element');
  const pick = rank < 0 ? rank + count : rank;
  if (!Number.isInteger(pick) || pick < 0 || pick >= count) {
    throw new RangeError(
      `orderFilter: rank must be an integer in [${-count}, ${count - 1}] (got ${rank})`
    );
  }
  const out = new Float64Array(shapeSize(x.shape));
  const position = new Array<number>(ndim).fill(0);
  const window = new Float64Array(count);
  for (let i = 0; i < out.length; i++) {
    for (let k = 0; k < count; k++) {
      let index = 0;
      let inside = true;
      for (let d = 0; d < ndim; d++) {
        const at = position[d] + offsets[k][d];
        if (at < 0 || at >= x.shape[d]) {
          inside = false;
          break;
        }
        index = index * x.shape[d] + at;
      }
      window[k] = inside ? x.data[index] : 0;
    }
    out[i] = window.sort()[pick];
    for (let d = ndim - 1; d >= 0 && ++position[d] === x.shape[d]; d--) position[d] = 0;
  }
  return reshapeToNested(out, x.shape);
}
