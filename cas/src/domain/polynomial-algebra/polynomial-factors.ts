/**
 * Factor lists and partial fractions: `FactorSquareFreeList`, `FactorTerms`, `FactorTermsList`,
 * `ApartSquareFree` and `IrreduciblePolynomialQ`.
 *
 * @packageDocumentation
 */

import { factorMultivariateKronecker } from '../../../../functions/src/typed/factorization/kronecker-factor.js';
import { fromAlgebraExpr } from '../../../../functions/src/typed/factorization/multi-poly.js';
import {
  type Sx,
  SX_ONE,
  sxAdd,
  sxDiv,
  sxExpand,
  sxIsZeroNum,
  sxMul,
  sxNum,
  sxPow,
  sxRational,
} from '../exact-expression/sx.js';
import { sxNumerDenom } from '../exact-expression/sx-rational.js';
import { parseSx, printSx } from '../exact-expression/sx-text.js';
import type { ExtensionSpec } from '../number-fields/extension-factor.js';
import {
  absBigInt,
  clearDenominators,
  type ExactRat,
  formatMPoly,
  gcdBig,
  makeMPoly,
  makeRat,
  type MPoly,
  mpolyExactDiv,
  mpolyGcd,
  mpolyIsConst,
  mpolyRatDiv,
  mpolyScale,
  RAT_ONE,
} from '../symbolic-polynomial/exact-mpoly.js';
import {
  FactorList,
  type FactorListEntry,
  type FactorOptions,
} from '../symbolic-polynomial/poly-factor-ext.js';
import {
  type CoefficientField,
  denseAdd,
  denseDerivative,
  denseDivide,
  denseExtendedGcd,
  denseMultiply,
  overField,
  polynomialInput,
  sparseTerms,
  symbolsOf,
  univariateCoefficients,
  variableList,
  variableOf,
  writeDense,
} from './coefficient-field.js';

/** An expression as a polynomial in all of its symbols with rational coefficients. */
function toMPoly(e: Sx, names: readonly string[], caller: string): MPoly {
  return makeMPoly(
    names,
    sparseTerms(e, names, caller).map((t) => {
      const c = sxRational(t.c);
      if (c === null) {
        throw new RangeError(`${caller}: the coefficient ${printSx(t.c)} is not rational`);
      }
      return { powers: t.powers, coeff: makeRat(c.num, c.den) };
    })
  );
}

const ratText = (c: ExactRat): string => (c.d === 1n ? `${c.n}` : `${c.n}/${c.d}`);

/** The rational content with the sign of the leading coefficient, and the primitive part. */
function numericContent(p: MPoly): { content: ExactRat; primitive: MPoly } {
  const { poly, lcmDen } = clearDenominators(p);
  let g = poly.terms.reduce((a, t) => gcdBig(a, absBigInt(t.coeff.n)), 0n);
  if (g === 0n) return { content: makeRat(0n), primitive: p };
  if (poly.terms[0].coeff.n < 0n) g = -g;
  return {
    content: makeRat(g, lcmDen),
    primitive: mpolyScale(poly, mpolyRatDiv(RAT_ONE, makeRat(g))),
  };
}

/** The factor of `p` that does not hold the variables with the given places. */
function contentIn(p: MPoly, main: readonly number[]): MPoly {
  const groups = new Map<string, Array<{ powers: number[]; coeff: ExactRat }>>();
  for (const t of p.terms) {
    const key = main.map((i) => t.powers[i]).join();
    const powers = t.powers.map((n, i) => (main.includes(i) ? 0 : n));
    const list = groups.get(key);
    if (list === undefined) groups.set(key, [{ powers, coeff: t.coeff }]);
    else list.push({ powers, coeff: t.coeff });
  }
  let g: MPoly | null = null;
  for (const terms of groups.values()) {
    const c = makeMPoly(p.vars, terms);
    g = g === null ? c : mpolyGcd(g, c);
    if (mpolyIsConst(g)) break;
  }
  return numericContent(g ?? p).primitive;
}

function divideOut(p: MPoly, d: MPoly): MPoly {
  const q = mpolyExactDiv(p, d);
  if (q === null) throw new RangeError('FactorTermsList: a content does not divide the polynomial');
  return q;
}

/**
 * The factors of a polynomial that do not depend on some variables (Wolfram `FactorTermsList`).
 *
 * @param poly - The polynomial, with rational coefficients
 * @param vars - Variables `x1, x2, ..., xn`, optional
 * @returns Without variables, the overall rational factor and the rest. With variables, the
 *   rational factor, then a factor that holds none of them, then factors that hold `xn` at most,
 *   `x(n-1), xn` at most, and so on. The product is the polynomial.
 *
 * @example
 * FactorTermsList('4*x + 6*y')                        // => ['2', '2*x + 3*y']
 * FactorTermsList('2*a*x*y + 2*a*y + 4*x + 4', 'x')   // => ['2', 'a*y + 2', 'x + 1']
 */
