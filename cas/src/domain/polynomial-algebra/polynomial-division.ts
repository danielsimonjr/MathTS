/**
 * Division, reduction and greatest common divisors of polynomials: `PolynomialExtendedGCD`,
 * `PolynomialQuotientRemainder`, `PolynomialMod`, `PolynomialReduce`, `PolynomialReduction` and the
 * MATLAB `polynomialReduce`.
 *
 * @packageDocumentation
 */

import { type Sx, sxIsZeroNum } from '../exact-expression/sx.js';
import { printSx } from '../exact-expression/sx-text.js';
import { gcdBig } from '../symbolic-polynomial/exact-mpoly.js';
import type { MonomialOrder } from '../../../../functions/src/typed/polynomial/ideal.js';
import {
  type CoefficientField,
  denseDivide,
  denseExtendedGcd,
  type FieldTask,
  monomialOrderOf,
  overField,
  primeModulus,
  polynomialInput,
  readSparse,
  residueRing,
  sparseDivide,
  sparseTerms,
  type SparseTerm,
  symbolsOf,
  trimDense,
  univariateCoefficients,
  variableList,
  variableOf,
  writeDense,
  writeSparse,
} from './coefficient-field.js';

/** Option of the polynomial functions that work modulo a prime (Wolfram `Modulus`). */
export interface PolynomialModulusOption {
  /** A prime number: work with coefficients in `GF(p)`. */
  modulus?: number | bigint;
}

/** Options of the functions that depend on an order of the monomials. */
export interface MonomialOrderOptions extends PolynomialModulusOption {
  /** Order of the monomials: `'lex'`, `'grlex'` (degree first) or `'grevlex'`. */
  monomialOrder?: MonomialOrder;
}

/** Read two polynomials in one variable over their coefficient field. */
function withPair<R>(
  a: string | number,
  b: string | number,
  variable: string | undefined,
  options: PolynomialModulusOption,
  caller: string,
  use: <T>(F: CoefficientField<T>, a: T[], b: T[], x: string) => R
): R {
  const p = polynomialInput(a, caller, 'the first polynomial');
  const q = polynomialInput(b, caller, 'the second polynomial');
  const x = variableOf([p, q], variable, caller);
  const c = univariateCoefficients(p, x, caller);
  const d = univariateCoefficients(q, x, caller);
  const task: FieldTask<R> = (F) =>
    use(
      F,
      trimDense(
        F,
        c.map((v) => F.read(v))
      ),
      trimDense(
        F,
        d.map((v) => F.read(v))
      ),
      x
    );
  return overField([...c, ...d], primeModulus(options.modulus, caller), task);
}

/**
 * The extended greatest common divisor of two polynomials in one variable (Wolfram
 * `PolynomialExtendedGCD`): `[g, [a, b]]` with `a*p + b*q = g`, where `g` is monic.
 *
 * @param p - First polynomial. Other symbols are parameters: the coefficients are rational
 *   functions in them.
 * @param q - Second polynomial
 * @param variable - The variable; optional when the polynomials hold one symbol
 * @param options - `modulus`: a prime number, for coefficients in `GF(p)`
 *
 * @example
 * PolynomialExtendedGCD('2*x^5 - 2*x', '(x^2 - 1)^2', 'x')
 * // => ['x^2 - 1', ['x/4', '-x^2/2 - 1']]
 */
export function PolynomialExtendedGCD(
  p: string | number,
  q: string | number,
  variable?: string,
  options: PolynomialModulusOption = {}
): [string, [string, string]] {
  return withPair(p, q, variable, options, 'PolynomialExtendedGCD', (F, a, b, x) => {
    const { g, s, t } = denseExtendedGcd(F, a, b);
    const [first, second, third] = [g, s, t].map((c) => printSx(writeDense(F, c, x)));
    return [first, [second, third]];
  });
}

