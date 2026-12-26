/**
 * Integer factors for polyphase rate converters (`euclidfactors`).
 *
 * @packageDocumentation
 */
import { integerInRange } from '../spectral/spectral-options.js';

/** Factors of {@link euclidfactors}. */
export interface EuclidFactors {
  l0: number;
  m0: number;
}

/**
 * Smallest integers `l0 >= 0` and `m0 > 0` with `l0 l - m0 m = -1`, from the Euclidean algorithm,
 * matching MATLAB `[l0, m0] = euclidfactors(hm)` for a rate converter `hm` with the interpolation
 * factor `l` and the decimation factor `m`. Delays by `l0` and `m0` samples let such a converter run
 * its polyphase branches at the lowest rate.
 *
 * @param l - Interpolation factor
 * @param m - Decimation factor, coprime to `l`
 * @throws RangeError if `l` and `m` have a common factor
 * @example
 * euclidfactors(3, 5); // { l0: 3, m0: 2 }: 3 · 3 - 2 · 5 = -1
 */
export function euclidfactors(l: number, m: number): EuclidFactors {
  const fn = 'euclidfactors';
  const L = BigInt(integerInRange(fn, 'l', l, 1));
  const M = BigInt(integerInRange(fn, 'm', m, 1));
  // r = s l (mod m) throughout
  let [r0, r1, s0, s1] = [M, L % M, 0n, 1n];
  while (r1 !== 0n) {
    const q = r0 / r1;
    [r0, r1, s0, s1] = [r1, r0 - q * r1, s1, s0 - q * s1];
  }
  if (r0 !== 1n) throw new RangeError(`${fn}: l and m must be coprime (common factor ${r0})`);
  const l0 = ((-s0 % M) + M) % M;
  return { l0: Number(l0), m0: Number((l0 * L + 1n) / M) };
}