export function FactorTermsList(
  poly: string | number,
  vars?: string | readonly string[]
): string[] {
  const caller = 'FactorTermsList';
  const e = polynomialInput(poly, caller);
  const main = vars === undefined ? [] : variableList(vars, [e], caller);
  const names = [...new Set([...main, ...symbolsOf([e])])];
  const p = toMPoly(e, names, caller);
  const { content, primitive } = numericContent(p);
  const out = [ratText(content)];
  if (content.n === 0n) return main.length === 0 ? ['0', '1'] : ['0', ...main.map(() => '1'), '1'];
  let rest = primitive;
  for (let k = main.length; k >= 1; k--) {
    const own = contentIn(
      rest,
      main.slice(0, k).map((_, i) => i)
    );
    out.push(formatMPoly(own));
    rest = divideOut(rest, own);
  }
  out.push(formatMPoly(rest));
  return out;
}

/** A product of factors, without the factors that are 1. */
function productText(factors: ReadonlyArray<readonly [string, number]>): string {
  const [head, ...rest] = factors;
  const parts = rest
    .filter(([f]) => f !== '1')
    .map(([f, m]) => {
      const atom = /^[A-Za-z_]\w*$/.test(f) ? f : `(${f})`;
      return m === 1 ? atom : `${atom}^${m}`;
    });
  if (parts.length === 0) return head[0];
  if (head[0] === '1') return parts.length === 1 ? stripOne(parts[0]) : parts.join('*');
  return `${head[0] === '-1' ? '-' : `${head[0]}*`}${parts.join('*')}`;
}

/** A single factor needs no parentheses. */
function stripOne(text: string): string {
  return text.startsWith('(') && text.endsWith(')') ? text.slice(1, -1) : text;
}

/**
 * Pull the numeric factor out of a polynomial, or the factors that do not depend on some variables
 * (Wolfram `FactorTerms`). It is the product of {@link FactorTermsList}.
 *
 * @example
 * FactorTerms('4*x + 6*y')                      // => '2*(2*x + 3*y)'
 * FactorTerms('2*a*x*y + 2*a*y + 4*x + 4', 'x') // => '2*(a*y + 2)*(x + 1)'
 */
export function FactorTerms(poly: string | number, vars?: string | readonly string[]): string {
  return productText(FactorTermsList(poly, vars).map((f) => [f, 1] as const));
}

/**
 * The square-free factors of a polynomial with their exponents (Wolfram `FactorSquareFreeList`).
 *
 * @param poly - The polynomial
 * @param options - `modulus`: factor over `GF(p)`; `extension`: factor over a number field
 * @returns The numeric factor first, as `[factor, 1]`, then each square-free factor with its
 *   exponent in ascending order
 *
 * @example
 * FactorSquareFreeList('2*(x + 1)*(x + 2)*(x^2 - 5)^3')
 * // => [['2', 1], ['x^2 + 3*x + 2', 1], ['x^2 - 5', 3]]
 */
export function FactorSquareFreeList(
  poly: string,
  options: Omit<FactorOptions, 'gaussianIntegers'> = {}
): FactorListEntry[] {
  const [constant, ...factors] = FactorList(poly, options);
  const groups = new Map<number, Sx>();
  for (const [f, m] of factors) groups.set(m, sxMul(groups.get(m) ?? SX_ONE, parseSx(f)));
  const reduce = (text: string): string => {
    if (options.modulus === undefined) return text;
    const e = parseSx(text);
    const [x] = symbolsOf([e]);
    return overField([], BigInt(options.modulus), (F) =>
      printSx(
        writeDense(
          F,
          univariateCoefficients(e, x, 'FactorSquareFreeList').map((c) => F.read(c)),
          x
        )
      )
    );
  };
  return [
    constant,
    ...[...groups]
      .sort((a, b) => a[0] - b[0])
      .map(([m, e]): FactorListEntry => [reduce(printSx(sxExpand(e))), m]),
  ];
}

/** The square-free factors of a monic polynomial over a field of characteristic 0 (Yun). */
function squareFreeParts<T>(F: CoefficientField<T>, p: readonly T[]): Array<{ d: T[]; m: number }> {
  const out: Array<{ d: T[]; m: number }> = [];
  const gcd = (a: readonly T[], b: readonly T[]): T[] => denseExtendedGcd(F, a, b).g;
  const minus = F.neg(F.one);
  const slope = denseDerivative(F, p);
  const g = gcd(p, slope);
  let w = denseDivide(F, p, g).q;
  let y = denseDivide(F, slope, g).q;
  for (let m = 1; w.length > 1; m++) {
    const z = denseAdd(F, y, denseDerivative(F, w), minus);
    const d = z.length === 0 ? w : gcd(w, z);
    if (d.length > 1) out.push({ d, m });
    w = denseDivide(F, w, d).q;
    y = denseDivide(F, z, d).q;
  }
  return out;
}

