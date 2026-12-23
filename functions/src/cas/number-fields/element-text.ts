/**
 * Algebraic numbers as text: a rational number, radicals, or `Root([c0, c1, ...], k)`.
 *
 * @packageDocumentation
 */

import { polynomialRadicals } from '../equation-solving/polynomial-radicals.js';
import { type Sx, sxNum, sxSym } from '../exact-expression/sx.js';
import { evaluateSx } from '../exact-expression/sx-text.js';
import { minimalIntegers, rootObjectAt } from './algebraic-tower.js';
import type { EmbeddedField, FieldElement } from './embedded-field.js';

/** An element of a field as an expression. A `Root` object is a symbol whose name is its text. */
export function elementToSx(
  K: EmbeddedField,
  a: FieldElement,
  caller: string,
  maxRadicalDegree = 2
): Sx {
  const r = K.toRational(a);
  if (r !== null) return sxNum(r.numerator, r.denominator);
  const m = minimalIntegers(K, a);
  const at = K.toNumber(a);
  const binomial = m.slice(1, -1).every((c) => c === 0n);
  if (m.length - 1 <= maxRadicalDegree || binomial) {
    const { roots } = polynomialRadicals(m.map((c) => sxNum(c)));
    let best: { e: Sx; d: number } | null = null;
    for (const { value } of roots) {
      const v = evaluateSx(value);
      const d = Math.hypot(v.re - at.re, v.im - at.im);
      if (best === null || d < best.d) best = { e: value, d };
    }
    if (best !== null) return best.e;
  }
  return sxSym(rootObjectAt(m, at, caller).toString());
}
