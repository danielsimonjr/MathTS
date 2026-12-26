/** Sparse Laurent polynomials with exact coefficients and a fixed variable order. */
import { Fraction } from '@danielsimonjr/mathts-core';

/** Input term, with exponents in the same order as the variables. */
export type LaurentTerm = readonly [readonly number[], bigint | Fraction];

/** Canonical polynomial in descending lexicographic order. */
export interface LaurentPolynomial {
  readonly variables: readonly string[];
  readonly terms: readonly (readonly [readonly number[], Fraction])[];
}

function comparePowers(a: readonly number[], b: readonly number[]): number {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return b[i] - a[i];
  return 0;
}

/** Combine like powers, omit zeros and copy the input. */
export function laurent(
  variables: readonly string[],
  terms: Iterable<LaurentTerm>
): LaurentPolynomial {
  if (
    !variables.length ||
    new Set(variables).size !== variables.length ||
    variables.some((v) => !/^[a-zA-Z_]\w*$/.test(v))
  )
    throw new RangeError('Expected distinct variable names');
  const collected = new Map<string, readonly [readonly number[], Fraction]>();
  for (const [powers, c] of terms) {
    if (powers.length !== variables.length || !Array.from(powers).every(Number.isSafeInteger))
      throw new RangeError('Expected one safe integer exponent per variable');
    const key = powers.join(',');
    const value = collected.get(key)?.[1].add(new Fraction(c)) ?? new Fraction(c);
    if (value.numerator === 0n) collected.delete(key);
    else collected.set(key, Object.freeze([Object.freeze([...powers]), value] as const));
  }
  const sorted = [...collected.values()].sort(([a], [b]) => comparePowers(a, b));
  return Object.freeze({ variables: Object.freeze([...variables]), terms: Object.freeze(sorted) });
}

function checkRing(a: LaurentPolynomial, b: LaurentPolynomial): void {
  if (a.variables.length !== b.variables.length || a.variables.some((v, i) => v !== b.variables[i]))
    throw new RangeError('Variable order mismatch');
}

/** Sum two polynomials in the same variables. */
export function addLaurent(a: LaurentPolynomial, b: LaurentPolynomial): LaurentPolynomial {
  checkRing(a, b);
  return laurent(a.variables, [...a.terms, ...b.terms]);
}

/** Difference of two polynomials in the same variables. */
export function subtractLaurent(a: LaurentPolynomial, b: LaurentPolynomial): LaurentPolynomial {
  checkRing(a, b);
  return laurent(a.variables, [...a.terms, ...b.terms.map(([p, c]) => [p, c.neg()] as const)]);
}

/** Sparse product with at most one million term pairs. */
export function multiplyLaurent(a: LaurentPolynomial, b: LaurentPolynomial): LaurentPolynomial {
  checkRing(a, b);
  if (a.terms.length * b.terms.length > 1_000_000)
    throw new RangeError('Laurent product limit exceeded');
  function* products(): Generator<LaurentTerm> {
    for (const [p, c] of a.terms)
      for (const [q, d] of b.terms) yield [p.map((x, i) => x + q[i]), c.mul(d)];
  }
  return laurent(a.variables, products());
}

function minima(a: LaurentPolynomial): number[] {
  return a.variables.map((_, i) => a.terms.reduce((m, [p]) => Math.min(m, p[i]), Infinity));
}

/**
 * Divide exactly in the Laurent ring. Select Z to disallow fractional quotients.
 * The lowest power in each variable is additive under multiplication over a domain.
 * This gives a lower bound on every power in the quotient and prevents infinite
 * Laurent series from being mistaken for polynomial quotients.
 */
