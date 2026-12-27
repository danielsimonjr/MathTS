/**
 * Subresultants of two polynomials in one variable whose coefficients are polynomials in other
 * symbols: `Subresultants`, `SubresultantPolynomials` and `SubresultantPolynomialRemainders`.
 *
 * For `p` of degree `m` and `q` of degree `n`, the `j`-th subresultant polynomial has as
 * coefficients the determinants of `m + n - 2j` columns of the Sylvester matrix without `j` rows of
 * each polynomial.
 *
 * @packageDocumentation
 */

import {
  formatMPoly,
  makeMPoly,
  type MPoly,
  mpolyConst,
  mpolyDet,
  mpolyIsZero,
  mpolyVar,
  mpolyMul,
  mpolyAdd,
  mpolyPow,
  mpolyZero,
  RAT_ONE,
  restoreParameters,
} from '../symbolic-polynomial/exact-mpoly.js';
import { extractPairInCommonRing } from '../symbolic-polynomial/poly-extract.js';
import { requireVariable } from '../exact-expression/sx-text.js';
import { polynomialInput, variableOf } from './coefficient-field.js';

interface Pair {
  /** Coefficients, lowest degree first, without trailing zeros. */
  readonly p: MPoly[];
  readonly q: MPoly[];
  readonly params: string[];
  readonly x: string;
  readonly text: (p: MPoly) => string;
}

function readPair(p: unknown, q: unknown, variable: string | undefined, caller: string): Pair {
  const e = polynomialInput(p, caller, 'the first polynomial');
  const f = polynomialInput(q, caller, 'the second polynomial');
  const x =
    variable === undefined
      ? variableOf([e, f], undefined, caller)
      : requireVariable(variable, caller);
  const { pCoeffs, qCoeffs, paramVars, atoms, placeholder } = extractPairInCommonRing(
    String(p),
    String(q),
    x
  );
  const trim = (c: readonly MPoly[]): MPoly[] => {
    let n = c.length;
    while (n > 0 && mpolyIsZero(c[n - 1])) n--;
    return c.slice(0, n);
  };
  const [a, b] = [trim(pCoeffs), trim(qCoeffs)];
  if (a.length === 0 || b.length === 0) {
    throw new RangeError(`${caller}: a polynomial is zero`);
  }
  return {
    p: a,
    q: b,
    params: paramVars,
    x,
    text: (v) => restoreParameters(formatMPoly(v), atoms, placeholder),
  };
}

/**
 * The coefficient of `x^k` in the `j`-th subresultant polynomial of two coefficient lists (lowest
 * degree first, no trailing zeros) over the polynomials in `params`.
 */
export function subresultantCoefficient(
  { p, q, params }: { p: readonly MPoly[]; q: readonly MPoly[]; params: readonly string[] },
  j: number,
  k: number
): MPoly {
  const [m, n] = [p.length - 1, q.length - 1];
  const size = m + n - 2 * j;
  if (size === 0) return mpolyConst(params, RAT_ONE);
  const zero = mpolyZero(params);
  const row = (c: readonly MPoly[], shift: number): MPoly[] =>
    Array.from({ length: size }, (_, col) => {
      const degree = col === size - 1 ? k : m + n - j - 1 - col;
      return c[degree - shift] ?? zero;
    });
  const rows = [
    ...Array.from({ length: n - j }, (_, i) => row(p, n - j - 1 - i)),
    ...Array.from({ length: m - j }, (_, i) => row(q, m - j - 1 - i)),
  ];
  return mpolyDet(rows, params);
}

/** The coefficients of the `j`-th subresultant polynomial, lowest degree first. */
function subresultantPolynomial(pair: Pair, j: number): MPoly[] {
  // Two polynomials of degree j leave no rows: the second polynomial closes the list.
  if (pair.p.length === pair.q.length && j === pair.q.length - 1) return pair.q;
  return Array.from({ length: j + 1 }, (_, k) => subresultantCoefficient(pair, j, k));
}