/**
 * Quotient and remainder of two polynomials in one variable (Wolfram
 * `PolynomialQuotientRemainder`): `p = quotient*q + remainder`.
 *
 * @param p - The dividend. Other symbols are parameters.
 * @param q - The divisor
 * @param variable - The variable; optional when the polynomials hold one symbol
 * @param options - `modulus`: a prime number, for coefficients in `GF(p)`
 * @returns `[quotient, remainder]`
 *
 * @example
 * PolynomialQuotientRemainder('x^3', 'x + a', 'x') // => ['-a*x + a^2 + x^2', '-a^3']
 */
export function PolynomialQuotientRemainder(
  p: string | number,
  q: string | number,
  variable?: string,
  options: PolynomialModulusOption = {}
): [string, string] {
  const caller = 'PolynomialQuotientRemainder';
  return withPair(p, q, variable, options, caller, (F, a, b, x) => {
    if (b.length === 0) throw new RangeError(`${caller}: division by the zero polynomial`);
    const { q: quotient, r } = denseDivide(F, a, b);
    return [printSx(writeDense(F, quotient, x)), printSx(writeDense(F, r, x))];
  });
}

/** Divide by a list of polynomials over their coefficient field. */
function reduceBy(
  p: string | number,
  divisors: string | number | readonly (string | number)[],
  vars: string | readonly string[] | undefined,
  options: MonomialOrderOptions,
  fallback: MonomialOrder,
  caller: string
): { quotients: string[]; remainder: string } {
  const e = polynomialInput(p, caller);
  const list = Array.isArray(divisors) ? divisors : [divisors];
  if (list.length === 0) throw new RangeError(`${caller}: the list of divisors is empty`);
  const d = list.map((v: string | number, i) => polynomialInput(v, caller, `divisor ${i + 1}`));
  const names = variableList(vars, [e, ...d], caller);
  const order = monomialOrderOf(options.monomialOrder, caller, fallback);
  const all = [e, ...d];
  const coefficients = all.flatMap((v) => sparseTerms(v, names, caller).map((t) => t.c));
  return overField(coefficients, primeModulus(options.modulus, caller), (F) => {
    const [head, ...rest] = all.map((v) => readSparse(F, v, names, order, caller));
    if (rest.some((v) => v.length === 0)) throw new RangeError(`${caller}: a divisor is zero`);
    const { quotients, remainder } = sparseDivide(F, head, rest, order);
    return {
      quotients: quotients.map((q) => printSx(writeSparse(F, q, names))),
      remainder: printSx(writeSparse(F, remainder, names)),
    };
  });
}

/**
 * Reduce a polynomial modulo a list of polynomials (Wolfram `PolynomialReduce`): the quotients `a_i`
 * and the remainder `b` with `p = a_1*p_1 + a_2*p_2 + ... + b`. No monomial of `b` is divisible by a
 * leading monomial of the `p_i`, so `b` does not depend on the order of the list when the `p_i` are a
 * Groebner basis.
 *
 * @param p - The polynomial
 * @param polys - The divisors
 * @param vars - The variables; other symbols are parameters. Default: all symbols, by name
 * @param options - `monomialOrder` (default `'lex'`) and `modulus`
 *
 * @example
 * PolynomialReduce('x^2 + y^2', ['x - y', 'y + a'], ['x', 'y'])
 * // => [['x + y', '2*y - 2*a'], '2*a^2']
 */
export function PolynomialReduce(
  p: string | number,
  polys: readonly (string | number)[],
  vars?: string | readonly string[],
  options: MonomialOrderOptions = {}
): [string[], string] {
  const { quotients, remainder } = reduceBy(p, polys, vars, options, 'lex', 'PolynomialReduce');
  return [quotients, remainder];
}

/**
 * The remainder of {@link PolynomialReduce} alone (Wolfram `PolynomialReduction`): the reduced form
 * of a polynomial modulo a list of polynomials.
 *
 * @example
 * PolynomialReduction('x^3*y', ['x^2 - y', 'y^2 - 1'], ['x', 'y']) // => 'x'
 */
