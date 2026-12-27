/**
 * Terms, coefficients and degrees of polynomials: `CoefficientRules`, `MonomialList`,
 * `polynomialDegree`, `sym2poly`, `poly2sym` and `Cyclotomic`.
 *
 * @packageDocumentation
 */

import { factorizeBigInt } from '../../../../functions/src/combinatorics/integers.js';
import { bigRatToNumber } from '../../../../functions/src/typed/algebra/expr-ast.js';
import {
  type Sx,
  sxAdd,
  sxExpand,
  sxMul,
  sxNum,
  sxPow,
  sxRational,
} from '../exact-expression/sx.js';
import { evaluateSx, printSx, toSx } from '../exact-expression/sx-text.js';
import {
  monomialOrderOf,
  monomialSx,
  overField,
  primeModulus,
  polynomialInput,
  readSparse,
  sparseTerms,
  univariateCoefficients,
  variableList,
  variableOf,
} from './coefficient-field.js';
import type { MonomialOrderOptions } from './polynomial-division.js';

/** Exponents of the variables and the coefficient of one term. */
export type CoefficientRule = [exponents: number[], coefficient: string];

function termsOf(
  poly: string | number,
  vars: string | readonly string[] | undefined,
  options: MonomialOrderOptions,
  caller: string
): { names: string[]; terms: Array<{ powers: number[]; c: Sx }> } {
  const e = polynomialInput(poly, caller);
  const names = variableList(vars, [e], caller);
  const order = monomialOrderOf(options.monomialOrder, caller, 'lex');
  const coefficients = sparseTerms(e, names, caller).map((t) => t.c);
  const terms = overField(coefficients, primeModulus(options.modulus, caller), (F) =>
    readSparse(F, e, names, order, caller).map((t) => ({ powers: t.powers, c: F.write(t.c) }))
  );
  return { names, terms };
}

/**
 * The exponents and the coefficient of every term of a polynomial (Wolfram `CoefficientRules`).
 *
 * @param poly - The polynomial
 * @param vars - The variables; other symbols go into the coefficients. Default: all symbols, by name
 * @param options - `monomialOrder` (default `'lex'`, largest first) and `modulus`
 *
 * @example
 * CoefficientRules('(x + y)^2', ['x', 'y']) // => [[[2, 0], '1'], [[1, 1], '2'], [[0, 2], '1']]
 */
export function CoefficientRules(
  poly: string | number,
  vars?: string | readonly string[],
  options: MonomialOrderOptions = {}
): CoefficientRule[] {
  return termsOf(poly, vars, options, 'CoefficientRules').terms.map((t) => [
    t.powers,
    printSx(t.c),
  ]);
}

/**
 * The terms of a polynomial, each with its coefficient (Wolfram `MonomialList`).
 *
 * @param poly - The polynomial
 * @param vars - The variables; other symbols go into the coefficients. Default: all symbols, by name
 * @param options - `monomialOrder` (default `'lex'`, largest first) and `modulus`
 *
 * @example
 * MonomialList('(x + y)^2', ['x', 'y']) // => ['x^2', '2*x*y', 'y^2']
 */
export function MonomialList(
  poly: string | number,
  vars?: string | readonly string[],
  options: MonomialOrderOptions = {}
): string[] {
  const { names, terms } = termsOf(poly, vars, options, 'MonomialList');
  return terms.map((t) => printSx(sxMul(t.c, monomialSx(t.powers, names))));
}

/**
 * The degree of a polynomial (MATLAB `polynomialDegree`).
 *
 * @param poly - The polynomial
 * @param vars - One variable, or several for the total degree in them. Default: all symbols
 * @returns The degree; 0 for the zero polynomial, as in MATLAB
 *
 * @example
 * polynomialDegree('x^3 + x*y^4')      // => 5
 * polynomialDegree('x^3 + x*y^4', 'x') // => 3
 */
export function polynomialDegree(poly: string | number, vars?: string | readonly string[]): number {
  const caller = 'polynomialDegree';
  const e = polynomialInput(poly, caller);
  const names = variableList(vars, [e], caller);
  return sparseTerms(e, names, caller).reduce(
    (d, t) =>
      Math.max(
        d,
        t.powers.reduce((a, b) => a + b, 0)
      ),
    0
  );
}

/**
 * The numeric coefficients of a polynomial in one variable, highest degree first (MATLAB
 * `sym2poly`). The inverse is {@link poly2sym}.
 *
 * @throws RangeError when the polynomial has more than one symbol or a coefficient that is not a
 *   real number
 *
 * @example
 * sym2poly('x^3 - 2*x - 5') // => [1, 0, -2, -5]
 */
