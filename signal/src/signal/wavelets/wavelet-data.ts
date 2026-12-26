/**
 * Wavelet transforms that return a tree of coefficients with the indices of the Wolfram Language:
 * `DiscreteWaveletTransform`, `DiscreteWaveletPacketTransform`, `StationaryWaveletTransform`,
 * `StationaryWaveletPacketTransform` and their inverse `InverseWaveletTransform`.
 *
 * The coefficients of a vector have the indices `[0]` (lowpass) and `[1]` (highpass) of level 1,
 * `[0, 0]`, `[0, 1]`, ... of level 2, and so on. A matrix is split along both dimensions, which
 * gives the indices 0 to 3; index `2 r + c` is highpass along the first dimension for `r = 1` and
 * along the second one for `c = 1`.
 *
 * The analysis uses the dual filters and the synthesis the primal ones, so the signal is a sum of
 * the primal functions:
 * `c'_k = √2 Σ ã_n c_(2k+n)`, `d_k = √2 Σ b̃_n c_(2k+n)` with periodic data.
 *
 * @packageDocumentation
 */
import { unwrapRealND } from '../fft-axis-core.js';
import { checkOptions, integerInRange } from '../spectral/spectral-options.js';
import {
  highpassOf,
  lowpassPair,
  type IndexedFilter,
  type WaveletSpec,
} from './biorthogonal-filters.js';
import { liftForward, liftInverse } from './lifting-steps.js';

/** Index of a coefficient array: the path from the data through the levels. */
export type WaveletIndex = readonly number[];

/** Coefficients of one index: a vector or a matrix, like the data. */
export type WaveletCoefficients = number[] | number[][];

/** Result of a wavelet transform. */
export interface WaveletData {
  /** Transform that made the data. */
  readonly transform: WaveletTransformKind;
  /** Wavelet of the transform. */
  readonly wavelet: WaveletSpec;
  /** Number of levels. */
  readonly refinement: number;
  /** Shape of the input. */
  readonly dimensions: readonly number[];
  /** Every coefficient array with its index, level by level. */
  readonly coefficients: readonly (readonly [index: WaveletIndex, values: WaveletCoefficients])[];
  /** Indices whose arrays together represent the input; the inverse transform uses these. */
  readonly basis: readonly WaveletIndex[];
}

/** Kind of the transform of {@link WaveletData}. */
export type WaveletTransformKind =
  | 'DiscreteWaveletTransform'
  | 'DiscreteWaveletPacketTransform'
  | 'StationaryWaveletTransform'
  | 'StationaryWaveletPacketTransform'
  | 'LiftingWaveletTransform'
  | 'IntegerLifting';

/** Flat array with its shape (one or two dimensions). */
interface Block {
  readonly shape: readonly number[];
  readonly data: Float64Array;
}

/** Split of a periodic sequence into two bands and back. `step` is the hole size plus 1. */
interface Splitter {
  /** Whether each band has half the samples. */
  readonly decimated: boolean;
  split(x: Float64Array, step: number): readonly [Float64Array, Float64Array];
  merge(low: Float64Array, high: Float64Array, step: number): Float64Array;
}

const mod = (a: number, n: number): number => ((a % n) + n) % n;

function filterSplitter(fn: string, wave: WaveletSpec, decimated: boolean): Splitter {
  const { primal, dual } = lowpassPair(fn, wave);
  const analysis = [dual, highpassOf(primal)];
  const synthesis = [primal, highpassOf(dual)];
  const jump = decimated ? 2 : 1;
  const correlate = (x: Float64Array, f: IndexedFilter, step: number): Float64Array => {
    const out = new Float64Array(x.length / jump);
    for (let k = 0; k < out.length; k++) {
      let sum = 0;
      f.taps.forEach((v, i) => (sum += v * x[mod(jump * k + step * (f.start + i), x.length)]));
      out[k] = Math.SQRT2 * sum;
    }
    return out;
  };
  return {
    decimated,
    split: (x, step) => [correlate(x, analysis[0], step), correlate(x, analysis[1], step)],
    merge: (low, high, step) => {
      const n = low.length * jump;
      const out = new Float64Array(n);
      const gain = decimated ? Math.SQRT2 : Math.SQRT1_2;
      [low, high].forEach((band, b) => {
        const f = synthesis[b];
        band.forEach((v, k) =>
          f.taps.forEach((a, i) => (out[mod(jump * k + step * (f.start + i), n)] += gain * a * v))
        );
      });
      return out;
    },
  };
}

