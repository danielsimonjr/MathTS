/**
 * Cepstrogram with its axes (Wolfram `Cepstrogram`).
 *
 * @packageDocumentation
 */

import { type CepstrogramOptions, cepstrogramArray } from '../cepstrum.js';
import { unwrapRealND } from '../nd-fft-core.js';

/** Result of {@link Cepstrogram}. */
export interface CepstrogramResult {
  /** One row per frame, one column per quefrency: the cepstrum of each frame. */
  readonly values: number[][];
  /** The time of the centre of each frame, in seconds. */
  readonly times: number[];
  /** The quefrency of each column, in seconds. */
  readonly quefrencies: number[];
}

/** Options of {@link Cepstrogram}. */
export interface CepstrogramPlotOptions extends CepstrogramOptions {
  /** Samples per second (default 1). */
  sampleRate?: number;
}

/**
 * The short-time cepstrum of a signal with the time and quefrency axes for a heat map (Wolfram
 * `Cepstrogram`). `cepstrogramArray` gives the values alone.
 *
 * @param data - Real signal
 * @param options - Those of `cepstrogramArray`, and `sampleRate`
 * @returns The values up to half the frame length (the rest is the mirror image for the power and
 *   real cepstrum; all columns for the complex cepstrum), the times and the quefrencies
 *
 * @example
 * Cepstrogram([1, 2, 3, 4, 3, 2, 1, 0], { frameLength: 4, sampleRate: 2 }).times;
 * // => [0.75, 1.75, 2.75]
 */
export function Cepstrogram(
  data: unknown,
  options: CepstrogramPlotOptions = {}
): CepstrogramResult {
  const caller = 'Cepstrogram';
  const { sampleRate = 1, ...rest } = options;
  if (typeof sampleRate !== 'number' || !(sampleRate > 0) || sampleRate === Infinity) {
    throw new RangeError(`${caller}: sampleRate must be a positive number`);
  }
  const all = cepstrogramArray(data, rest);
  const n = unwrapRealND(caller, data).shape[0];
  if (all.length === 0) return { values: [], times: [], quefrencies: [] };
  const frame = all[0].length;
  const hop = rest.hopLength ?? Math.max(1, Math.floor((rest.frameLength ?? Math.min(256, n)) / 2));
  const keep = rest.kind === 'complex' ? frame : Math.floor(frame / 2) + 1;
  return {
    values: all.map((row) => row.slice(0, keep)),
    times: all.map((_, k) => (k * hop + (frame - 1) / 2) / sampleRate),
    quefrencies: Array.from({ length: keep }, (_, k) => k / sampleRate),
  };
}