export function sym2poly(poly: string | number): number[] {
  const caller = 'sym2poly';
  const e = polynomialInput(poly, caller);
  const x = variableOf([e], undefined, caller);
  const c = univariateCoefficients(e, x, caller).map((v) => {
    const r = sxRational(v);
    if (r !== null) return bigRatToNumber(r);
    const n = evaluateSx(v);
    if (n.im !== 0) throw new RangeError(`${caller}: the coefficient ${printSx(v)} is not real`);
    return n.re;
  });
  return c.length === 0 ? [0] : c.reverse();
}

/**
 * The polynomial with a list of coefficients, highest degree first (MATLAB `poly2sym`).
 *
 * @param coefficients - Numbers or expressions
 * @param variable - The variable or an expression that takes its place, default `'x'`
 *
 * @example
 * poly2sym([1, 0, -2, -5])        // => 'x^3 - 2*x - 5'
 * poly2sym(['a', 'b', 0.5], 't')  // => 't^2*a + b*t + 1/2'
 */
export function poly2sym(coefficients: ArrayLike<number | string>, variable = 'x'): string {
  const caller = 'poly2sym';
  if (typeof coefficients !== 'object' || coefficients === null || !('length' in coefficients)) {
    throw new TypeError(`${caller}: the coefficients must be a list`);
  }
  const x = toSx(variable, caller, 'the variable');
  const list = Array.from(coefficients, (c) => toSx(c, caller, 'a coefficient'));
  return printSx(sxAdd(...list.map((c, i) => sxMul(c, sxPow(x, sxNum(list.length - 1 - i))))));
}

/** The coefficients of the `n`-th cyclotomic polynomial, lowest degree first. */
function cyclotomicCoefficients(n: number): bigint[] {
  if (n === 1) return [-1n, 1n];
  const primes = factorizeBigInt('Cyclotomic', BigInt(n)).map(([p]) => Number(p));
  const radical = primes.reduce((a, b) => a * b, 1);
  // For the squarefree radical r: the product of (1 - x^(r/d))^mu(d); then x becomes x^(n/r).
  const degree = primes.reduce((a, p) => a * (p - 1), 1);
  const c = new Array<bigint>(degree + 1).fill(0n);
  c[0] = 1n;
  for (let mask = 0; mask < 1 << primes.length; mask++) {
    const d = primes.reduce((a, p, i) => (mask & (1 << i) ? a * p : a), 1);
    const step = radical / d;
    const odd = primes.filter((_, i) => mask & (1 << i)).length % 2 === 1;
    if (odd) for (let i = step; i <= degree; i++) c[i] += c[i - step];
    else for (let i = degree; i >= step; i--) c[i] -= c[i - step];
  }
  const stretch = n / radical;
  if (stretch === 1) return c;
  const out = new Array<bigint>(degree * stretch + 1).fill(0n);
  c.forEach((v, i) => (out[i * stretch] = v));
  return out;
}

/**
 * The `n`-th cyclotomic polynomial, whose roots are the primitive `n`-th roots of unity (Wolfram
 * `Cyclotomic`).
 *
 * @param n - An integer from 0 to 100000; 0 gives 1
 * @param x - The variable, an expression, or a number
 * @returns The expanded polynomial as text, or its value for a number
 *
 * @example
 * Cyclotomic(6, 'x') // => 'x^2 - x + 1'
 * Cyclotomic(6, 2)   // => 3
 */
export function Cyclotomic(n: number, x: number): number;
export function Cyclotomic(n: number, x?: string): string;
export function Cyclotomic(n: number, x: string | number = 'x'): string | number {
  const caller = 'Cyclotomic';
  if (typeof n !== 'number') throw new TypeError(`${caller}: the index must be a number`);
  if (!Number.isInteger(n) || n < 0 || n > 100000) {
    throw new RangeError(`${caller}: the index must be an integer from 0 to 100000, got ${n}`);
  }
  const c = n === 0 ? [1n] : cyclotomicCoefficients(n);
  if (typeof x === 'number') {
    return c.reduceRight((s, v) => s * x + Number(v), 0);
  }
  const e = toSx(x, caller, 'the variable');
  return printSx(
    sxExpand(sxAdd(...c.flatMap((v, i) => (v === 0n ? [] : [sxMul(sxNum(v), sxPow(e, sxNum(i)))]))))
  );
}
