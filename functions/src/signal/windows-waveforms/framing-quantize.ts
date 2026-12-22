/**
 * Framing, dimension shifting, uniform quantization, Mathcad noise/Walsh/correlation
 * helpers, and Mathematica standardization:
 * `buffer`, `framesig`, `shiftdata`, `unshiftdata`, `uencode`, `udecode`, `quantize`,
 * `gaussn`, `onefn`, `whiten`, `walsh`, `lcorr`, `plcorr`, `timecorr`, `standardize`.
 *
 * @packageDocumentation
 */

import { assertAllocSize, numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { assertLoopOrder } from '../../shared/limits.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { fwht, type FwhtOrdering } from '../transforms-extra.js';
import { getWindow, type WindowSpec } from './windows.js';

type RealSeq = readonly number[] | Float64Array;

function assertFinite(fn: string, name: string, value: number): void {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number, got ${typeof value}`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${name} must be finite, got ${value}`);
  }
}

// =============================================================================
// Framing (MATLAB buffer, framesig)
// =============================================================================

/** Result returned by {@link buffer}, matching MATLAB `[y, z, opt] = buffer(x, n, p, opt)`. */
export interface BufferResult {
  /** Column-framed matrix of shape `[n, numFrames]` (`y[row][col]` is sample `row` of frame `col`). */
  y: number[][];
  /** Unframed trailing samples from the final incomplete frame. */
  z: number[];
  /** Final state (`number[]` of length `p` when `p > 0`, or residual skip count when `p < 0`). */
  opt: number[] | number;
}

/**
 * Partition a 1-D signal into overlapping or underlapping data frames, matching
 * MATLAB `[y, z, opt] = buffer(x, n, p, opt)`.
 *
 * - `p > 0`: overlap of `p` samples (`p < n`). `opt` may be `'nodelay'` (first frame
 *   begins at `x[0]`) or an initial-condition vector of length `p` (default zeros).
 * - `p = 0`: contiguous non-overlapping frames of length `n`.
 * - `p < 0`: underlap skipping `-p` samples between frames; `opt` is an initial skip
 *   integer in `[0, -p]` (default `0`).
 *
 * @param x - 1-D input signal
 * @param n - Frame length (positive integer, number of rows in `y`)
 * @param p - Overlap (`0 <= p < n`) or underlap (`p < 0`), default `0`
 * @param opt - Initial condition vector, `'nodelay'`, or initial skip count
 * @returns `{ y, z, opt }`
 */
export function buffer(
  x: RealSeq,
  n: number,
  p: number = 0,
  opt?: 'nodelay' | RealSeq | number
): BufferResult {
  const sig = numberVector('buffer', x);
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 1) {
    throw new RangeError(`buffer: frame length n must be a positive integer, got ${String(n)}`);
  }
  if (typeof p !== 'number' || !Number.isInteger(p) || p >= n) {
    throw new RangeError(`buffer: p must be an integer < n (${n}), got ${String(p)}`);
  }

  const step = n - p; // > 0
  if (p > 0) {
    let stream: number[];
    if (opt === 'nodelay') {
      stream = sig.slice();
    } else if (opt === undefined) {
      stream = [...new Array<number>(p).fill(0), ...sig];
    } else if (Array.isArray(opt) || opt instanceof Float64Array) {
      const init = numberVector('buffer', opt as RealSeq);
      if (init.length !== p) {
        throw new RangeError(
          `buffer: initial condition length (${init.length}) must equal p (${p})`
        );
      }
      stream = [...init, ...sig];
    } else {
      throw new TypeError(
        "buffer: for p > 0, opt must be 'nodelay' or a numeric vector of length p"
      );
    }

    if (stream.length === 0) {
      return { y: Array.from({ length: n }, () => []), z: [], opt: new Array<number>(p).fill(0) };
    }

    const numFull = stream.length >= n ? Math.floor((stream.length - n) / step) + 1 : 0;
    const cols: number[][] = [];
    for (let c = 0; c < numFull; c++) {
      const start = c * step;
      cols.push(stream.slice(start, start + n));
    }
    const consumedEnd = numFull > 0 ? (numFull - 1) * step + n : 0;
    const z =
      numFull > 0 ? (consumedEnd < stream.length ? stream.slice(consumedEnd) : []) : sig.slice();
    const lastOpt =
      numFull > 0
        ? stream.slice(consumedEnd - p, consumedEnd)
        : opt === 'nodelay'
          ? new Array<number>(p).fill(0)
          : opt === undefined
            ? new Array<number>(p).fill(0)
            : stream.slice(0, p);

    const y: number[][] = Array.from({ length: n }, (_, row) => cols.map((col) => col[row]));
    return { y, z, opt: lastOpt };
  }

  // p <= 0 (contiguous or underlap)
  let skip = 0;
  if (opt !== undefined && opt !== 'nodelay') {
    if (typeof opt !== 'number' || !Number.isInteger(opt) || opt < 0 || opt > -p) {
      throw new RangeError(`buffer: for p <= 0, opt skip must be an integer in [0, ${-p}]`);
    }
    skip = opt;
  }

  const cols: number[][] = [];
  let pos = skip;
  while (pos + n <= sig.length) {
    cols.push(sig.slice(pos, pos + n));
    pos += step;
  }
  let z: number[] = [];
  let nextSkip = 0;
  if (pos < sig.length) {
    z = sig.slice(pos);
    nextSkip = 0;
  } else {
    nextSkip = pos - sig.length;
  }
  const y: number[][] = Array.from({ length: n }, (_, row) => cols.map((col) => col[row]));
  return { y, z, opt: nextSkip };
}

/**
 * Frame a 1-D signal into overlapping windowed frames (`framesig(sig, frameLen, frameStep, winFunc)`).
 *
 * Zero-pads the final partial frame so every returned row has exact length `round(frameLen)`.
 *
 * @param sig - Input 1-D real signal
 * @param frameLen - Length of each frame in samples (`>= 1`, rounded to nearest integer)
 * @param frameStep - Step size between consecutive frame starts (`>= 1`, rounded to nearest integer)
 * @param winFunc - Optional window weights array, generator `(n: number) => number[]`, or {@link WindowSpec}
 * @returns 2-D matrix of shape `[numFrames, frameLen]`
 */
