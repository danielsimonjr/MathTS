/**
 * Wavelet families in the Wolfram Language form: `SymletWavelet(4)`, `MexicanHatWavelet()`, ...
 *
 * A wavelet is a plain frozen object with the family and its parameters. The transforms, the
 * scaling and wavelet functions ({@link WaveletPhi}, {@link WaveletPsi}) and
 * {@link WaveletFilterCoefficients} take it as their wavelet.
 *
 * @packageDocumentation
 */
import { integerInRange, oneOf, positiveNumber } from '../spectral/spectral-options.js';

/** Families with a scaling function and filters. */
export type DiscreteWaveletFamily =
  | 'BattleLemarie'
  | 'BiorthogonalSpline'
  | 'CDF'
  | 'Coiflet'
  | 'Meyer'
  | 'ReverseBiorthogonalSpline'
  | 'Shannon'
  | 'Symlet';

/** Families with a wavelet function in closed form and no scaling function. */
export type ContinuousWaveletFamily = 'DGaussian' | 'Gabor' | 'MexicanHat' | 'Morlet' | 'Paul';

/** A wavelet of a family with its parameters, as the `...Wavelet` functions make it. */
export interface Wavelet {
  /** Family name. */
  readonly family: DiscreteWaveletFamily | ContinuousWaveletFamily;
  /** Parameters of the family with the defaults filled in. */
  readonly parameters: readonly (number | string)[];
}

function wavelet(family: Wavelet['family'], ...parameters: (number | string)[]): Wavelet {
  return Object.freeze({ family, parameters: Object.freeze(parameters) });
}

/** Whether a value is a wavelet object of this module. */
export function isWavelet(value: unknown): value is Wavelet {
  return (
    typeof value === 'object' &&
    value !== null &&
    'family' in value &&
    typeof value.family === 'string' &&
    'parameters' in value &&
    Array.isArray(value.parameters)
  );
}

/**
 * Symlet: the least asymmetric orthogonal wavelet with `n` vanishing moments and `2 n` filter taps.
 *
 * @param n - Order, 1 to 20 (default 4)
 */
export function SymletWavelet(n = 4): Wavelet {
  return wavelet('Symlet', integerInRange('SymletWavelet', 'n', n, 1, 20));
}

/**
 * Coiflet: an orthogonal wavelet whose scaling function also has vanishing moments; `6 n` taps.
 *
 * @param n - Order, 1 to 5 (default 2)
 */
export function CoifletWavelet(n = 2): Wavelet {
  return wavelet('Coiflet', integerInRange('CoifletWavelet', 'n', n, 1, 5));
}

function splineOrders(fn: string, n: number, m: number): [number, number] {
  integerInRange(fn, 'n', n, 1, 20);
  integerInRange(fn, 'm', m, 1, 20);
  if ((n + m) % 2 !== 0) throw new RangeError(`${fn}: n + m must be even (got ${n} and ${m})`);
  return [n, m];
}

/**
 * Biorthogonal spline wavelet of Cohen, Daubechies and Feauveau. The primal scaling function is the
 * B-spline of order `n`; the dual lowpass filter has a zero of order `m` at the Nyquist frequency.
 * It is PyWavelets `bior<n>.<m>` for `n <= 3`.
 *
 * @param n - Order, 1 to 20 (default 4)
 * @param m - Dual order, 1 to 20, with `n + m` even (default 2)
 */
export function BiorthogonalSplineWavelet(n = 4, m = 2): Wavelet {
  return wavelet('BiorthogonalSpline', ...splineOrders('BiorthogonalSplineWavelet', n, m));
}

/**
 * {@link BiorthogonalSplineWavelet} with the primal and the dual filters exchanged.
 *
 * @param n - Order of the spline, 1 to 20 (default 4)
 * @param m - Dual order, 1 to 20, with `n + m` even (default 2)
 */
export function ReverseBiorthogonalSplineWavelet(n = 4, m = 2): Wavelet {
  return wavelet(
    'ReverseBiorthogonalSpline',
    ...splineOrders('ReverseBiorthogonalSplineWavelet', n, m)
  );
}