/**
 * Partial fractions with square-free denominators (Wolfram `ApartSquareFree`): the denominators
 * are powers of the square-free factors of the denominator, which are not factored further.
 *
 * @param expr - A rational function
 * @param variable - The variable; optional when the expression holds one symbol. Other symbols are
 *   parameters.
 *
 * @example
 * ApartSquareFree('(x^3 + 1)/((x^2 - 2)^2*x)') // a sum over x, x^2 - 2 and (x^2 - 2)^2
 */
export function ApartSquareFree(expr: string | number, variable?: string): string {
  const caller = 'ApartSquareFree';
  const e = polynomialInput(expr, caller, 'the expression');
  const x = variableOf([e], variable, caller);
  const { num, den } = sxNumerDenom(e);
  const n = univariateCoefficients(num, x, caller);
  const d = univariateCoefficients(den, x, caller);
  return overField([...n, ...d], null, (F) => {
    const top = n.map((c) => F.read(c));
    const bottom = d.map((c) => F.read(c));
    const lead = F.inv(bottom[bottom.length - 1]);
    const monic = bottom.map((c) => F.mul(c, lead));
    const { q, r } = denseDivide(
      F,
      top.map((c) => F.mul(c, lead)),
      monic
    );
    const parts: Sx[] = [writeDense(F, q, x)];
    for (const { d: factor, m } of squareFreeParts(F, monic)) {
      let power = factor;
      for (let k = 1; k < m; k++) power = denseMultiply(F, power, factor);
      const others = denseDivide(F, monic, power).q;
      // r/(power*others): the part over `power` is r*others^-1 mod power.
      const inverse = denseExtendedGcd(F, others, power).s;
      let own = denseDivide(F, denseMultiply(F, r, inverse), power).r;
      // Write the numerator in the base `factor`, and give the factor coefficients without fractions.
      const text = writeDense(F, factor, x);
      const clear = sxNumerDenom(text);
      for (let k = m; k >= 1; k--) {
        const { q: next, r: digit } = denseDivide(F, own, factor);
        if (digit.length > 0) {
          const pieces = sxNumerDenom(sxMul(writeDense(F, digit, x), sxPow(clear.den, sxNum(k))));
          parts.push(sxDiv(sxDiv(pieces.num, pieces.den), sxPow(clear.num, sxNum(k))));
        }
        own = next;
      }
    }
    return printSx(sxAdd(...parts.filter((p) => !sxIsZeroNum(p))));
  });
}

/** Options of {@link IrreduciblePolynomialQ}. */
export interface IrreducibleOptions {
  /** A prime number: test over `GF(p)`. */
  modulus?: number;
  /** Algebraic number(s) to add to the rationals, or `'auto'` for those in the coefficients. */
  extension?: ExtensionSpec;
  /** Test over `Q(i)`. */
  gaussianIntegers?: boolean;
}

/**
 * True for a polynomial that is not a product of two polynomials that are not constant (Wolfram
 * `IrreduciblePolynomialQ`).
 *
 * @param poly - The polynomial. Several variables are supported over the rationals.
 * @param options - The field of the coefficients, the rationals by default
 * @returns False for a constant too
 * @throws RangeError when a polynomial in several variables is too large to be factored
 *
 * @example
 * IrreduciblePolynomialQ('x^4 + 1')                             // => true
 * IrreduciblePolynomialQ('x^4 + 1', { modulus: 5 })             // => false
 * IrreduciblePolynomialQ('x^4 + 1', { extension: 'sqrt(2)' })   // => false
 */
export function IrreduciblePolynomialQ(
  poly: string | number,
  options: IrreducibleOptions = {}
): boolean {
  const caller = 'IrreduciblePolynomialQ';
  const e = polynomialInput(poly, caller);
  const names = symbolsOf([e]);
  const plain =
    options.modulus === undefined &&
    options.extension === undefined &&
    options.gaussianIntegers !== true;
  if (names.length === 0) return false;
  if (names.length > 1) {
    if (!plain) {
      throw new RangeError(`${caller}: polynomials in several variables are tested over Q only`);
    }
    const { primitive } = numericContent(toMPoly(e, names, caller));
    if (primitive.terms.length === 0) return false;
    // Degree 1 in some variable: irreducible exactly when the coefficients have no common factor.
    const linear = names.findIndex((_, i) => primitive.terms.every((t) => t.powers[i] <= 1));
    if (linear >= 0 && mpolyIsConst(contentIn(primitive, [linear]))) return true;
    const p = fromAlgebraExpr(formatMPoly(primitive), names);
    const full = p === null ? null : factorMultivariateKronecker(p);
    if (full === null) throw new RangeError(`${caller}: the polynomial is too large`);
    return full.factors.reduce((s, f) => s + f.mult, 0) === 1;
  }
  const spec = options.gaussianIntegers === true ? 'i' : options.extension;
  const list = FactorList(printSx(e), { modulus: options.modulus, extension: spec });
  return list.slice(1).reduce((s, [, m]) => s + m, 0) === 1;
}
