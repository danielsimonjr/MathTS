/**
 * Maximal overlap discrete wavelet transform (`modwt`) and wavelet packet transform (`modwpt`).
 *
 * @packageDocumentation
 */
import { assertAllocSize } from '../../shared/limits.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  oneOf,
  type SignalInput,
} from '../spectral/spectral-options.js';
import { maximalOverlapFilters, type OrthogonalWavelet } from './fejer-korovkin.js';

/** Options for {@link modwt}. */
export interface ModwtOptions {
  /** Number of levels (default `floor(log2 N)`, the largest one). */
  level?: number;
  /**
   * `'periodic'` (default), or `'reflection'` to append the mirrored signal: the rows then have
   * twice the length.
   */
  boundary?: 'periodic' | 'reflection';
}

/** `y[t] = Σ taps[l] x[t - step l]` on a circle. */
function circularFilter(x: Float64Array, taps: readonly number[], step: number): Float64Array {
  const n = x.length;
  const out = new Float64Array(n);
  for (let l = 0; l < taps.length; l++) {
    const shift = (step * l) % n;
    const tap = taps[l];
    for (let t = 0; t < shift; t++) out[t] += tap * x[t - shift + n];
    for (let t = shift; t < n; t++) out[t] += tap * x[t - shift];
  }
  return out;
}

function highestLevel(fn: string, n: number): number {
  if (n < 2) throw new RangeError(`${fn}: x must have at least 2 samples (got ${n})`);
  return Math.floor(Math.log2(n));
}

/**
 * Maximal overlap discrete wavelet transform, matching MATLAB `modwt(x, wname, level)`.
 *
 * The transform is not decimated: every level has one coefficient per sample, for a signal of any
 * length, and a shift of the signal shifts the coefficients. The energies of the rows add up to that
 * of the signal (Percival and Walden, *Wavelet Methods for Time Series Analysis*, chapter 5).
 *
 * @param x - Signal with at least 2 samples
 * @param wavelet - Orthogonal wavelet (default `'sym4'`)
 * @param opts - {@link ModwtOptions}
 * @returns `level + 1` rows: the wavelet coefficients of the levels 1, 2, ..., and the scaling
 *   coefficients of the last level
 */
export function modwt(
  x: SignalInput,
  wavelet: OrthogonalWavelet = 'sym4',
  opts?: ModwtOptions
): number[][] {
  const fn = 'modwt';
  const o = checkOptions(fn, opts, ['level', 'boundary']);
  const signal = finiteSignal(fn, x);
  const highest = highestLevel(fn, signal.length);
  const level = integerInRange(fn, 'level', o.level ?? highest, 1, highest);
  const boundary = oneOf(fn, 'boundary', o.boundary ?? 'periodic', ['periodic', 'reflection']);
  const { g, h } = maximalOverlapFilters(fn, wavelet);
  const samples = boundary === 'periodic' ? signal : [...signal, ...signal.slice().reverse()];
  assertAllocSize(fn, [level + 1, samples.length]);
  let v: Float64Array = Float64Array.from(samples);
  const rows: number[][] = [];
  for (let j = 0; j < level; j++) {
    rows.push(Array.from(circularFilter(v, h, 2 ** j)));
    v = circularFilter(v, g, 2 ** j);
  }
  return [...rows, Array.from(v)];
}

/** Options for {@link modwpt}. */
export interface ModwptOptions {
  /** Number of levels (default 4, or `floor(log2 N)` for a short signal). */
  level?: number;
  /** Return the packets of all levels and not only of the last one (default `false`). */
  fullTree?: boolean;
}

/** Wavelet packets of {@link modwpt}. */
export interface ModwptResult {
  /** One row of coefficients per packet, by increasing frequency; with `fullTree` level by level. */
  packets: number[][];
  /** Level of each packet. */
  levels: number[];
  /** Center frequency of each packet in cycles per sample. */
  frequencies: number[];
  /** Energy of each packet. */
  energy: number[];
  /** Energy of each packet as a part of the energy of its level. */
  relativeEnergy: number[];
}

/**
 * Maximal overlap discrete wavelet packet transform, matching MATLAB `[wpt, packetlevs, cfreq, energy,
 * relenergy] = modwpt(x, wname, level)`.
 *
 * The packets of the level `j` divide the frequencies up to 1/2 cycle per sample into `2^j` bands of
 * equal width, and their energies add up to that of the signal.
 *
 * @param x - Signal with at least 2 samples
 * @param wavelet - Orthogonal wavelet (default `'fk18'`)
 * @param opts - {@link ModwptOptions}
 */
export function modwpt(
  x: SignalInput,
  wavelet: OrthogonalWavelet = 'fk18',
  opts?: ModwptOptions
): ModwptResult {
  const fn = 'modwpt';
  const o = checkOptions(fn, opts, ['level', 'fullTree']);
  const signal = finiteSignal(fn, x);
  const highest = highestLevel(fn, signal.length);
  const level = integerInRange(fn, 'level', o.level ?? Math.min(4, highest), 1, highest);
  const fullTree = o.fullTree ?? false;
  if (typeof fullTree !== 'boolean') throw new TypeError(`${fn}: fullTree must be a boolean`);
  const { g, h } = maximalOverlapFilters(fn, wavelet);
  assertAllocSize(fn, [2 ** (level + 1), signal.length]);
  const result: ModwptResult = {
    packets: [],
    levels: [],
    frequencies: [],
    energy: [],
    relativeEnergy: [],
  };
  const total = signal.reduce((s, v) => s + v * v, 0);
  let packets: Float64Array[] = [Float64Array.from(signal)];
  for (let j = 1; j <= level; j++) {
    // A highpass filter mirrors the band, so the halves of an odd packet change places.
    packets = packets.flatMap((p, n) => {
      const [low, high] = [circularFilter(p, g, 2 ** (j - 1)), circularFilter(p, h, 2 ** (j - 1))];
      return n % 2 === 0 ? [low, high] : [high, low];
    });
    if (!fullTree && j < level) continue;
    packets.forEach((p, n) => {
      const energy = p.reduce((s, v) => s + v * v, 0);
      result.packets.push(Array.from(p));
      result.levels.push(j);
      result.frequencies.push((n + 0.5) / 2 ** (j + 1));
      result.energy.push(energy);
      result.relativeEnergy.push(total > 0 ? energy / total : 0);
    });
  }
  return result;
}