function splitterOf(fn: string, wave: WaveletSpec, kind: WaveletTransformKind): Splitter {
  if (kind === 'LiftingWaveletTransform' || kind === 'IntegerLifting') {
    const integer = kind === 'IntegerLifting';
    return {
      decimated: true,
      split: (x) => liftForward(fn, wave, x, integer),
      merge: (low, high) => liftInverse(fn, wave, low, high, integer),
    };
  }
  return filterSplitter(fn, wave, kind.startsWith('Discrete'));
}

/** Lines of a block along an axis: the offset of each line, and the stride inside it. */
function lines(shape: readonly number[], axis: number): { offsets: number[]; stride: number } {
  const [rows, columns = 1] = shape;
  if (axis === 0) {
    return { offsets: Array.from({ length: columns }, (_, c) => c), stride: columns };
  }
  return { offsets: Array.from({ length: rows }, (_, r) => r * columns), stride: 1 };
}

const readLine = (b: Block, offset: number, stride: number, n: number): Float64Array =>
  Float64Array.from({ length: n }, (_, i) => b.data[offset + i * stride]);

function writeLine(b: Block, offset: number, stride: number, line: Float64Array): void {
  line.forEach((v, i) => (b.data[offset + i * stride] = v));
}

function emptyBlock(shape: readonly number[]): Block {
  return { shape, data: new Float64Array(shape.reduce((a, b) => a * b, 1)) };
}

/** Split a block along one axis. */
function splitAxis(b: Block, axis: number, s: Splitter, step: number): [Block, Block] {
  const n = b.shape[axis];
  const shape = b.shape.map((v, i) => (i === axis && s.decimated ? v / 2 : v));
  const out: [Block, Block] = [emptyBlock(shape), emptyBlock(shape)];
  const from = lines(b.shape, axis);
  const to = lines(shape, axis);
  from.offsets.forEach((offset, l) => {
    const bands = s.split(readLine(b, offset, from.stride, n), step);
    bands.forEach((band, i) => writeLine(out[i], to.offsets[l], to.stride, band));
  });
  return out;
}

function mergeAxis(low: Block, high: Block, axis: number, s: Splitter, step: number): Block {
  const n = low.shape[axis];
  const out = emptyBlock(low.shape.map((v, i) => (i === axis && s.decimated ? 2 * v : v)));
  const from = lines(low.shape, axis);
  const to = lines(out.shape, axis);
  from.offsets.forEach((offset, l) => {
    const line = s.merge(
      readLine(low, offset, from.stride, n),
      readLine(high, offset, from.stride, n),
      step
    );
    writeLine(out, to.offsets[l], to.stride, line);
  });
  return out;
}

function splitBlock(b: Block, s: Splitter, step: number): Block[] {
  return b.shape.reduce<Block[]>(
    (parts, _, axis) => parts.flatMap((p) => splitAxis(p, axis, s, step)),
    [b]
  );
}

function mergeBlocks(parts: readonly Block[], s: Splitter, step: number): Block {
  let level = parts;
  for (let axis = parts[0].shape.length - 1; axis >= 0; axis--) {
    const next: Block[] = [];
    for (let i = 0; i < level.length; i += 2) {
      next.push(mergeAxis(level[i], level[i + 1], axis, s, step));
    }
    level = next;
  }
  return level[0];
}

function toValues({ shape, data }: Block): WaveletCoefficients {
  if (shape.length === 1) return Array.from(data);
  const [rows, columns] = shape;
  return Array.from({ length: rows }, (_, r) =>
    Array.from(data.subarray(r * columns, (r + 1) * columns))
  );
}

function toBlock(fn: string, values: unknown): Block {
  const { shape, data } = unwrapRealND(fn, values);
  if (shape.length < 1 || shape.length > 2 || data.length === 0) {
    throw new RangeError(`${fn}: the data must be a non-empty vector or matrix`);
  }
  const bad = data.findIndex((v) => !Number.isFinite(v));
  if (bad >= 0) throw new RangeError(`${fn}: the data must be finite (got ${data[bad]})`);
  return { shape, data: Float64Array.from(data) };
}

/** Continue the data periodically up to a multiple of `unit` in each dimension. */
function padded(b: Block, unit: number): Block {
  const shape = b.shape.map((n) => Math.ceil(n / unit) * unit);
  if (shape.every((n, i) => n === b.shape[i])) return b;
  const out = emptyBlock(shape);
  const [, columns = 1] = shape;
  const [rows, own = 1] = b.shape;
  out.data.forEach((_, i) => {
    out.data[i] = b.data[(Math.floor(i / columns) % rows) * own + ((i % columns) % own)];
  });
  return out;
}

