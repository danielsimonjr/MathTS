/**
 * Fejér-Korovkin wavelet filters, and the choice of an orthogonal filter pair for the
 * non-decimated transforms.
 *
 * @packageDocumentation
 */
import { firminphase } from '../equiripple/minimum-phase-factor.js';
import { finiteSignal, type SignalInput } from '../spectral/spectral-options.js';
import { lowpassPair } from '../wavelets/biorthogonal-filters.js';
import { exactSinc } from '../wavelets/bandlimited-wavelets.js';

/** Scaling and wavelet filter of an orthogonal wavelet, in the order of the reconstruction. */
export interface OrthogonalFilterPair {
  lo: SignalInput;
  hi: SignalInput;
}

/**
 * An orthogonal wavelet: a name such as `'sym4'`, `'db2'`, `'haar'` or `'coif3'`, a Fejér-Korovkin
 * filter `'fk4'`, `'fk6'`, `'fk8'`, `'fk14'`, `'fk18'` or `'fk22'`, or the two filters.
 */
export type OrthogonalWavelet = string | OrthogonalFilterPair;

/**
 * Fejér-Korovkin scaling filter with `n` taps (Nielsen 2001). Its squared response is that of the
 * ideal half-band filter, smoothed by the Fejér-Korovkin kernel and scaled to vanish at the Nyquist
 * frequency; the filter is the minimum-phase factor of it.
 */
export function fejerKorovkinFilter(n: number): number[] {
  // Smallest kernel length for which the response has no negative values
  const m = n === 4 ? 5 : n + 2;
  const weights = Array.from({ length: n }, (_, k) => {
    const u = (Math.PI * k) / m;
    return (
      exactSinc(k / 2) * ((1 - k / m) * Math.cos(u) + Math.sin(u) / (m * Math.tan(Math.PI / m)))
    );
  });
  const odd = weights.reduce((s, v, k) => (k % 2 === 1 ? s + v : s), 0);
  const half = weights.map((v, k) => (k === 0 ? 1 : k % 2 === 1 ? v / (2 * odd) : 0));
  return firminphase([...half.slice(1).reverse(), ...half], 1);
}

const fejerKorovkinLengths: readonly number[] = [4, 6, 8, 14, 18, 22];

/** Scaling and wavelet filter for the maximal overlap transforms: divided by the root of 2. */
export function maximalOverlapFilters(
  fn: string,
  wavelet: OrthogonalWavelet
): { g: number[]; h: number[] } {
  let lo: number[];
  let hi: number[] | undefined;
  if (typeof wavelet === 'object' && wavelet !== null) {
    lo = finiteSignal(fn, wavelet.lo, 'lo', 2);
    hi = finiteSignal(fn, wavelet.hi, 'hi', 2);
    checkOrthogonal(fn, lo, hi);
  } else {
    const order = typeof wavelet === 'string' ? /^fk(\d+)$/.exec(wavelet)?.[1] : undefined;
    if (order === undefined) {
      const { primal, dual } = lowpassPair(fn, wavelet);
      if (primal.taps.some((v, i) => v !== dual.taps[i])) {
        throw new RangeError(`${fn}: the wavelet must be orthogonal`);
      }
      lo = primal.taps.map((v) => v * Math.SQRT2);
    } else {
      if (!fejerKorovkinLengths.includes(Number(order))) {
        const names = fejerKorovkinLengths.map((v) => `'fk${v}'`).join(', ');
        throw new RangeError(`${fn}: the Fejér-Korovkin wavelets are ${names} (got '${wavelet}')`);
      }
      lo = fejerKorovkinFilter(Number(order));
    }
  }
  hi ??= lo.map((_, k) => (k % 2 === 0 ? 1 : -1) * lo[lo.length - 1 - k]);
  return { g: lo.map((v) => v * Math.SQRT1_2), h: hi.map((v) => v * Math.SQRT1_2) };
}

/** Check that the filters and their shifts by even numbers are orthonormal. */
function checkOrthogonal(fn: string, lo: readonly number[], hi: readonly number[]): void {
  const n = lo.length;
  const product = (p: readonly number[], q: readonly number[], shift: number): number =>
    p.reduce((s, v, i) => s + v * (q[i + shift] ?? 0), 0);
  let fault = n !== hi.length || n % 2 !== 0;
  for (let shift = 0; shift < n && !fault; shift += 2) {
    const unit = shift === 0 ? 1 : 0;
    fault =
      Math.abs(product(lo, lo, shift) - unit) > 1e-6 ||
      Math.abs(product(hi, hi, shift) - unit) > 1e-6 ||
      Math.abs(product(lo, hi, shift)) > 1e-6 ||
      Math.abs(product(hi, lo, shift)) > 1e-6;
  }
  if (fault)
    throw new RangeError(`${fn}: lo and hi must be an orthogonal filter pair of even length`);
}