export function framesig(
  sig: RealSeq,
  frameLen: number,
  frameStep: number,
  winFunc?: RealSeq | ((n: number) => number[]) | WindowSpec
): number[][] {
  const x = numberVector('framesig', sig);
  assertFinite('framesig', 'frameLen', frameLen);
  assertFinite('framesig', 'frameStep', frameStep);
  const fLen = Math.round(frameLen);
  const fStep = Math.round(frameStep);
  if (fLen < 1) throw new RangeError(`framesig: frameLen must round to >= 1, got ${frameLen}`);
  if (fStep < 1) throw new RangeError(`framesig: frameStep must round to >= 1, got ${frameStep}`);

  const slen = x.length;
  if (slen === 0) return [];

  const numFrames = slen <= fLen ? 1 : 1 + Math.ceil((slen - fLen) / fStep);
  assertAllocSize('framesig', [numFrames, fLen]);

  let win: number[] | undefined;
  if (winFunc !== undefined) {
    if (typeof winFunc === 'function') {
      win = winFunc(fLen);
    } else if (
      winFunc instanceof Float64Array ||
      (Array.isArray(winFunc) && (winFunc.length === 0 || typeof winFunc[0] === 'number'))
    ) {
      win = numberVector('framesig', winFunc as RealSeq);
    } else {
      win = getWindow(winFunc as WindowSpec, fLen, { sym: true });
    }
    if (win.length !== fLen) {
      throw new RangeError(`framesig: window length (${win.length}) must equal frameLen (${fLen})`);
    }
  }

  const out: number[][] = new Array<number[]>(numFrames);
  for (let f = 0; f < numFrames; f++) {
    const start = f * fStep;
    const row = new Array<number>(fLen);
    for (let i = 0; i < fLen; i++) {
      const sample = start + i < slen ? x[start + i] : 0;
      row[i] = win ? sample * win[i] : sample;
    }
    out[f] = row;
  }
  return out;
}

// =============================================================================
// N-D Dimension Shifting (MATLAB shiftdata / unshiftdata)
// =============================================================================

/** Recursive N-D numeric array type. */
export type NestedNumberArray = number | NestedNumberArray[];

/** Result of {@link shiftdata}, matching MATLAB `[x, perm, nshifts] = shiftdata(x, dim)`. */
export interface ShiftDataResult {
  /** Shifted / permuted array with target dimension moved to axis 0. */
  x: NestedNumberArray;
  /** 1-based permutation vector applied (when `dim` was provided), or `null` when leading singletons were shifted. */
  perm: number[] | null;
  /** Number of leading singleton dimensions shifted (when `dim` was omitted; `0` otherwise). */
  nshifts: number;
}

function getNdShape(arr: unknown, fn: string): number[] {
  if (!Array.isArray(arr)) {
    throw new TypeError(`${fn}: expected a nested numeric array`);
  }
  const shape: number[] = [];
  let cur: unknown = arr;
  while (Array.isArray(cur)) {
    shape.push(cur.length);
    if (cur.length === 0) break;
    cur = cur[0];
  }
  return shape;
}

function flattenNd(
  arr: unknown,
  shape: readonly number[],
  depth: number,
  out: number[],
  fn: string
): void {
  if (depth === shape.length) {
    if (typeof arr !== 'number') {
      throw new TypeError(`${fn}: all array leaves must be numbers`);
    }
    out.push(arr);
    return;
  }
  if (!Array.isArray(arr) || arr.length !== shape[depth]) {
    throw new RangeError(`${fn}: array must be rectangular`);
  }
  for (let i = 0; i < arr.length; i++) {
    flattenNd(arr[i], shape, depth + 1, out, fn);
  }
}

function unflattenNd(flat: readonly number[], shape: readonly number[]): NestedNumberArray {
  if (shape.length === 0) return flat[0];
  let offset = 0;
  const build = (depth: number): NestedNumberArray => {
    const dim = shape[depth];
    if (depth === shape.length - 1) {
      const leaf = flat.slice(offset, offset + dim);
      offset += dim;
      return leaf;
    }
    const res: NestedNumberArray[] = new Array<NestedNumberArray>(dim);
    for (let i = 0; i < dim; i++) res[i] = build(depth + 1);
    return res;
  };
  return build(0);
}

function permuteNd(
  arr: NestedNumberArray,
  perm0: readonly number[],
  fn: string
): NestedNumberArray {
  const shape = getNdShape(arr, fn);
  const ndim = shape.length;
  if (perm0.length !== ndim) {
    throw new RangeError(
      `${fn}: permutation length (${perm0.length}) must match array ndim (${ndim})`
    );
  }
  const flat: number[] = [];
  flattenNd(arr, shape, 0, flat, fn);
  const total = flat.length;
  const newShape = perm0.map((p) => shape[p]);
  if (total === 0) return unflattenNd([], newShape);

  const oldStrides = new Array<number>(ndim).fill(1);
  for (let d = ndim - 2; d >= 0; d--) oldStrides[d] = oldStrides[d + 1] * shape[d + 1];
  const newStrides = new Array<number>(ndim).fill(1);
  for (let d = ndim - 2; d >= 0; d--) newStrides[d] = newStrides[d + 1] * newShape[d + 1];

  const outFlat = new Array<number>(total);
  const coords = new Array<number>(ndim).fill(0);
  for (let idx = 0; idx < total; idx++) {
    let rem = idx;
    for (let d = 0; d < ndim; d++) {
      coords[d] = Math.floor(rem / newStrides[d]);
      rem %= newStrides[d];
    }
    let srcIdx = 0;
    for (let d = 0; d < ndim; d++) {
      srcIdx += coords[d] * oldStrides[perm0[d]];
    }
    outFlat[idx] = flat[srcIdx];
  }
  return unflattenNd(outFlat, newShape);
}

