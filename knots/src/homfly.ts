import {
  hecke,
  laurent,
  ocneanuTrace,
  type LaurentPolynomial,
  type LaurentTerm,
} from '@danielsimonjr/mathts-algebra';
import { checkWord } from './diagram.js';

// Coefficients of (x - x⁻¹)^n in descending powers.
function* expansion(n: number): Generator<[number, bigint]> {
  let c = 1n;
  for (let k = 0; k <= n; k++) {
    yield [n - 2 * k, c];
    c = (-c * BigInt(n - k)) / BigInt(k + 1);
  }
}

/**
 * HOMFLY-PT polynomial of a braid closure, aP₊ − a⁻¹P₋ = zP₀ and unknot 1.
 * @example homflyPolynomial(2,[1,1,1]).variables // ['a','z']
 */
export function homflyPolynomial(strands: number, word: readonly number[]): LaurentPolynomial {
  checkWord(strands, word);
  const trace = ocneanuTrace(hecke(strands, word));
  const writhe = word.reduce((s, g) => s + Math.sign(g), 0);
  // The trace variables are q and the Markov parameter b. Recover coefficients
  // in z = q − q⁻¹ by triangular elimination of the largest q power.
  const groups = new Map<number, Map<number, bigint>>();
  for (const [[degree, k], c] of trace.terms) {
    if (c.denominator !== 1n || k < 0 || k >= strands) throw new RangeError('Invalid Hecke trace');
    const group = groups.get(k) ?? new Map<number, bigint>();
    group.set(degree, c.numerator);
    groups.set(k, group);
  }
  const result: LaurentTerm[] = [];
  for (const [k, group] of groups) {
    const d = strands - 1 - k;
    for (let e = Math.max(...group.keys()); e >= 0; e--) {
      const c = group.get(e) ?? 0n;
      if (!c) continue;
      for (const [j, v] of expansion(e)) group.set(j, (group.get(j) ?? 0n) - c * v);
      // Substitute b = az/(a − a⁻¹), multiply by a⁻ʷ ((a − a⁻¹)/z)^(strands−1).
      for (const [j, v] of expansion(d)) result.push([[j + k - writhe, e - d], v * c]);
    }
    if ([...group.values()].some((c) => c !== 0n))
      throw new RangeError('Trace is not polynomial in q - q^-1');
  }
  return laurent(['a', 'z'], result);
}

/**
 * Conway polynomial of a braid closure, obtained by setting a=1 in HOMFLY-PT.
 * @example conwayPolynomial(2,[1,1]).terms[0][0] // [1]
 */
export function conwayPolynomial(strands: number, word: readonly number[]): LaurentPolynomial {
  return laurent(
    ['z'],
    homflyPolynomial(strands, word).terms.map(([[, e], c]) => [[e], c] as const)
  );
}

/**
 * Symmetric Alexander normalization using T = t^(1/2) and the substitution z = T − T⁻¹.
 * @example alexanderPolynomial(2,[1,1,1]).terms.map(t=>t[0][0]) // [2,0,-2]
 */
export function alexanderPolynomial(strands: number, word: readonly number[]): LaurentPolynomial {
  const result: LaurentTerm[] = [];
  for (const [[e], c] of conwayPolynomial(strands, word).terms) {
    if (e < 0 || c.denominator !== 1n) throw new RangeError('Invalid Conway polynomial');
    for (const [j, v] of expansion(e)) result.push([[j], v * c.numerator]);
  }
  return laurent(['T'], result);
}
