/**
 * Overlap-add constraints of analysis windows (`checkCOLA`, `checkNOLA`) and maximum length
 * sequences (`maxLenSeq`), matching `scipy.signal.check_COLA`, `check_NOLA` and `max_len_seq`,
 * and the Wolfram `KaiserBesselWindow` function.
 *
 * @packageDocumentation
 */
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { assertAllocSize } from '../../shared/limits.js';
import { getWindow, type WindowSpec } from './windows.js';

/** A window given by name, by `[name, ...params]`, or by its samples. */
export type OverlapWindow = WindowSpec | readonly number[] | Float64Array;

function isWindowSpec(w: OverlapWindow): w is WindowSpec {
  return typeof w === 'string' || (Array.isArray(w) && typeof w[0] === 'string');
}

/** Sum of `term(window)` over all segments that overlap at each hop position. */
function overlapSums(
  fn: string,
  window: OverlapWindow,
  nperseg: number,
  noverlap: number,
  tol: number,
  term: (v: number) => number
): number[] {
  for (const [name, v] of [
    ['nperseg', nperseg],
    ['noverlap', noverlap],
    ['tol', tol],
  ] as const) {
    if (typeof v !== 'number') {
      throw new TypeError(`${fn}: ${name} must be a number (got ${typeof v})`);
    }
    if (Number.isNaN(v)) throw new RangeError(`${fn}: ${name} must not be NaN`);
  }
  if (!Number.isInteger(nperseg) || nperseg < 1) {
    throw new RangeError(`${fn}: nperseg must be a positive integer (got ${nperseg})`);
  }
  if (!Number.isInteger(noverlap) || noverlap < 0) {
    throw new RangeError(`${fn}: noverlap must be a non-negative integer (got ${noverlap})`);
  }
  if (noverlap >= nperseg) throw new RangeError(`${fn}: noverlap must be less than nperseg`);
  assertAllocSize(fn, [nperseg]);
  const win = isWindowSpec(window)
    ? getWindow(window, nperseg, { fftbins: true })
    : numberVector(fn, window);
  if (win.length !== nperseg) {
    throw new RangeError(`${fn}: window must have length nperseg (${nperseg}, got ${win.length})`);
  }
  if (!win.every(Number.isFinite)) throw new RangeError(`${fn}: window must be finite`);
  const step = nperseg - noverlap;
  const sums = new Array<number>(step).fill(0);
  const segments = Math.floor(nperseg / step);
  for (let i = 0; i < segments * step; i++) sums[i % step] += term(win[i]);
  const rest = nperseg % step;
  // SciPy adds the last `rest` samples of the window, which continue the last full hop.
  for (let i = 0; i < rest; i++) sums[i] += term(win[nperseg - rest + i]);
  return sums;
}

/**
 * Whether a window meets the constant overlap-add (COLA) constraint, matching
 * `scipy.signal.check_COLA(window, nperseg, noverlap, tol=1e-10)`.
 *
 * COLA holds when the sum of the shifted windows is the same at every sample. The inverse STFT
 * can then use a plain overlap-add.
 *
 * @param window - Window name or `[name, ...params]` (DFT-periodic form), or window samples
 * @param nperseg - Segment length
 * @param noverlap - Number of samples that two segments share
 * @param tol - Largest deviation of a sum from the median of the sums (default `1e-10`)
 * @returns `true` when the constraint holds within `tol`
 * @example
 * checkCOLA('hann', 120, 60); // true
 */
export function checkCOLA(
  window: OverlapWindow,
  nperseg: number,
  noverlap: number,
  tol: number = 1e-10
): boolean {
  const sums = overlapSums('checkCOLA', window, nperseg, noverlap, tol, (v) => v);
  const sorted = sums.slice().sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  const median = sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return sums.every((v) => Math.abs(v - median) < tol);
}

/**
 * Whether a window meets the nonzero overlap-add (NOLA) constraint, matching
 * `scipy.signal.check_NOLA(window, nperseg, noverlap, tol=1e-10)`.
 *
 * NOLA holds when the sum of the shifted squared windows is above `tol` at every sample. The
 * inverse STFT needs it.
 *
 * @param window - Window name or `[name, ...params]` (DFT-periodic form), or window samples
 * @param nperseg - Segment length
 * @param noverlap - Number of samples that two segments share
 * @param tol - The smallest sum must exceed this value (default `1e-10`)
 * @returns `true` when the constraint holds
 * @example
 * checkNOLA('hann', 64, 0); // false, the first sample of a periodic Hann window is 0
 */
export function checkNOLA(
  window: OverlapWindow,
  nperseg: number,
  noverlap: number,
  tol: number = 1e-10
): boolean {
  const sums = overlapSums('checkNOLA', window, nperseg, noverlap, tol, (v) => v * v);
  return sums.every((v) => v > tol);
}

/** Feedback taps of a maximum length sequence for 2 to 32 bits, as in SciPy. */
const MLS_TAPS: Readonly<Record<number, readonly number[]>> = {
  2: [1],
  3: [2],
  4: [3],
  5: [3],
  6: [5],
  7: [6],
  8: [7, 6, 1],
  9: [5],
  10: [7],
  11: [9],
  12: [11, 10, 4],
  13: [12, 11, 8],
  14: [13, 12, 2],
  15: [14],
  16: [15, 13, 4],
  17: [14],
  18: [11],
  19: [18, 17, 14],
  20: [17],
  21: [19],
  22: [21],
  23: [18],
  24: [23, 22, 17],
  25: [22],
  26: [25, 24, 20],
  27: [26, 25, 22],
  28: [25],
  29: [27],
  30: [29, 28, 7],
  31: [28],
  32: [31, 30, 10],
};