/**
 * Shift data dimensions so the working dimension is first, matching MATLAB
 * `[x, perm, nshifts] = shiftdata(x, dim)`.
 *
 * - If `dim` (1-based) is provided, permutes dimension `dim` to axis `0` and records
 *   the 1-based permutation `perm` (`nshifts = 0`).
 * - If `dim` is omitted, shifts leading singleton dimensions (`size === 1`) to the end
 *   and records `nshifts` (`perm = null`).
 *
 * @param x - 1-D or N-D rectangular numeric array
 * @param dim - Optional 1-based dimension to move to axis `0`
 * @returns `{ x, perm, nshifts }` suitable for passing to {@link unshiftdata}
 */
export function shiftdata(x: NestedNumberArray, dim?: number): ShiftDataResult {
  const shape = getNdShape(x, 'shiftdata');
  const ndim = shape.length;

  if (dim !== undefined) {
    if (typeof dim !== 'number' || !Number.isInteger(dim) || dim < 1 || dim > ndim) {
      throw new RangeError(`shiftdata: dim must be an integer in [1, ${ndim}], got ${String(dim)}`);
    }
    const perm0: number[] = [dim - 1];
    for (let d = 0; d < ndim; d++) {
      if (d !== dim - 1) perm0.push(d);
    }
    const perm1 = perm0.map((p) => p + 1);
    return { x: permuteNd(x, perm0, 'shiftdata'), perm: perm1, nshifts: 0 };
  }

  let nshifts = 0;
  while (nshifts < ndim - 1 && shape[nshifts] === 1) {
    nshifts++;
  }
  if (nshifts === 0) {
    const flat: number[] = [];
    flattenNd(x, shape, 0, flat, 'shiftdata');
    return { x: unflattenNd(flat, shape), perm: null, nshifts: 0 };
  }
  const perm0: number[] = [];
  for (let d = nshifts; d < ndim; d++) perm0.push(d);
  for (let d = 0; d < nshifts; d++) perm0.push(d);
  return { x: permuteNd(x, perm0, 'shiftdata'), perm: null, nshifts };
}

/**
 * Inverse of {@link shiftdata}, matching MATLAB `y = unshiftdata(x, perm, nshifts)`.
 *
 * @param x - Array previously transformed by {@link shiftdata}
 * @param perm - 1-based permutation returned by {@link shiftdata}, or `null`
 * @param nshifts - Shift count returned by {@link shiftdata} (default `0`)
 * @returns Array restored to its original axis ordering
 */
export function unshiftdata(
  x: NestedNumberArray,
  perm: readonly number[] | null,
  nshifts: number = 0
): NestedNumberArray {
  const shape = getNdShape(x, 'unshiftdata');
  const ndim = shape.length;

  if (perm !== null && perm !== undefined) {
    if (!Array.isArray(perm) || perm.length !== ndim) {
      throw new RangeError(`unshiftdata: perm length must equal ndim (${ndim})`);
    }
    // Invert 1-based permutation: invPerm0[perm[i] - 1] = i
    const invPerm0 = new Array<number>(ndim).fill(-1);
    for (let i = 0; i < ndim; i++) {
      const p = perm[i];
      if (!Number.isInteger(p) || p < 1 || p > ndim || invPerm0[p - 1] !== -1) {
        throw new RangeError(`unshiftdata: invalid permutation [${perm.join(', ')}]`);
      }
      invPerm0[p - 1] = i;
    }
    return permuteNd(x, invPerm0, 'unshiftdata');
  }

  if (!Number.isInteger(nshifts) || nshifts < 0 || nshifts >= ndim) {
    if (nshifts === 0 && ndim === 0) return [];
    throw new RangeError(`unshiftdata: nshifts must be an integer in [0, ${ndim}), got ${nshifts}`);
  }
  if (nshifts === 0) {
    const flat: number[] = [];
    flattenNd(x, shape, 0, flat, 'unshiftdata');
    return unflattenNd(flat, shape);
  }
  const shiftRight = ndim - nshifts;
  const perm0: number[] = [];
  for (let d = shiftRight; d < ndim; d++) perm0.push(d);
  for (let d = 0; d < shiftRight; d++) perm0.push(d);
  return permuteNd(x, perm0, 'unshiftdata');
}

// =============================================================================
// Uniform Quantization (MATLAB uencode / udecode, Mathcad quantize)
// =============================================================================

/**
 * Uniformly quantize and encode floating-point inputs into `n`-bit integers,
 * matching MATLAB `uencode(u, n, v, signFlag)`.
 *
 * Maps `[-v, v]` uniformly onto `[0, 2^n - 1]` (`'unsigned'`, default) or
 * `[-2^(n-1), 2^(n-1) - 1]` (`'signed'`), saturating values outside `[-v, v]`.
 *
 * @param u - Scalar, 1-D array, or 2-D matrix of real values
 * @param n - Bit depth (integer in `[2, 32]`)
 * @param v - Positive peak input magnitude (default `1`)
 * @param signFlag - `'unsigned'` (default) or `'signed'`
 * @returns Quantized integer value(s) matching input shape
 */