/** A polynomial in `x` with polynomial coefficients as text. */
function writeIn({ x, params, text }: Pair, c: readonly MPoly[]): string {
  const vars = [x, ...params];
  const lift = (v: MPoly): MPoly =>
    makeMPoly(
      vars,
      v.terms.map((t) => ({ powers: [0, ...t.powers], coeff: t.coeff }))
    );
  const main = mpolyVar(vars, 0);
  return text(
    c.reduce((sum, v, k) => mpolyAdd(sum, mpolyMul(lift(v), mpolyPow(main, k))), mpolyZero(vars))
  );
}

function requireOrder(pair: Pair, caller: string): void {
  if (pair.p.length < pair.q.length) {
    throw new RangeError(`${caller}: the first polynomial must not have the lower degree`);
  }
}

/**
 * The principal subresultant coefficients of two polynomials (Wolfram `Subresultants`).
 *
 * The first `k` elements are zero exactly when the polynomials have `k` common roots, counted with
 * their multiplicity. The first element is the resultant.
 *
 * @param p - First polynomial
 * @param q - Second polynomial
 * @param variable - The variable; other symbols are parameters
 * @returns A list of `min(deg p, deg q) + 1` coefficients
 *
 * @example
 * Subresultants('a*x^2 + b*x + c', '2*a*x + b', 'x') // => ['4*a^2*c - a*b^2', '2*a']
 */
export function Subresultants(p: string | number, q: string | number, variable?: string): string[] {
  const pair = readPair(p, q, variable, 'Subresultants');
  const n = Math.min(pair.p.length, pair.q.length) - 1;
  return Array.from({ length: n + 1 }, (_, j) => pair.text(subresultantCoefficient(pair, j, j)));
}

/**
 * The subresultant polynomials of two polynomials (Wolfram `SubresultantPolynomials`).
 *
 * The element with the index `j` has degree `j` at most and the `j`-th principal subresultant
 * coefficient as its coefficient of `x^j`. The last element is `q` times a power of its leading
 * coefficient.
 *
 * @param p - First polynomial
 * @param q - Second polynomial, with a degree not above that of `p`
 * @param variable - The variable; other symbols are parameters
 * @returns A list of `deg q + 1` polynomials
 *
 * @example
 * SubresultantPolynomials('x^3 - 1', 'x^2 - 1', 'x') // => ['0', 'x - 1', 'x^2 - 1']
 */
export function SubresultantPolynomials(
  p: string | number,
  q: string | number,
  variable?: string
): string[] {
  const pair = readPair(p, q, variable, 'SubresultantPolynomials');
  requireOrder(pair, 'SubresultantPolynomials');
  return pair.q.map((_, j) => writeIn(pair, subresultantPolynomial(pair, j)));
}

/**
 * The subresultant polynomial remainder sequence (Wolfram `SubresultantPolynomialRemainders`): the
 * two polynomials and then nonzero subresultant polynomials of decreasing degree. Each one is, up to
 * a factor without the variable, the remainder of the two elements before it, and the last one is
 * the greatest common divisor in this sense.
 *
 * @param p - First polynomial
 * @param q - Second polynomial, with a degree not above that of `p`
 * @param variable - The variable; other symbols are parameters
 *
 * @example
 * SubresultantPolynomialRemainders('x^3 - 1', 'x^2 - 1', 'x') // => ['x^3 - 1', 'x^2 - 1', 'x - 1']
 */
export function SubresultantPolynomialRemainders(
  p: string | number,
  q: string | number,
  variable?: string
): string[] {
  const pair = readPair(p, q, variable, 'SubresultantPolynomialRemainders');
  requireOrder(pair, 'SubresultantPolynomialRemainders');
  const out = [writeIn(pair, pair.p), writeIn(pair, pair.q)];
  let degree = pair.q.length - 1;
  while (degree > 0) {
    // A gap in the degrees gives the same polynomial, up to a factor, at the top of the gap.
    const next = subresultantPolynomial(pair, degree - 1);
    while (next.length > 0 && mpolyIsZero(next[next.length - 1])) next.pop();
    if (next.length === 0) break;
    out.push(writeIn(pair, next));
    degree = next.length - 1;
  }
  return out;
}
