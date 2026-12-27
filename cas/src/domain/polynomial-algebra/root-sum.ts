/**
 * Sums over the roots of a polynomial (`RootSum`) and identities in some variables (`SolveAlways`).
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { solveSystem } from '../equation-solving/exact-system.js';
import {
  type Sx,
  sxFreeSymbols,
  sxHas,
  sxIsZeroNum,
  sxNum,
  sxRational,
  sxReplaceSymbol,
} from '../exact-expression/sx.js';
import {
  factorIntegers,
  sxCoefficients,
  sxNumerDenom,
  sxSimplify,
  toPrimitiveIntegers,
} from '../exact-expression/sx-rational.js';
import {
  evaluateSx,
  parseEquationSx,
  printSx,
  requireVariable,
} from '../exact-expression/sx-text.js';
import { Root } from '../../../../functions/src/special/wave-and-other/holonomic-roots.js';
import type { BigRat } from '../../../../functions/src/typed/algebra/expr-ast.js';
import {
  type CoefficientField,
  denseDivide,
  denseExtendedGcd,
  denseMultiply,
  overField,
  polynomialInput,
  sparseTerms,
  symbolsOf,
  univariateCoefficients,
  variableList,
} from './coefficient-field.js';

/** A sum over the roots of a polynomial. */
export interface RootSumResult {
  readonly kind: 'RootSum';
  /** The sum as an exact expression, or null when the summand is not a rational function. */
  readonly exact: string | null;
  /** The numeric value, or null when the sum holds parameters. */
  readonly value: number | Complex | null;
  /** The exact expression, or `RootSum(poly, variable, summand)`. */
  toString(): string;
}

/** `sum r(x_k)` over the roots `x_k` of `f`, for a polynomial `r` with a degree below that of `f`. */
function powerSumTrace<T>(F: CoefficientField<T>, f: readonly T[], r: readonly T[]): T {
  const d = f.length - 1;
  const lead = F.inv(f[d]);
  const monic = f.map((c) => F.mul(c, lead));
  // Newton's identities: p_k + a_(d-1) p_(k-1) + ... + k a_(d-k) = 0.
  const p: T[] = [F.read(sxNum(d))];
  for (let k = 1; k < d; k++) {
    let s = F.mul(F.read(sxNum(k)), monic[d - k]);
    for (let j = 1; j < k; j++) s = F.add(s, F.mul(monic[d - j], p[k - j]));
    p.push(F.neg(s));
  }
  return r.reduce((s, c, k) => F.add(s, F.mul(c, p[k])), F.zero);
}

/**
 * The sum of an expression over all roots of a polynomial, repeated by multiplicity (Wolfram
 * `RootSum`).
 *
 * A rational function of the root gives an exact value, without the roots: it is the trace of a
 * matrix. Other symbols are parameters. Another summand, such as `log(x)`, gives a numeric value and
 * a text that holds the sum.
 *
 * @param poly - The polynomial
 * @param variable - Its variable
 * @param summand - The expression in the same variable
 * @throws RangeError when the summand has a pole at a root
 *
 * @example
 * RootSum('x^3 - x + 1', 'x', '1/(x + 2)').exact   // => '11/5'
 * RootSum('x^2 - 2', 'x', 'exp(x)').value          // => 4.35636711321714..., 2*cosh(sqrt(2))
 */
export function RootSum(
  poly: string | number,
  variable: string,
  summand: string | number
): RootSumResult {
  const caller = 'RootSum';
  const x = requireVariable(variable, caller);
  const f = univariateCoefficients(polynomialInput(poly, caller), x, caller);
  if (f.length === 0) throw new RangeError(`${caller}: the polynomial is zero`);
  const e = polynomialInput(summand, caller, 'the summand');
  const { num, den } = sxNumerDenom(e);
  const [n, d] = [sxCoefficients(num, x), sxCoefficients(den, x)];
  let exact: Sx | null = null;
  if (n !== null && d !== null) {
    exact = overField([...f, ...n, ...d], null, (F) => {
      const [p, top, bottom] = [f, n, d].map((c) => {
        const out = c.map((v) => F.read(v));
        while (out.length > 0 && F.isZero(out[out.length - 1])) out.pop();
        return out;
      });
      const { g, s } = denseExtendedGcd(F, bottom, p);
      if (p.length > 1 && g.length > 1) {
        throw new RangeError(`${caller}: the summand has a pole at a root of the polynomial`);
      }
      return F.write(powerSumTrace(F, p, denseDivide(F, denseMultiply(F, top, s), p).r));
    });
  }
  let value: number | Complex | null = null;
  const names = symbolsOf([e, ...f]).filter((v) => v !== x);
  const rational = f.map(sxRational);
  if (exact !== null && sxFreeSymbols(exact).size === 0) {
    value = evaluateSx(exact).re;
  } else if (names.length === 0 && rational.every((r): r is BigRat => r !== null)) {
    let [re, im, size] = [0, 0, 0];
    for (const { poly: factor, mult } of factorIntegers(toPrimitiveIntegers(rational).ints)) {
      for (let k = 1; k < factor.length; k++) {
        const at = Root(factor.map(Number), k).value;
        const v = evaluateSx(e, { [x]: typeof at === 'number' ? at : { re: at.re, im: at.im } });
        re += mult * v.re;
        im += mult * v.im;
        size += mult * Math.hypot(v.re, v.im);
      }
    }
    value = Math.abs(im) <= 1e-14 * size ? re : new Complex(re, im);
  }
  const text =
    exact === null
      ? `RootSum(${printSx(polynomialInput(poly, caller))}, ${x}, ${printSx(e)})`
      : printSx(exact);
  return Object.freeze({
    kind: 'RootSum' as const,
    exact: exact === null ? null : text,
    value,
    toString: () => text,
  });
}

/**
 * The values of the parameters for which equations hold for all values of some variables (Wolfram
 * `SolveAlways`).
 *
 * @param equations - Equation or list of equations: rational functions of the variables. An
 *   expression without an equality sign is set to zero.
 * @param vars - The variables. Every other symbol is a parameter.
 * @returns One record for each solution, with the parameters as keys. A parameter that is free is
 *   missing. `[]` means that no values exist, `[{}]` that the equations always hold.
 *
 * @example
 * SolveAlways('(a + b)*x + a - 1 = 0', 'x') // => [{ a: '1', b: '-1' }]
 */
export function SolveAlways(
  equations: string | readonly string[],
  vars: string | readonly string[]
): Array<Record<string, string>> {
  const caller = 'SolveAlways';
  const list = typeof equations === 'string' ? [equations] : equations;
  if (!Array.isArray(list)) throw new TypeError(`${caller}: the equations must be text`);
  const read = list.map((v) => parseEquationSx(v, caller));
  const names = variableList(vars, read, caller);
  if (names.length === 0) throw new RangeError(`${caller}: the list of variables is empty`);
  const conditions = read
    .flatMap((e) => sparseTerms(sxNumerDenom(e).num, names, caller).map((t) => t.c))
    .filter((c) => !sxIsZeroNum(c));
  const params = symbolsOf(conditions);
  return solveSystem(conditions, params)
    .filter((s) =>
      // A solution must not make a denominator vanish for all values of the variables.
      read.every((e) => {
        let den = sxNumerDenom(e).den;
        for (const [k, v] of s) if (sxHas(den, k)) den = sxReplaceSymbol(den, k, v);
        return !sxIsZeroNum(sxSimplify(den));
      })
    )
    .map((s) =>
      Object.fromEntries(
        [...s].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([k, v]) => [k, printSx(v)])
      )
    );
}