/**
 * Cohen-Daubechies-Feauveau wavelet of JPEG 2000. The type gives the filter lengths of the
 * analysis (dual) and of the synthesis (primal) lowpass filter.
 *
 * @param type - `'9/7'` (default, lossy JPEG 2000) or `'5/3'` (lossless JPEG 2000)
 */
export function CDFWavelet(type: '9/7' | '5/3' = '9/7'): Wavelet {
  return wavelet('CDF', oneOf('CDFWavelet', 'type', type, ['9/7', '5/3']));
}

/**
 * Battle-Lemarié wavelet: the orthogonal wavelet of the splines of degree `n`. Its filters are
 * infinite; the coefficients with an index beyond `limit` are left out, so the transforms invert
 * to the size of the first coefficient that is left out.
 *
 * @param n - Spline degree, 1 to 14 (default 3)
 * @param limit - Largest index of the filter coefficients (default 10)
 */
export function BattleLemarieWavelet(n = 3, limit = 10): Wavelet {
  const fn = 'BattleLemarieWavelet';
  integerInRange(fn, 'n', n, 1, 14);
  return wavelet('BattleLemarie', n, integerInRange(fn, 'limit', limit, 1, 512));
}

/**
 * Meyer wavelet: an orthogonal wavelet with a compact spectrum. Its filters are infinite; the
 * coefficients with an index beyond `limit` are left out.
 *
 * @param n - Order of the transition polynomial, 1 to 20 (default 3, the polynomial
 *   `x^4 (35 - 84 x + 70 x^2 - 20 x^3)`)
 * @param limit - Largest index of the filter coefficients (default 8)
 */
export function MeyerWavelet(n = 3, limit = 8): Wavelet {
  const fn = 'MeyerWavelet';
  integerInRange(fn, 'n', n, 1, 20);
  return wavelet('Meyer', n, integerInRange(fn, 'limit', limit, 1, 512));
}

/**
 * Shannon wavelet: the orthogonal wavelet of the ideal band filters, with the scaling function
 * `sinc(x)`. Its filters are infinite and decay slowly; the coefficients with an index beyond
 * `limit` are left out.
 *
 * @param limit - Largest index of the filter coefficients (default 10)
 */
export function ShannonWavelet(limit = 10): Wavelet {
  return wavelet('Shannon', integerInRange('ShannonWavelet', 'limit', limit, 1, 512));
}

/**
 * Derivative-of-Gaussian wavelet
 * `(-1)^(n+1) / sqrt(gamma(n + 1/2)) · dⁿ/dxⁿ exp(-x²/2)`.
 *
 * @param n - Order of the derivative, 1 to 60 (default 2, the Mexican hat)
 */
export function DGaussianWavelet(n = 2): Wavelet {
  return wavelet('DGaussian', integerInRange('DGaussianWavelet', 'n', n, 1, 60));
}

/**
 * Gabor wavelet `π^(-1/4) exp(i w x) exp(-x²/2)`, a complex wavelet.
 *
 * @param w - Angular frequency (default 6)
 */
export function GaborWavelet(w = 6): Wavelet {
  return wavelet('Gabor', positiveNumber('GaborWavelet', 'w', w));
}

/**
 * Mexican hat (Ricker) wavelet
 * `2 / (sqrt(3 σ) π^(1/4)) · (1 - x²/σ²) exp(-x² / (2 σ²))`.
 *
 * @param sigma - Width (default 1)
 */
export function MexicanHatWavelet(sigma = 1): Wavelet {
  return wavelet('MexicanHat', positiveNumber('MexicanHatWavelet', 'sigma', sigma));
}

/** Morlet wavelet `π^(-1/4) cos(π sqrt(2 / ln 2) x) exp(-x²/2)`, a real wavelet. */
export function MorletWavelet(): Wavelet {
  return wavelet('Morlet');
}

/**
 * Paul wavelet `2ⁿ iⁿ n! / sqrt(π (2n)!) · (1 - i x)^(-(n+1))`, a complex wavelet.
 *
 * @param n - Order, 1 to 60 (default 4)
 */
export function PaulWavelet(n = 4): Wavelet {
  return wavelet('Paul', integerInRange('PaulWavelet', 'n', n, 1, 60));
}