export function PolynomialReduction(
  p: string | number,
  polys: readonly (string | number)[],
  vars?: string | readonly string[],
  options: MonomialOrderOptions = {}
): string {
  return reduceBy(p, polys, vars, options, 'lex', 'PolynomialReduction').remainder;
}

/** The result of {@link polynomialReduce}. */
export interface PolynomialReduceResult {
  /** The remainder. */
  r: string;
  /** One quotient for each divisor. */
  q: string[];
}

/**
 * Reduce a polynomial by one or several divisors (MATLAB `[r, q] = polynomialReduce(p, d, vars)`):
 * `p = q_1*d_1 + q_2*d_2 + ... + r`.
 *
 * It differs from {@link PolynomialReduce} in the default order of the monomials, which is `'grevlex'`
 * (MATLAB `degreeInverseLexicographic`), and in the shape of the result.
 *
 * @example
 * polynomialReduce('x^2 + y^2', ['x - y', 'x + y'], ['x', 'y']) // => { r: '2*y^2', q: ['x + y', '0'] }
 */
export function polynomialReduce(
  p: string | number,
  d: string | number | readonly (string | number)[],
  vars?: string | readonly string[],
  options: MonomialOrderOptions = {}
): PolynomialReduceResult {
  const { quotients, remainder } = reduceBy(p, d, vars, options, 'grevlex', 'polynomialReduce');
  return { r: remainder, q: quotients };
}

/**
 * Reduce a polynomial modulo an integer, a polynomial, or a list of them (Wolfram
 * `PolynomialMod`).
 *
 * An integer `m` reduces the coefficients to `0 .. m-1`; it need not be prime, but it must be coprime
 * to the denominators. A polynomial `m` is subtracted, times a polynomial, as long as its leading
 * monomial divides a monomial. A polynomial whose leading coefficient holds a symbol never causes a
 * division by that symbol, unlike `PolynomialQuotientRemainder`.
 *
 * @param p - The polynomial; every symbol counts as a variable
 * @param m - Integer, polynomial, or a list of them
 *
 * @example
 * PolynomialMod('3*x^2 + 2*x + 1', 2)  // => 'x^2 + 1'
 * PolynomialMod('x^2', 'a*x + 1')      // => 'x^2'
 * PolynomialMod('x^3 + 1', ['x^2 + 1', 5]) // => '4*x + 1'
 */
export function PolynomialMod(
  p: string | number,
  m: string | number | bigint | readonly (string | number | bigint)[]
): string {
  const caller = 'PolynomialMod';
  const e = polynomialInput(p, caller);
  const list = (Array.isArray(m) ? m : [m]) as readonly (string | number | bigint)[];
  const polys: Sx[] = [];
  let modulus = 0n;
  for (const value of list) {
    const v = polynomialInput(
      typeof value === 'bigint' ? value.toString() : value,
      caller,
      'the modulus'
    );
    if (v.kind !== 'num') polys.push(v);
    else if (v.value.den !== 1n || sxIsZeroNum(v)) {
      throw new RangeError(`${caller}: a numeric modulus must be a nonzero integer`);
    } else {
      const n = v.value.num < 0n ? -v.value.num : v.value.num;
      modulus = gcdBig(modulus, n);
    }
  }
  const names = symbolsOf([e, ...polys]);
  const run = <T>(R: CoefficientField<T>, isUnit?: (c: T) => boolean): string => {
    const [head, ...rest] = [e, ...polys].map((v) => readSparse(R, v, names, 'lex', caller));
    const usable = isUnit && ((t: SparseTerm<T>): boolean => isUnit(t.c));
    const { remainder } = sparseDivide(R, head, rest, 'lex', usable);
    return printSx(writeSparse(R, remainder, names));
  };
  if (modulus !== 0n) {
    return run(residueRing(modulus), (c) => gcdBig(c, modulus) === 1n);
  }
  const coefficients = [e, ...polys].flatMap((v) => sparseTerms(v, names, caller).map((t) => t.c));
  return overField(coefficients, null, (R) => run(R));
}