/** Name of an index, for look-ups. */
export const indexKey = (index: WaveletIndex): string => index.join(',');

function isPacket(kind: WaveletTransformKind): boolean {
  return kind.includes('Packet');
}

/** Run a transform. */
export function forwardTransform(
  fn: string,
  kind: WaveletTransformKind,
  data: unknown,
  wave: WaveletSpec,
  refinement: number | undefined
): WaveletData {
  const input = toBlock(fn, data);
  const splitter = splitterOf(fn, wave, kind);
  const shortest = Math.min(...input.shape);
  const automatic = Math.max(1, Math.floor(Math.log2(shortest) + 0.5));
  const levels = integerInRange(
    fn,
    'refinement',
    refinement ?? (isPacket(kind) ? Math.min(4, automatic) : automatic),
    1,
    30
  );
  if (levels > Math.max(1, Math.ceil(Math.log2(shortest)))) {
    throw new RangeError(`${fn}: ${levels} levels are too many for data with ${shortest} samples`);
  }
  const root = splitter.decimated ? padded(input, 2 ** levels) : input;
  const children = 2 ** input.shape.length;
  const coefficients: [WaveletIndex, WaveletCoefficients][] = [];
  const basis: WaveletIndex[] = [];
  let level: { index: WaveletIndex; block: Block }[] = [{ index: [], block: root }];
  for (let r = 0; r < levels; r++) {
    const next: typeof level = [];
    for (const { index, block } of level) {
      splitBlock(block, splitter, splitter.decimated ? 1 : 2 ** r).forEach((part, i) => {
        const child = [...index, i];
        coefficients.push([child, toValues(part)]);
        const last = r === levels - 1;
        if (last || (!isPacket(kind) && i > 0)) basis.push(child);
        if (isPacket(kind) || i === 0) next.push({ index: child, block: part });
      });
    }
    level = next;
  }
  if (coefficients.length === 0 || children < 2) throw new RangeError(`${fn}: empty transform`);
  return {
    transform: kind,
    wavelet: wave,
    refinement: levels,
    dimensions: input.shape,
    coefficients,
    basis,
  };
}

/**
 * Inverse of the wavelet transforms of this package — Wolfram Language `InverseWaveletTransform`.
 *
 * @param data - Result of a transform, also after `WaveletThreshold`, `WaveletMapIndexed` or
 *   `WaveletBestBasis`
 * @returns Vector or matrix with the shape of the original data
 */
export function InverseWaveletTransform(data: WaveletData): WaveletCoefficients {
  const fn = 'InverseWaveletTransform';
  checkWaveletData(fn, data);
  const splitter = splitterOf(fn, data.wavelet, data.transform);
  const nodes = new Map<string, Block>();
  const stored = new Map(data.coefficients.map(([index, values]) => [indexKey(index), values]));
  for (const index of data.basis) {
    nodes.set(indexKey(index), toBlock(fn, stored.get(indexKey(index))));
  }
  const children = 2 ** data.dimensions.length;
  const rebuild = (index: WaveletIndex): Block => {
    const own = nodes.get(indexKey(index));
    if (own !== undefined) return own;
    if (index.length >= data.refinement) {
      throw new RangeError(`${fn}: the basis has no coefficients for the index [${index.join()}]`);
    }
    const parts = Array.from({ length: children }, (_, i) => rebuild([...index, i]));
    return mergeBlocks(parts, splitter, splitter.decimated ? 1 : 2 ** index.length);
  };
  const full = rebuild([]);
  const out = emptyBlock(data.dimensions);
  const [, columns = 1] = data.dimensions;
  const [, fullColumns = 1] = full.shape;
  out.data.forEach((_, i) => {
    out.data[i] = full.data[Math.floor(i / columns) * fullColumns + (i % columns)];
  });
  return toValues(out);
}

/** Check a {@link WaveletData} argument. */
export function checkWaveletData(fn: string, data: unknown): asserts data is WaveletData {
  if (
    typeof data !== 'object' ||
    data === null ||
    !('coefficients' in data && Array.isArray(data.coefficients)) ||
    !('basis' in data && Array.isArray(data.basis)) ||
    !('transform' in data && 'wavelet' in data && 'dimensions' in data)
  ) {
    throw new TypeError(`${fn}: the data must be the result of a wavelet transform`);
  }
}