export function uencode(u: number, n: number, v?: number, signFlag?: 'unsigned' | 'signed'): number;
export function uencode(
  u: RealSeq,
  n: number,
  v?: number,
  signFlag?: 'unsigned' | 'signed'
): number[];
export function uencode(
  u: readonly (readonly number[])[],
  n: number,
  v?: number,
  signFlag?: 'unsigned' | 'signed'
): number[][];
export function uencode(
  u: number | RealSeq | readonly (readonly number[])[],
  n: number,
  v: number = 1,
  signFlag: 'unsigned' | 'signed' = 'unsigned'
): number | number[] | number[][] {
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 2 || n > 32) {
    throw new RangeError(`uencode: n must be an integer in [2, 32], got ${String(n)}`);
  }
  assertFinite('uencode', 'v', v);
  if (!(v > 0)) throw new RangeError(`uencode: peak value v must be > 0, got ${v}`);
  if (signFlag !== 'unsigned' && signFlag !== 'signed') {
    throw new RangeError(`uencode: signFlag must be 'unsigned' or 'signed'`);
  }

  const levels = Math.pow(2, n);
  const halfLevels = levels / 2;
  const maxU = levels - 1;
  const invStep = levels / (2 * v);

  const encodeOne = (val: number): number => {
    if (Number.isNaN(val)) return NaN;
    let q: number;
    if (val <= -v) q = 0;
    else if (val >= v) q = maxU;
    else q = Math.min(maxU, Math.max(0, Math.floor((val + v) * invStep)));
    return signFlag === 'signed' ? q - halfLevels : q;
  };

  if (typeof u === 'number') return encodeOne(u);
  if (u instanceof Float64Array) return Array.from(u, encodeOne);
  if (Array.isArray(u)) {
    if (u.length > 0 && Array.isArray(u[0])) {
      return (u as readonly (readonly number[])[]).map((row) =>
        numberVector('uencode', row).map(encodeOne)
      );
    }
    return numberVector('uencode', u as RealSeq).map(encodeOne);
  }
  throw new TypeError('uencode: u must be a number, 1-D array, or 2-D matrix');
}

/** Options for {@link udecode}. */
export interface UdecodeOptions {
  /** Interpret input integers as signed (`[-2^(n-1), 2^(n-1)-1]`) vs unsigned (`[0, 2^n-1]`). Auto-detected if omitted. */
  signed?: boolean;
}

/**
 * Decode `2^n`-level uniformly quantized integers back to floating-point values
 * in `[-v, v]`, matching MATLAB `udecode(y, n, v, overflowMode)`.
 *
 * @param y - Scalar, 1-D array, or 2-D matrix of quantized integer values
 * @param n - Bit depth (integer in `[2, 32]`)
 * @param v - Positive peak magnitude (default `1`)
 * @param overflowModeOrOpts - `'saturate'` (default), `'wrap'`, or {@link UdecodeOptions}
 * @param opts - Optional `{ signed?: boolean }` (defaults to `true` if any entry is `< 0`, else `false`)
 * @returns Reconstructed floating-point value(s) matching input shape
 */
export function udecode(
  y: number,
  n: number,
  v?: number,
  overflowModeOrOpts?: 'saturate' | 'wrap' | UdecodeOptions,
  opts?: UdecodeOptions
): number;
export function udecode(
  y: RealSeq,
  n: number,
  v?: number,
  overflowModeOrOpts?: 'saturate' | 'wrap' | UdecodeOptions,
  opts?: UdecodeOptions
): number[];
export function udecode(
  y: readonly (readonly number[])[],
  n: number,
  v?: number,
  overflowModeOrOpts?: 'saturate' | 'wrap' | UdecodeOptions,
  opts?: UdecodeOptions
): number[][];
export function udecode(
  y: number | RealSeq | readonly (readonly number[])[],
  n: number,
  v: number = 1,
  overflowModeOrOpts: 'saturate' | 'wrap' | UdecodeOptions = 'saturate',
  opts?: UdecodeOptions
): number | number[] | number[][] {
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 2 || n > 32) {
    throw new RangeError(`udecode: n must be an integer in [2, 32], got ${String(n)}`);
  }
  assertFinite('udecode', 'v', v);
  if (!(v > 0)) throw new RangeError(`udecode: peak value v must be > 0, got ${v}`);

  let overflowMode: 'saturate' | 'wrap' = 'saturate';
  let resolvedOpts: UdecodeOptions | undefined = opts;
  if (
    typeof overflowModeOrOpts === 'object' &&
    overflowModeOrOpts !== null &&
    !Array.isArray(overflowModeOrOpts)
  ) {
    resolvedOpts = overflowModeOrOpts;
  } else if (overflowModeOrOpts === 'saturate' || overflowModeOrOpts === 'wrap') {
    overflowMode = overflowModeOrOpts;
  } else {
    throw new RangeError(`udecode: overflowMode must be 'saturate' or 'wrap'`);
  }

  const detectSigned = (vals: readonly number[]): boolean => {
    if (resolvedOpts?.signed !== undefined) return resolvedOpts.signed;
    for (let i = 0; i < vals.length; i++) {
      if (vals[i] < 0) return true;
    }
    return false;
  };

  const levels = Math.pow(2, n);
  const half = levels / 2;
  const step = (2 * v) / levels;

  const makeDecoder =
    (signed: boolean) =>
    (raw: number): number => {
      if (Number.isNaN(raw)) return NaN;
      let q = Math.trunc(raw);
      if (signed) {
        if (overflowMode === 'saturate') {
          q = Math.min(half - 1, Math.max(-half, q));
        } else {
          q = ((((q + half) % levels) + levels) % levels) - half;
        }
        return q * step;
      }
      if (overflowMode === 'saturate') {
        q = Math.min(levels - 1, Math.max(0, q));
      } else {
        q = ((q % levels) + levels) % levels;
      }
      return (q - half) * step;
    };

  if (typeof y === 'number') {
    return makeDecoder(resolvedOpts?.signed ?? y < 0)(y);
  }
  if (y instanceof Float64Array) {
    const arr = Array.from(y);
    return arr.map(makeDecoder(detectSigned(arr)));
  }
  if (Array.isArray(y)) {
    if (y.length > 0 && Array.isArray(y[0])) {
      const rows = (y as readonly (readonly number[])[]).map((r) => numberVector('udecode', r));
      const all = rows.flat();
      const dec = makeDecoder(detectSigned(all));
      return rows.map((r) => r.map(dec));
    }
    const arr = numberVector('udecode', y as RealSeq);
    return arr.map(makeDecoder(detectSigned(arr)));
  }
  throw new TypeError('udecode: y must be a number, 1-D array, or 2-D matrix');
}

