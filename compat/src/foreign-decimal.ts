/**
 * Recognizes a foreign decimal.js value. It is a module of its own
 * because both `bignumber.ts` and `mathjs-parity-g02.ts` need it and the second
 * imports the first: with the function in `mathjs-parity-g02.ts`, the two files
 * imported each other at run time.
 */

import { isBigNumber } from '@danielsimonjr/mathts-core';

/**
 * A decimal.js-style BigNumber: the foreign decimal.js shape (`Decimal`
 * constructor with the `d`/`e`/`s` fields). The native brand distinguishes
 * shim-owned values that also expose the Decimal constructor name.
 */
export function isBigNumberLike(x: unknown): boolean {
  if (typeof x !== 'object' || x === null || isBigNumber(x)) return false;
  const b = x as { constructor?: { name?: string }; d?: unknown; s?: unknown };
  return b.constructor?.name === 'Decimal' && Array.isArray(b.d) && typeof b.s === 'number';
}
