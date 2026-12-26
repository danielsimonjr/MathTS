/**
 * Wavelet filter coefficients in the Wolfram Language form (`WaveletFilterCoefficients`).
 *
 * @packageDocumentation
 */
import { highpassOf, lowpassPair, type WaveletSpec } from './biorthogonal-filters.js';

/** Filters of a wavelet transform. For an orthogonal wavelet primal and dual are the same. */
export type WaveletFilterType = 'PrimalLowpass' | 'PrimalHighpass' | 'DualLowpass' | 'DualHighpass';

/**
 * Filter coefficients of a wavelet as `[index, value]` pairs, matching the Wolfram
 * Language `WaveletFilterCoefficients[wave, filt]`.
 *
 * The lowpass coefficients `a_n` sum to 1, so they are the orthonormal filters of
 * {@link wavedec} divided by `sqrt(2)`. The highpass coefficients are
 * `b_n = (-1)^n a_{1 - n}`, with `a` the lowpass filter of the other side (primal or dual) when
 * the wavelet is biorthogonal. The index starts at 0 for the Haar, Daubechies and symlet families,
 * and at `-2 N` for the coiflet of order `N`, whose scaling function has its first moment at 0.
 *
 * @param wave - Wavelet name, family, `[family, order]`, or a wavelet object such as
 *   `CDFWavelet('5/3')`
 * @param filter - Which filter to return (default `'PrimalLowpass'`)
 * @returns `[index, value]` pairs in ascending order of the index
 * @example
 * WaveletFilterCoefficients('Haar'); // [[0, 0.5], [1, 0.5]]
 * WaveletFilterCoefficients(['Daubechies', 2], 'PrimalHighpass');
 */
export function WaveletFilterCoefficients(
  wave: WaveletSpec,
  filter: WaveletFilterType = 'PrimalLowpass'
): [index: number, value: number][] {
  const { primal, dual } = lowpassPair('WaveletFilterCoefficients', wave);
  const pairs = {
    PrimalLowpass: () => primal,
    PrimalHighpass: () => highpassOf(dual),
    DualLowpass: () => dual,
    DualHighpass: () => highpassOf(primal),
  };
  if (!Object.hasOwn(pairs, filter)) {
    throw new RangeError(
      `WaveletFilterCoefficients: unknown filter '${String(filter)}' (use 'PrimalLowpass', 'PrimalHighpass', 'DualLowpass' or 'DualHighpass')`
    );
  }
  const { start, taps } = pairs[filter]();
  return taps.map((v, i) => [start + i, v]);
}
