/**
 * Mathematica-compatible `Convergents`: cumulative rational convergents
 * `p_k / q_k` from a continued fraction partial-quotient list `[a_0, a_1, ...]`
 * or a finite real number `x`.
 *
 * @packageDocumentation
 */

import { Fraction } from '@danielsimonjr/mathts-core';
import { continuedFraction } from '../../../../functions/src/numbertheory/extra.js';

/**
 * Compute the sequence of cumulative rational convergents of a continued
 * fraction.
 *
 * Matches Mathematica `Convergents`:
 * - `Convergents([3, 7, 15, 1])` → `[3/1, 22/7, 333/106, 355/113]` (as exact `Fraction[]`)
 * - `Convergents(Math.PI, 4)` → expands via `continuedFraction(Math.PI, 4)` and
 *   returns its convergents `[3/1, 22/7, 333/106, 355/113]`.
 *
 * Uses exact `BigInt` recurrence:
 * `p_{-2} = 0, p_{-1} = 1, p_k = a_k * p_{k-1} + p_{k-2}`
 * `q_{-2} = 1, q_{-1} = 0, q_k = a_k * q_{k-1} + q_{k-2}`.
 *
 * @param input - Array of integer continued-fraction partial quotients, or a finite number
 * @param maxTerms - Maximum terms when `input` is a real number (default 10)
 * @returns Array of exact `Fraction` convergents
 * @throws TypeError when `input` is neither a number nor an array of integers
 * @throws RangeError when a number is non-finite or partial quotients are invalid
 */
export function Convergents(input: readonly number[] | number, maxTerms = 10): Fraction[] {
  let terms: readonly number[];
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) {
      throw new RangeError(`Convergents: expected a finite number, got ${input}`);
    }
    if (!Number.isInteger(maxTerms) || maxTerms < 1) {
      throw new RangeError(`Convergents: maxTerms must be a positive integer, got ${maxTerms}`);
    }
    terms = continuedFraction(input, maxTerms);
  } else if (Array.isArray(input)) {
    for (let i = 0; i < input.length; i++) {
      const v = input[i];
      if (typeof v !== 'number' || !Number.isFinite(v) || !Number.isInteger(v)) {
        throw new TypeError(
          `Convergents: partial quotient at index ${i} must be a finite integer, got ${String(v)}`
        );
      }
      if (i > 0 && v <= 0) {
        throw new RangeError(
          `Convergents: partial quotient a_${i} must be positive for a simple continued fraction, got ${v}`
        );
      }
    }
    terms = input;
  } else {
    throw new TypeError('Convergents: input must be a finite number or an array of integer terms');
  }

  if (terms.length === 0) return [];

  const result: Fraction[] = [];
  let pPrev2 = 0n;
  let pPrev1 = 1n;
  let qPrev2 = 1n;
  let qPrev1 = 0n;

  for (let i = 0; i < terms.length; i++) {
    const a = BigInt(terms[i]);
    const p = a * pPrev1 + pPrev2;
    const q = a * qPrev1 + qPrev2;
    result.push(new Fraction(p, q));
    pPrev2 = pPrev1;
    pPrev1 = p;
    qPrev2 = qPrev1;
    qPrev1 = q;
  }

  return result;
}
