/**
 * Wavelet filter coefficients in the Wolfram Language form (`WaveletFilterCoefficients`).
 *
 * @packageDocumentation
 */
import { getWaveletFilters, SUPPORTED_WAVELETS } from './wavelet-filters.js';

/** Orthogonal wavelet families of {@link WaveletFilterCoefficients}. */
export type WaveletFamily = 'Haar' | 'Daubechies' | 'Symlet' | 'Coiflet';

/** A wavelet: a name such as `'haar'`, `'db2'`, `'sym4'`, `'coif1'`, a family, or `[family, order]`. */
export type WaveletSpec = string | readonly [WaveletFamily] | readonly [WaveletFamily, number];

/** Filters of a wavelet transform. For an orthogonal wavelet primal and dual are the same. */
export type WaveletFilterType = 'PrimalLowpass' | 'PrimalHighpass' | 'DualLowpass' | 'DualHighpass';

/** Short name and default order of each family. */
const FAMILIES: Readonly<Record<WaveletFamily, readonly [prefix: string, order: number]>> = {
  Haar: ['haar', 1],
  Daubechies: ['db', 2],
  Symlet: ['sym', 4],
  Coiflet: ['coif', 2],
};

function resolveName(wave: WaveletSpec): string {
  const fn = 'WaveletFilterCoefficients';
  if (typeof wave !== 'string' && !Array.isArray(wave)) {
    throw new TypeError(`${fn}: the wavelet must be a name or [family, order]`);
  }
  const [family, order] = typeof wave === 'string' ? [wave, undefined] : wave;
  if (typeof family !== 'string') {
    throw new TypeError(`${fn}: the wavelet family must be a string (got ${typeof family})`);
  }
  let name = family;
  if (Object.hasOwn(FAMILIES, family)) {
    const [prefix, defaultOrder] = FAMILIES[family as WaveletFamily];
    if (order !== undefined && (typeof order !== 'number' || !Number.isInteger(order))) {
      throw new TypeError(`${fn}: the wavelet order must be an integer (got ${String(order)})`);
    }
    if (family === 'Haar') {
      if (order !== undefined) throw new RangeError(`${fn}: the Haar wavelet has no order`);
      name = prefix;
    } else {
      name = `${prefix}${order ?? defaultOrder}`;
    }
  }
  if (!SUPPORTED_WAVELETS.includes(name)) {
    throw new RangeError(
      `${fn}: unsupported wavelet '${name}' (supported: ${SUPPORTED_WAVELETS.join(', ')})`
    );
  }
  return name;
}

/**
 * Filter coefficients of an orthogonal wavelet as `[index, value]` pairs, matching the Wolfram
 * Language `WaveletFilterCoefficients[wave, filt]`.
 *
 * The lowpass coefficients `a_n` sum to 1, so they are the orthonormal filters of
 * {@link wavedec} divided by `sqrt(2)`. The highpass coefficients are
 * `b_n = (-1)^n a_{1 - n}`. The index starts at 0 for the Haar, Daubechies and symlet families,
 * and at `-2 N` for the coiflet of order `N`, whose scaling function has its first moment at 0.
 *
 * @param wave - Wavelet name, family, or `[family, order]`; the families and orders are those of
 *   the wavelet transforms of this package (`SUPPORTED_WAVELETS`)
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
  const name = resolveName(wave);
  const start = name.startsWith('coif') ? -2 * Number(name.slice(4)) : 0;
  const lowpass = getWaveletFilters(name).recLo.map((v, i): [number, number] => [
    start + i,
    v / Math.SQRT2,
  ]);
  switch (filter) {
    case 'PrimalLowpass':
    case 'DualLowpass':
      return lowpass;
    case 'PrimalHighpass':
    case 'DualHighpass':
      return lowpass.reverse().map(([n, v]) => {
        const index = 1 - n;
        return [index, index % 2 === 0 ? v : -v];
      });
    default:
      throw new RangeError(
        `WaveletFilterCoefficients: unknown filter '${String(filter)}' (use 'PrimalLowpass', 'PrimalHighpass', 'DualLowpass' or 'DualHighpass')`
      );
  }
}
