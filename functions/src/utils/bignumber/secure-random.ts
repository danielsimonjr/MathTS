import { BigNumber } from '@danielsimonjr/mathts-core';

/** Draw a 53-bit fraction in [0, 1) using the platform's cryptographic random source. */
function secureDecimalRandom(): number {
  const source = globalThis.crypto;
  if (typeof source?.getRandomValues !== 'function') {
    throw new Error('[DecimalError] crypto unavailable');
  }
  const [high, low] = source.getRandomValues(new Uint32Array(2));
  return ((high & 0x1fffff) * 0x100000000 + low) / 0x20000000000000;
}

/** Generate a native decimal with the requested source of randomness. */
export function randomBigNumber(places: number, secure: boolean): BigNumber {
  return BigNumber.randomDecimal(places, secure ? secureDecimalRandom : undefined);
}