/** Options for {@link maxLenSeq}. */
export interface MaxLenSeqOptions {
  /** Initial shift-register state, `nbits` values read as zero or nonzero (default all ones). */
  state?: readonly (number | boolean)[] | Float64Array;
  /** Number of samples (default `2 ** nbits - 1`, one period). */
  length?: number;
  /** Feedback taps, integers in `[0, nbits]` (default: a primitive polynomial for 2 to 32 bits). */
  taps?: readonly number[];
}

/** Result of {@link maxLenSeq}. */
export interface MaxLenSeqResult {
  /** Sequence of 0 and 1. */
  seq: number[];
  /** Final shift-register state; it continues the sequence as the next `state`. */
  state: number[];
}

/**
 * Generate a maximum length sequence (MLS), matching
 * `scipy.signal.max_len_seq(nbits, state=None, length=None, taps=None)`.
 *
 * @param nbits - Number of register bits; one period has `2 ** nbits - 1` samples
 * @param opts - `{ state?, length?, taps? }`
 * @returns `{ seq, state }`
 * @example
 * maxLenSeq(4).seq; // [1, 1, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 0, 0]
 */
export function maxLenSeq(nbits: number, opts: MaxLenSeqOptions = {}): MaxLenSeqResult {
  if (typeof nbits !== 'number') {
    throw new TypeError(`maxLenSeq: nbits must be a number (got ${typeof nbits})`);
  }
  if (!Number.isInteger(nbits) || nbits < 1) {
    throw new RangeError(`maxLenSeq: nbits must be a positive integer (got ${nbits})`);
  }
  let taps: readonly number[];
  if (opts.taps === undefined) {
    if (!(nbits in MLS_TAPS)) {
      throw new RangeError('maxLenSeq: nbits must be between 2 and 32 if taps is not given');
    }
    taps = MLS_TAPS[nbits];
  } else {
    // A repeated tap counts once, as in SciPy.
    taps = [...new Set(numberVector('maxLenSeq', opts.taps))];
    if (taps.length < 1 || taps.some((t) => !Number.isInteger(t) || t < 0 || t > nbits)) {
      throw new RangeError('maxLenSeq: taps must be integers from 0 to nbits, and not empty');
    }
  }
  const length = opts.length ?? 2 ** nbits - 1;
  if (typeof length !== 'number') {
    throw new TypeError(`maxLenSeq: length must be a number (got ${typeof length})`);
  }
  if (!Number.isInteger(length) || length < 0) {
    throw new RangeError(`maxLenSeq: length must be a non-negative integer (got ${length})`);
  }
  assertAllocSize('maxLenSeq', [length]);
  assertAllocSize('maxLenSeq', [nbits]);
  let state: number[];
  if (opts.state === undefined) {
    state = new Array<number>(nbits).fill(1);
  } else {
    state = Array.from(opts.state as ArrayLike<unknown>, (v) => {
      if (typeof v !== 'number' && typeof v !== 'boolean') {
        throw new TypeError(`maxLenSeq: state must hold numbers or booleans (got ${typeof v})`);
      }
      return v === false || v === 0 ? 0 : 1;
    });
    if (state.length !== nbits) {
      throw new RangeError(`maxLenSeq: state must have length nbits (${nbits})`);
    }
  }
  if (state.every((v) => v === 0)) throw new RangeError('maxLenSeq: state must not be all zeros');

  const seq = new Array<number>(length);
  let idx = 0;
  for (let i = 0; i < length; i++) {
    let feedback = state[idx];
    seq[i] = feedback;
    for (const t of taps) feedback ^= state[(t + idx) % nbits];
    state[idx] = feedback;
    idx = (idx + 1) % nbits;
  }
  return { seq, state: [...state.slice(idx), ...state.slice(0, idx)] };
}

/**
 * Kaiser-Bessel window function of the Wolfram Language, `KaiserBesselWindow[x]`:
 * `(402 + 498 cos(2 pi x) + 99 cos(4 pi x) + cos(6 pi x)) / 1000` for `|x| <= 1/2`, and `0`
 * outside.
 *
 * It is a fixed cosine sum that approximates the Kaiser window with `alpha = 3`, a continuous
 * function of position and not a list of samples. The sampled Kaiser window with a free
 * parameter is {@link kaiserWindow}.
 *
 * @param x - Position, or an array of positions
 * @returns Window value for each position
 * @example
 * KaiserBesselWindow(0); // 1
 */
export function KaiserBesselWindow(x: number): number;
export function KaiserBesselWindow(x: readonly number[] | Float64Array): number[];
export function KaiserBesselWindow(
  x: number | readonly number[] | Float64Array
): number | number[] {
  const value = (t: number): number => {
    if (Number.isNaN(t)) return NaN;
    if (Math.abs(t) > 0.5) return 0;
    const c = 2 * Math.PI * t;
    return (402 + 498 * Math.cos(c) + 99 * Math.cos(2 * c) + Math.cos(3 * c)) / 1000;
  };
  return typeof x === 'number' ? value(x) : numberVector('KaiserBesselWindow', x).map(value);
}