/**
 * Signal quantizer matching PTC Mathcad `quantize(v, nOrLevels)`.
 *
 * - When `levelsSpec` is a positive integer `n`, uniformly quantizes values across
 *   `[min(v), max(v)]` into `n` levels.
 * - When `levelsSpec` is a strictly ascending array of custom levels, snaps each
 *   entry of `v` to the nearest specified level.
 *
 * @param v - 1-D vector or 2-D matrix of real values
 * @param levelsSpec - Positive integer level count `n` or strictly ascending array of levels
 * @returns Quantized vector or matrix matching input shape
 */
export function quantize(v: RealSeq, levelsSpec: number | RealSeq): number[];
export function quantize(
  v: readonly (readonly number[])[],
  levelsSpec: number | RealSeq
): number[][];
export function quantize(
  v: RealSeq | readonly (readonly number[])[],
  levelsSpec: number | RealSeq
): number[] | number[][] {
  const is2D = Array.isArray(v) && v.length > 0 && Array.isArray(v[0]);
  const rows: number[][] = is2D
    ? (v as readonly (readonly number[])[]).map((r) => numberVector('quantize', r))
    : [numberVector('quantize', v as RealSeq)];
  const flat = rows.flat();

  let codebook: number[];
  if (typeof levelsSpec === 'number') {
    if (!Number.isInteger(levelsSpec) || levelsSpec < 1) {
      throw new RangeError(`quantize: level count must be a positive integer, got ${levelsSpec}`);
    }
    if (flat.length === 0) return is2D ? rows.map(() => []) : [];
    let lo = Infinity;
    let hi = -Infinity;
    for (const val of flat) {
      if (Number.isNaN(val)) continue;
      if (val < lo) lo = val;
      if (val > hi) hi = val;
    }
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
      return is2D ? rows.map((r) => r.slice()) : flat.slice();
    }
    if (levelsSpec === 1 || hi === lo) {
      const mid = 0.5 * (lo + hi);
      codebook = [mid];
    } else {
      const step = (hi - lo) / (levelsSpec - 1);
      codebook = Array.from({ length: levelsSpec }, (_, i) => lo + i * step);
    }
  } else if (Array.isArray(levelsSpec) || levelsSpec instanceof Float64Array) {
    codebook = numberVector('quantize', levelsSpec as RealSeq);
    if (codebook.length === 0) {
      throw new RangeError('quantize: levels array must be non-empty');
    }
    for (let i = 0; i < codebook.length; i++) {
      assertFinite('quantize', `levels[${i}]`, codebook[i]);
      if (i > 0 && !(codebook[i] > codebook[i - 1])) {
        throw new RangeError('quantize: levels must be strictly ascending');
      }
    }
  } else {
    throw new TypeError(
      'quantize: second argument must be a level count integer or ascending array'
    );
  }

  const snap = (val: number): number => {
    if (Number.isNaN(val)) return NaN;
    let best = codebook[0];
    let bestDist = Math.abs(val - best);
    for (let i = 1; i < codebook.length; i++) {
      const d = Math.abs(val - codebook[i]);
      if (d < bestDist) {
        bestDist = d;
        best = codebook[i];
      }
    }
    return best;
  };

  if (is2D) return rows.map((r) => r.map(snap));
  return rows[0].map(snap);
}

// =============================================================================
// Mathcad Noise Generators (gaussn, onefn, whiten)
// =============================================================================

/** Options for deterministic/parameterized noise generation ({@link gaussn}, {@link whiten}, {@link onefn}). */
export interface NoiseGeneratorOptions {
  /** Optional integer PRNG seed for reproducible output (Mulberry32). */
  seed?: number;
  /** Mean for {@link gaussn} (default `0`). */
  mean?: number;
  /** Standard deviation for {@link gaussn} (`>= 0`, default `1`). */
  std?: number;
  /** Lower bound for {@link whiten} (default `-1`). */
  min?: number;
  /** Upper bound for {@link whiten} (default `1`). */
  max?: number;
}

/** Fast, browser-safe Mulberry32 PRNG returning floats in `(0, 1)`. */
function makeRng(seed: number | undefined): () => number {
  if (seed === undefined) {
    return () => {
      const u = Math.random();
      return u === 0 ? 1e-16 : u;
    };
  }
  assertFinite('noise', 'seed', seed);
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const u = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return u === 0 ? 1e-16 : u;
  };
}

function validateNoiseLen(fn: string, n: number): void {
  if (typeof n !== 'number') {
    throw new TypeError(`${fn}: length n must be a number, got ${typeof n}`);
  }
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`${fn}: length n must be a non-negative integer, got ${n}`);
  }
  assertAllocSize(fn, [n]);
}

/**
 * Generate a vector of Gaussian white noise, matching PTC Mathcad `gaussn(n)`.
 *
 * Uses the Box-Muller transform; defaults to zero mean and unit standard deviation.
 * Pass `{ seed }` for deterministic reproducibility.
 *
 * @param n - Number of samples (non-negative integer)
 * @param opts - Optional `{ seed?, mean?, std? }`
 * @returns Length-`n` Gaussian noise vector
 */
export function gaussn(n: number, opts?: NoiseGeneratorOptions): number[] {
  validateNoiseLen('gaussn', n);
  const mean = opts?.mean ?? 0;
  const std = opts?.std ?? 1;
  assertFinite('gaussn', 'mean', mean);
  assertFinite('gaussn', 'std', std);
  if (std < 0) throw new RangeError(`gaussn: std must be >= 0, got ${std}`);
  if (n === 0) return [];

  const rng = makeRng(opts?.seed);
  const out = new Array<number>(n);
  let i = 0;
  while (i < n) {
    const u1 = rng();
    const u2 = rng();
    const r = Math.sqrt(-2 * Math.log(u1));
    const theta = 2 * Math.PI * u2;
    out[i++] = mean + std * r * Math.cos(theta);
    if (i < n) out[i++] = mean + std * r * Math.sin(theta);
  }
  return out;
}

/**
 * Generate a vector of uniform white noise in `[-1, 1]`, matching PTC Mathcad `whiten(n)`.
 *
 * Pass `{ seed }` for deterministic reproducibility, or `{ min, max }` to customize range.
 *
 * @param n - Number of samples (non-negative integer)
 * @param opts - Optional `{ seed?, min?, max? }`
 * @returns Length-`n` uniform white noise vector
 */