export function divideLaurentExact(
  a: LaurentPolynomial,
  b: LaurentPolynomial,
  ring: 'Z' | 'Q' = 'Q'
): LaurentPolynomial {
  checkRing(a, b);
  if (!b.terms.length) throw new RangeError('Division by zero polynomial');
  if (ring === 'Z' && [...a.terms, ...b.terms].some(([, c]) => c.denominator !== 1n))
    throw new RangeError('Expected integer coefficients');
  if (!a.terms.length) return a;
  const divisormin = minima(b);
  const lower = minima(a).map((v, i) => BigInt(v) - BigInt(divisormin[i]));
  const [q, d] = b.terms[0];
  let remainder = a;
  const result: LaurentTerm[] = [];
  while (remainder.terms.length) {
    if (result.length >= 10000) throw new RangeError('Laurent division limit exceeded');
    const [p, c] = remainder.terms[0];
    const powers = p.map((v, i) => v - q[i]);
    const coefficient = c.div(d);
    if (
      powers.some((v, i) => BigInt(v) < lower[i]) ||
      (ring === 'Z' && coefficient.denominator !== 1n)
    )
      throw new RangeError('Inexact Laurent quotient');
    const term: LaurentTerm = [powers, coefficient];
    result.push(term);
    remainder = subtractLaurent(remainder, multiplyLaurent(laurent(a.variables, [term]), b));
  }
  return laurent(a.variables, result);
}

/** Substitute exact values in variable order. Negative powers require nonzero values. */
export function evaluateLaurent(
  a: LaurentPolynomial,
  values: readonly (bigint | Fraction)[]
): Fraction {
  if (values.length !== a.variables.length) throw new RangeError('Expected one value per variable');
  const xs = values.map((v) => new Fraction(v));
  let sum = new Fraction(0n);
  for (const [p, c] of a.terms) {
    let value = c;
    for (let i = 0; i < p.length; i++) {
      if (Math.abs(p[i]) > 100000)
        throw new RangeError('Laurent evaluation exponent limit exceeded');
      if (xs[i].numerator === 0n && p[i] < 0) throw new RangeError('Zero to a negative power');
      if (p[i] !== 0) value = value.mul(xs[i].pow(p[i]));
    }
    sum = sum.add(value);
  }
  return sum;
}

/** Print descending powers with explicit multiplication and rational coefficients. */
export function formatLaurent(a: LaurentPolynomial): string {
  return (
    a.terms
      .map(([p, c], index) => {
        const factors: string[] = [];
        p.forEach((e, i) => {
          if (e !== 0) factors.push(a.variables[i] + (e === 1 ? '' : '^' + e));
        });
        const abs = c.abs();
        if (!factors.length || abs.numerator !== abs.denominator) factors.unshift(abs.toFraction());
        return (
          (index ? (c.numerator < 0n ? ' - ' : ' + ') : c.numerator < 0n ? '-' : '') +
          factors.join('*')
        );
      })
      .join('') || '0'
  );
}

function quantumIndex(n: number): void {
  if (!Number.isInteger(n) || n < 0 || n > 32)
    throw new RangeError('Quantum index must be an integer from 0 to 32');
}

/** Symmetric quantum integer q^(n-1) + q^(n-3) + ... + q^(1-n). */
export function quantumInteger(n: number): LaurentPolynomial {
  quantumIndex(n);
  return laurent(
    ['q'],
    Array.from({ length: n }, (_, i) => [[n - 1 - 2 * i], 1n] as const)
  );
}

/** Product of symmetric quantum integers from 1 through n. */
export function quantumFactorial(n: number): LaurentPolynomial {
  quantumIndex(n);
  let result = quantumInteger(1);
  for (let i = 2; i <= n; i++) result = multiplyLaurent(result, quantumInteger(i));
  return result;
}

/** Symmetric quantum binomial coefficient, zero when k exceeds n. */
export function quantumBinomial(n: number, k: number): LaurentPolynomial {
  quantumIndex(n);
  quantumIndex(k);
  if (k > n) return quantumInteger(0);
  return divideLaurentExact(
    quantumFactorial(n),
    multiplyLaurent(quantumFactorial(k), quantumFactorial(n - k)),
    'Z'
  );
}