/**
 * Wavelet transform with a tree of coefficients — Wolfram Language `DiscreteWaveletTransform`.
 * {@link wavedec} gives the same decomposition as a plain list of bands with the alignment of
 * PyWavelets.
 *
 * Data whose size is not a multiple of `2^refinement` is continued periodically.
 *
 * @param data - Real vector or matrix
 * @param wave - Wavelet (default `'haar'`)
 * @param refinement - Number of levels (default `floor(log2(n) + 1/2)`)
 * @example
 * DiscreteWaveletTransform([1, 2, 3, 4], 'haar', 1).coefficients;
 * // [[[0], [2.1213, 4.9497]], [[1], [-0.7071, -0.7071]]]
 */
export function DiscreteWaveletTransform(
  data: unknown,
  wave: WaveletSpec = 'haar',
  refinement?: number
): WaveletData {
  const kind = 'DiscreteWaveletTransform';
  return forwardTransform(kind, kind, data, wave, refinement);
}

/**
 * Wavelet packet transform, which splits the highpass bands too — Wolfram Language
 * `DiscreteWaveletPacketTransform`. The basis of the result is the last level;
 * {@link WaveletBestBasis} finds a better one.
 *
 * @param data - Real vector or matrix
 * @param wave - Wavelet (default `'haar'`)
 * @param refinement - Number of levels (default `min(4, floor(log2(n) + 1/2))`)
 */
export function DiscreteWaveletPacketTransform(
  data: unknown,
  wave: WaveletSpec = 'haar',
  refinement?: number
): WaveletData {
  const kind = 'DiscreteWaveletPacketTransform';
  return forwardTransform(kind, kind, data, wave, refinement);
}

/**
 * Wavelet transform without subsampling — Wolfram Language `StationaryWaveletTransform`. Each
 * array has the size of the data, and a shift of periodic data shifts the coefficients. The filters
 * keep the factor `√2` per level, as `pywt.swt` does.
 *
 * @param data - Real vector or matrix of any size
 * @param wave - Wavelet (default `'haar'`)
 * @param refinement - Number of levels (default `floor(log2(n) + 1/2)`)
 */
export function StationaryWaveletTransform(
  data: unknown,
  wave: WaveletSpec = 'haar',
  refinement?: number
): WaveletData {
  const kind = 'StationaryWaveletTransform';
  return forwardTransform(kind, kind, data, wave, refinement);
}

/**
 * Wavelet packet transform without subsampling — Wolfram Language
 * `StationaryWaveletPacketTransform`.
 *
 * @param data - Real vector or matrix of any size
 * @param wave - Wavelet (default `'haar'`)
 * @param refinement - Number of levels (default `min(4, floor(log2(n) + 1/2))`)
 */
export function StationaryWaveletPacketTransform(
  data: unknown,
  wave: WaveletSpec = 'haar',
  refinement?: number
): WaveletData {
  const kind = 'StationaryWaveletPacketTransform';
  return forwardTransform(kind, kind, data, wave, refinement);
}

/**
 * Wavelet transform by lifting steps — Wolfram Language `LiftingWaveletTransform`. The filters are
 * factored into predict and update steps, so the result equals {@link DiscreteWaveletTransform}.
 * With the method `'IntegerLifting'` each step is rounded and the last scaling is left out:
 * integer data gives integer coefficients, and the inverse is exact.
 *
 * @param data - Real vector or matrix; integers for `'IntegerLifting'`
 * @param wave - Wavelet with finite filters (default `'haar'`)
 * @param refinement - Number of levels (default `floor(log2(n) + 1/2)`)
 * @param opts - `method: 'IntegerLifting'` for integer coefficients
 * @example
 * LiftingWaveletTransform([1, 2, 3, 5], 'haar', 1, { method: 'IntegerLifting' }).coefficients;
 * // [[[0], [2, 4]], [[1], [-1, -2]]]
 */
export function LiftingWaveletTransform(
  data: unknown,
  wave: WaveletSpec = 'haar',
  refinement?: number,
  opts?: { method?: 'IntegerLifting' }
): WaveletData {
  const fn = 'LiftingWaveletTransform';
  const { method } = checkOptions(fn, opts, ['method']);
  if (method === undefined) return forwardTransform(fn, fn, data, wave, refinement);
  if (method !== 'IntegerLifting') {
    throw new RangeError(`${fn}: method must be 'IntegerLifting' (got ${String(method)})`);
  }
  if (!toBlock(fn, data).data.every((v) => Number.isSafeInteger(v))) {
    throw new RangeError(`${fn}: method 'IntegerLifting' needs integer data`);
  }
  return forwardTransform(fn, method, data, wave, refinement);
}