export function whiten(n: number, opts?: NoiseGeneratorOptions): number[] {
  validateNoiseLen('whiten', n);
  const min = opts?.min ?? -1;
  const max = opts?.max ?? 1;
  assertFinite('whiten', 'min', min);
  assertFinite('whiten', 'max', max);
  if (min > max) throw new RangeError(`whiten: min (${min}) must be <= max (${max})`);
  if (n === 0) return [];

  const rng = makeRng(opts?.seed);
  const span = max - min;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = min + span * rng();
  return out;
}

/**
 * Generate `1 / f^slope` colored noise (pink noise for `slope = 1`, brown noise for
 * `slope = 2`, white noise for `slope = 0`), matching PTC Mathcad `onefn(n, slope)`.
 *
 * Shapes Gaussian white noise in the frequency domain with amplitude `1 / k^(slope / 2)`
 * (zero DC) and normalizes output to zero mean and unit variance.
 *
 * @param n - Number of samples (non-negative integer)
 * @param slope - Spectral exponent `slope` (`>= 0`, default `1`)
 * @param opts - Optional `{ seed? }`
 * @returns Length-`n` colored noise vector
 */
export function onefn(n: number, slope: number = 1, opts?: NoiseGeneratorOptions): number[] {
  validateNoiseLen('onefn', n);
  assertFinite('onefn', 'slope', slope);
  if (slope < 0) throw new RangeError(`onefn: slope must be >= 0, got ${slope}`);
  if (n === 0) return [];
  if (n === 1) return [0];

  const white = gaussn(n, { seed: opts?.seed });
  if (slope === 0) return white;

  const spec = fftExactFloat64(new Float64Array(white), undefined, false);
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  const expHalf = slope / 2;
  const half = Math.floor(n / 2);
  // Zero DC component; apply symmetric 1 / k^(slope / 2) scaling to positive & negative frequencies
  for (let k = 1; k <= half; k++) {
    const scale = Math.pow(k, -expHalf);
    re[k] = spec.real[k] * scale;
    im[k] = spec.imag[k] * scale;
    if (k < n - k) {
      re[n - k] = spec.real[n - k] * scale;
      im[n - k] = spec.imag[n - k] * scale;
    }
  }
  const shaped = fftExactFloat64(re, im, true).real;
  // Normalize to zero mean and unit sample standard deviation
  let mean = 0;
  for (let i = 0; i < n; i++) mean += shaped[i];
  mean /= n;
  let sumSq = 0;
  for (let i = 0; i < n; i++) {
    const d = shaped[i] - mean;
    sumSq += d * d;
  }
  const sd = Math.sqrt(sumSq / n);
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    out[i] = sd > 0 ? (shaped[i] - mean) / sd : 0;
  }
  return out;
}

// =============================================================================
// Walsh Basis & Transform (Mathcad walsh)
// =============================================================================

function bitReverseInt(x: number, bits: number): number {
  let res = 0;
  for (let b = 0; b < bits; b++) {
    res = (res << 1) | ((x >>> b) & 1);
  }
  return res;
}

function parity(x: number): number {
  let p = 0;
  let v = x;
  while (v !== 0) {
    p ^= v & 1;
    v >>>= 1;
  }
  return p;
}

/**
 * Walsh function generator and Fast Walsh-Hadamard transform, matching PTC Mathcad
 * `walsh(n, k)` and vector FWHT.
 *
 * - `walsh(n, k)`: returns the `k`-th Walsh basis vector of order `n` (length `2^n`,
 *   entries in `{+1, -1}` in sequency order, `0 <= k < 2^n`).
 * - `walsh(x, ordering?)`: computes the Fast Walsh-Hadamard transform of 1-D vector `x`
 *   (delegating to {@link fwht}).
 *
 * @param nOrX - Order integer `n >= 0` (2-arg basis mode) or 1-D real signal (transform mode)
 * @param kOrOrdering - Basis index `0 <= k < 2^n` or {@link FwhtOrdering}
 * @returns Walsh basis vector (`±1`) or Walsh-Hadamard transform coefficients
 */
export function walsh(n: number, k: number): number[];
export function walsh(x: RealSeq, ordering?: FwhtOrdering): number[];
export function walsh(nOrX: number | RealSeq, kOrOrdering?: number | FwhtOrdering): number[] {
  if (typeof nOrX === 'number') {
    const n = nOrX;
    if (!Number.isInteger(n) || n < 0 || n > 20) {
      throw new RangeError(`walsh: order n must be an integer in [0, 20], got ${n}`);
    }
    const len = 1 << n;
    assertAllocSize('walsh', [len]);
    const k = kOrOrdering;
    if (typeof k !== 'number' || !Number.isInteger(k) || k < 0 || k >= len) {
      throw new RangeError(`walsh: index k must be an integer in [0, ${len}), got ${String(k)}`);
    }
    // Sequency-ordered Walsh row index corresponds to Hadamard index bitReverse(gray(k), n).
    const hIdx = bitReverseInt(k ^ (k >>> 1), n);
    const out = new Array<number>(len);
    for (let i = 0; i < len; i++) {
      out[i] = parity(hIdx & i) === 0 ? 1 : -1;
    }
    return out;
  }
  const ordering = typeof kOrOrdering === 'string' ? (kOrOrdering as FwhtOrdering) : undefined;
  return fwht(nOrX, ordering);
}

// =============================================================================
// Mathcad Correlation Helpers (lcorr, plcorr, timecorr)
// =============================================================================

/**
 * Linear (non-circular) cross-correlation (or autocorrelation if `vy` is omitted),
 * matching PTC Mathcad `lcorr(vx, vy)`.
 *
 * Returns `R[k] = sum_j vx[j] * vy[j + lag]` across lags `-(len(vx)-1) .. (len(vy)-1)`
 * (length `len(vx) + len(vy) - 1`).
 *
 * @param vx - First 1-D real vector
 * @param vy - Optional second 1-D real vector (defaults to `vx` for autocorrelation)
 * @returns Linear correlation vector of length `vx.length + vy.length - 1`
 */
