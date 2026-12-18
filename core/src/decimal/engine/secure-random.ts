import { BigNumber } from '@danielsimonjr/mathts-core';

/** Resolve the platform's cryptographic random provider or report a Decimal error. */
function decimalCryptoProvider(): Crypto {
  const source = globalThis.crypto;
  if (typeof source?.getRandomValues !== 'function') {
    throw new Error('[DecimalError] crypto unavailable');
  }
  return source;
}

/** Validate that cryptographic randomness is available on the current platform. */
export function validateDecimalCrypto(): void {
  decimalCryptoProvider();
}

/** Draw a 53-bit fraction in [0, 1) using the platform's cryptographic random source. */
function secureDecimalRandom(): number {
  const [high, low] = decimalCryptoProvider().getRandomValues(new Uint32Array(2));
  return ((high & 0x1fffff) * 0x100000000 + low) / 0x20000000000000;
}

/** Generate a native decimal with the requested source of randomness. */
export function randomBigNumber(places: number, secure: boolean): BigNumber {
  return BigNumber.randomDecimal(places, secure ? secureDecimalRandom : undefined);
}