export function lcorr(vx: RealSeq, vy?: RealSeq): number[] {
  const a = numberVector('lcorr', vx);
  const b = vy === undefined ? a : numberVector('lcorr', vy);
  const na = a.length;
  const nb = b.length;
  if (na === 0 || nb === 0) return [];
  const outLen = na + nb - 1;
  assertAllocSize('lcorr', [outLen]);

  // Direct sum for small lengths; FFT for larger lengths.
  if (na * nb <= 4096) {
    const out = new Array<number>(outLen).fill(0);
    for (let i = 0; i < na; i++) {
      const ai = a[i];
      for (let j = 0; j < nb; j++) {
        // lag = j - i in [-(na-1), nb-1] -> index = j - i + (na - 1)
        out[j - i + (na - 1)] += ai * b[j];
      }
    }
    return out;
  }

  const nfft = 1 << Math.ceil(Math.log2(outLen));
  const aRev = new Float64Array(nfft);
  const bPad = new Float64Array(nfft);
  for (let i = 0; i < na; i++) aRev[i] = a[na - 1 - i];
  for (let j = 0; j < nb; j++) bPad[j] = b[j];
  const A = fftExactFloat64(aRev, undefined, false);
  const B = fftExactFloat64(bPad, undefined, false);
  const prodRe = new Float64Array(nfft);
  const prodIm = new Float64Array(nfft);
  for (let k = 0; k < nfft; k++) {
    prodRe[k] = A.real[k] * B.real[k] - A.imag[k] * B.imag[k];
    prodIm[k] = A.real[k] * B.imag[k] + A.imag[k] * B.real[k];
  }
  const inv = fftExactFloat64(prodRe, prodIm, true).real;
  const out = new Array<number>(outLen);
  for (let i = 0; i < outLen; i++) out[i] = inv[i];
  return out;
}

/**
 * Periodic (circular) cross-correlation (or autocorrelation if `vy` is omitted),
 * matching PTC Mathcad `plcorr(vx, vy)`.
 *
 * Returns `R[k] = sum_{j=0}^{N-1} vx[j] * vy[(j + k) mod N]` for `k = 0 .. N - 1`.
 *
 * @param vx - First 1-D real vector
 * @param vy - Optional second 1-D real vector of the same length (defaults to `vx`)
 * @returns Periodic correlation vector of length `N`
 */
export function plcorr(vx: RealSeq, vy?: RealSeq): number[] {
  const a = numberVector('plcorr', vx);
  const b = vy === undefined ? a : numberVector('plcorr', vy);
  const n = a.length;
  if (b.length !== n) {
    throw new RangeError(`plcorr: inputs must have equal length (${n} vs ${b.length})`);
  }
  if (n === 0) return [];
  const A = fftExactFloat64(new Float64Array(a), undefined, false);
  const B = fftExactFloat64(new Float64Array(b), undefined, false);
  const prodRe = new Float64Array(n);
  const prodIm = new Float64Array(n);
  // IFFT(conj(FFT(a)) * FFT(b))[k] = sum_j a[j] * b[(j + k) mod n]
  for (let k = 0; k < n; k++) {
    prodRe[k] = A.real[k] * B.real[k] + A.imag[k] * B.imag[k];
    prodIm[k] = A.real[k] * B.imag[k] - A.imag[k] * B.real[k];
  }
  return Array.from(fftExactFloat64(prodRe, prodIm, true).real);
}

/** Time-lag kernel representation for {@link timecorr}. */
export type TimecorrType = 'wigner' | 'bornjordan' | 'marghill' | 'choiwill' | 'custom';

/**
 * Time-dependent local autocorrelation matrix, matching PTC Mathcad
 * `timecorr(v, type, lags, step, d)`.
 *
 * Computes an `l × numSteps` matrix where row `tau` (`0 <= tau < lags`) and column `m`
 * (`t = m * step`) hold the local bilinear autocorrelation under the chosen Cohen-class
 * time-lag kernel (`'wigner'`, `'bornjordan'`, `'marghill'`, `'choiwill'`, or `'custom'`).
 *
 * @param v - 1-D real signal
 * @param type - Kernel name (default `'wigner'`)
 * @param lags - Number of lag rows `l` (positive integer; default `min(32, v.length)`)
 * @param step - Time step size `s` between columns (positive integer; default `1`)
 * @param d - Damping parameter for `'choiwill'` (`> 0`, default `1`) or custom 2-D kernel matrix for `'custom'`
 * @returns Matrix of shape `[lags, ceil(v.length / step)]`
 */
export function timecorr(
  v: RealSeq,
  type: TimecorrType = 'wigner',
  lags?: number,
  step: number = 1,
  d?: number | readonly (readonly number[])[]
): number[][] {
  const x = numberVector('timecorr', v);
  const n = x.length;
  if (n === 0) return [];
  const l = lags ?? Math.min(32, n);
  if (typeof l !== 'number' || !Number.isInteger(l) || l < 1) {
    throw new RangeError(`timecorr: lags must be a positive integer, got ${String(l)}`);
  }
  if (typeof step !== 'number' || !Number.isInteger(step) || step < 1) {
    throw new RangeError(`timecorr: step must be a positive integer, got ${String(step)}`);
  }
  if (
    type !== 'wigner' &&
    type !== 'bornjordan' &&
    type !== 'marghill' &&
    type !== 'choiwill' &&
    type !== 'custom'
  ) {
    throw new RangeError(`timecorr: unknown representation '${String(type)}'`);
  }

  let damping = 1;
  let customKernel: readonly (readonly number[])[] | undefined;
  if (type === 'choiwill') {
    damping = typeof d === 'number' ? d : 1;
    assertFinite('timecorr', 'd', damping);
    if (!(damping > 0))
      throw new RangeError(`timecorr: choiwill damping must be > 0, got ${damping}`);
  } else if (type === 'custom') {
    if (!Array.isArray(d) || d.length === 0 || !Array.isArray(d[0])) {
      throw new TypeError('timecorr(custom): a non-empty 2-D kernel matrix d is required');
    }
    customKernel = d;
  }

  const numCols = Math.ceil(n / step);
  assertAllocSize('timecorr', [l, numCols]);
  assertLoopOrder('timecorr', 'lags * cols', l * numCols, 2_000_000);

  const sample = (idx: number): number => (idx >= 0 && idx < n ? x[idx] : 0);
  const out: number[][] = Array.from({ length: l }, () => new Array<number>(numCols).fill(0));

  for (let col = 0; col < numCols; col++) {
    const t = col * step;
    for (let tau = 0; tau < l; tau++) {
      if (type === 'wigner') {
        out[tau][col] = sample(t + tau) * sample(t - tau);
      } else if (type === 'marghill') {
        out[tau][col] = 0.5 * (sample(t) * sample(t - tau) + sample(t + tau) * sample(t));
      } else if (type === 'bornjordan') {
        if (tau === 0) {
          out[tau][col] = sample(t) * sample(t);
        } else {
          let acc = 0;
          for (let u = -tau; u <= tau; u++) {
            acc += sample(t + u + tau) * sample(t + u - tau);
          }
          out[tau][col] = acc / (2 * tau + 1);
        }
      } else if (type === 'choiwill') {
        if (tau === 0) {
          out[tau][col] = sample(t) * sample(t);
        } else {
          const halfSpan = Math.min(n, Math.ceil((5 * tau) / Math.sqrt(damping)) + 2);
          let acc = 0;
          let wSum = 0;
          const invDenom = damping / (4 * tau * tau);
          for (let u = -halfSpan; u <= halfSpan; u++) {
            const w = Math.exp(-invDenom * u * u);
            wSum += w;
            acc += w * sample(t + u + tau) * sample(t + u - tau);
          }
          out[tau][col] = wSum > 0 ? acc / wSum : 0;
        }
      } else {
        // custom kernel row tau (clamped) centered in time
        const kRow = customKernel![Math.min(tau, customKernel!.length - 1)];
        const halfK = Math.floor(kRow.length / 2);
        let acc = 0;
        for (let j = 0; j < kRow.length; j++) {
          const u = j - halfK;
          acc += kRow[j] * sample(t + u + tau) * sample(t + u - tau);
        }
        out[tau][col] = acc;
      }
    }
  }
  return out;
}

// =============================================================================
// Mathematica Standardize (Row 2, P0)
// =============================================================================

function sampleMean(a: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i];
  return s / a.length;
}

function sampleStd(a: readonly number[]): number {
  const n = a.length;
  if (n < 2) return NaN;
  const m = sampleMean(a);
  let ss = 0;
  for (let i = 0; i < n; i++) {
    const d = a[i] - m;
    ss += d * d;
  }
  return Math.sqrt(ss / (n - 1));
}

function standardize1D(
  a: readonly number[],
  f1?: (values: number[]) => number,
  f2?: (values: number[]) => number
): number[] {
  if (a.length === 0) return [];
  const arr = a.slice();
  const loc = f1 ? f1(arr) : sampleMean(arr);
  const scale = f2 ? f2(arr) : sampleStd(arr);
  if (typeof loc !== 'number' || typeof scale !== 'number') {
    throw new TypeError('standardize: location and scale functions must return numbers');
  }
  if (Number.isNaN(loc) || Number.isNaN(scale)) {
    return new Array<number>(arr.length).fill(NaN);
  }
  if (scale === 0) {
    throw new RangeError('standardize: scale is zero (constant input)');
  }
  return arr.map((v) => (v - loc) / scale);
}

/**
 * Standardize a 1-D vector or 2-D matrix (column-wise), matching Mathematica
 * `Standardize[list]`, `Standardize[list, f1]`, and `Standardize[list, f1, f2]`.
 *
 * Uses the **sample standard deviation** (`n - 1` denominator) by default, unlike
 * `zscore` which defaults to population SD (`n`). Optional `f1` and `f2` supply
 * custom location and scale estimators (e.g. median and MAD).
 *
 * @param x - 1-D numeric vector or 2-D rectangular numeric matrix (standardized column-wise)
 * @param f1 - Optional location function `(values: number[]) => number` (default sample mean)
 * @param f2 - Optional scale function `(values: number[]) => number` (default sample standard deviation)
 * @returns Standardized vector or matrix matching input shape
 */
export function standardize(
  x: RealSeq,
  f1?: (values: number[]) => number,
  f2?: (values: number[]) => number
): number[];
export function standardize(
  x: readonly (readonly number[])[],
  f1?: (values: number[]) => number,
  f2?: (values: number[]) => number
): number[][];
export function standardize(
  x: RealSeq | readonly (readonly number[])[],
  f1?: (values: number[]) => number,
  f2?: (values: number[]) => number
): number[] | number[][] {
  if (f1 !== undefined && typeof f1 !== 'function') {
    throw new TypeError('standardize: f1 must be a function');
  }
  if (f2 !== undefined && typeof f2 !== 'function') {
    throw new TypeError('standardize: f2 must be a function');
  }
  if (Array.isArray(x) && x.length > 0 && Array.isArray(x[0])) {
    const rows = (x as readonly (readonly number[])[]).map((r) => numberVector('standardize', r));
    const nRows = rows.length;
    const nCols = rows[0].length;
    for (let r = 1; r < nRows; r++) {
      if (rows[r].length !== nCols) {
        throw new RangeError('standardize: 2-D input must be rectangular');
      }
    }
    const out: number[][] = Array.from({ length: nRows }, () => new Array<number>(nCols));
    for (let c = 0; c < nCols; c++) {
      const col = new Array<number>(nRows);
      for (let r = 0; r < nRows; r++) col[r] = rows[r][c];
      const stdCol = standardize1D(col, f1, f2);
      for (let r = 0; r < nRows; r++) out[r][c] = stdCol[r];
    }
    return out;
  }
  return standardize1D(numberVector('standardize', x as RealSeq), f1, f2);
}
