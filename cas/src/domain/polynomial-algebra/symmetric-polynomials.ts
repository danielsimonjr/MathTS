/**
 * Elementary symmetric polynomials: `SymmetricPolynomial` and `SymmetricReduction`.
 *
 * @packageDocumentation
 */

import {
  SX_ONE,
  SX_ZERO,
  type Sx,
  sxAdd,
  sxExpand,
  sxMul,
  sxNum,
  sxPow,
  sxSym,
} from '../exact-expression/sx.js';
import { printSx, requireVariable, toSx } from '../exact-expression/sx-text.js';
import {
  normalSparse,
  overField,
  polynomialInput,
  readSparse,
  type SparseTerm,
  sparseTerms,
  variableList,
} from './coefficient-field.js';

/** The exponent vectors of the `k`-th elementary symmetric polynomial in `n` variables. */
function elementaryPowers(k: number, n: number): number[][] {
  if (k === 0) return [new Array<number>(n).fill(0)];
  if (k > n) return [];
  return [
    ...elementaryPowers(k - 1, n - 1).map((p) => [1, ...p]),
    ...elementaryPowers(k, n - 1).map((p) => [0, ...p]),
  ];
}

function elementary(k: number, x: readonly Sx[]): Sx {
  return sxAdd(
    ...elementaryPowers(k, x.length).map((p) =>
      sxMul(...p.map((n, i) => (n === 1 ? x[i] : SX_ONE)))
    )
  );
}

/**
 * The elementary symmetric polynomial of degree `k` in some variables (Wolfram
 * `SymmetricPolynomial`): the sum of all products of `k` different variables.
 *
 * @param k - Degree, an integer of 0 or more; above the number of variables the result is 0
 * @param vars - Variables or expressions, at most 20
 *
 * @example
 * SymmetricPolynomial(2, ['x', 'y', 'z']) // => 'x*y + x*z + y*z'
 */
export function SymmetricPolynomial(k: number, vars: readonly (string | number)[]): string {
  const caller = 'SymmetricPolynomial';
  if (typeof k !== 'number') throw new TypeError(`${caller}: the degree must be a number`);
  if (!Number.isInteger(k) || k < 0) {
    throw new RangeError(`${caller}: the degree must be an integer of 0 or more, got ${k}`);
  }
  if (!Array.isArray(vars)) throw new TypeError(`${caller}: the variables must be a list`);
  if (vars.length > 20) throw new RangeError(`${caller}: more than 20 variables`);
  return printSx(
    elementary(
      k,
      vars.map((v: string | number) => toSx(v, caller, 'a variable'))
    )
  );
}

/**
 * Write a polynomial in elementary symmetric polynomials (Wolfram `SymmetricReduction`).
 *
 * @param f - The polynomial
 * @param vars - Its variables, at most 12; other symbols are parameters
 * @param names - Names for the elementary symmetric polynomials of degree 1, 2, ... in the result;
 *   without them, they are written out
 * @returns `[p, q]` with `f = p + q`, where `p` is symmetric and `q` has no monomial
 *   `x1^a1*x2^a2*...` with `a1 >= a2 >= ...`. So `f` is symmetric exactly when `q` is `'0'`.
 *
 * @example
 * SymmetricReduction('x^2 + y^2', ['x', 'y'], ['s1', 's2']) // => ['s1^2 - 2*s2', '0']
 * SymmetricReduction('x^2 - y^2', ['x', 'y'], ['s1', 's2']) // => ['s1^2 - 2*s2', '-2*y^2']
 */
export function SymmetricReduction(
  f: string | number,
  vars: readonly string[],
  names?: readonly string[]
): [string, string] {
  const caller = 'SymmetricReduction';
  const e = polynomialInput(f, caller);
  const x = variableList(vars, [e], caller);
  const n = x.length;
  if (n === 0) throw new RangeError(`${caller}: the list of variables is empty`);
  if (n > 12) throw new RangeError(`${caller}: more than 12 variables`);
  if (names !== undefined && (!Array.isArray(names) || names.length !== n)) {
    throw new RangeError(`${caller}: give one name for each of the ${n} symmetric polynomials`);
  }
  const symbols = x.map((v) => sxSym(v));
  const s = Array.from({ length: n }, (_, k) =>
    names === undefined
      ? elementary(k + 1, symbols)
      : sxSym(requireVariable(names[k], caller, 'a name'))
  );
  const coefficients = sparseTerms(e, x, caller).map((t) => t.c);
  return overField(coefficients, null, (F) => {
    const multiply = (
      a: ReadonlyArray<SparseTerm<(typeof F)['one']>>,
      b: readonly number[][]
    ): Array<SparseTerm<(typeof F)['one']>> =>
      normalSparse(
        F,
        a.flatMap((t) => b.map((p) => ({ powers: t.powers.map((v, i) => v + p[i]), c: t.c }))),
        'lex'
      );
    let rest = readSparse(F, e, x, 'lex', caller);
    const parts: Sx[] = [];
    for (;;) {
      const head = rest.find((t) => t.powers.every((v, i) => i === 0 || t.powers[i - 1] >= v));
      if (head === undefined) break;
      // The product of e_k^(a_k - a_(k+1)) has the leading monomial of this term.
      const steps = head.powers.map((v, i) => v - (head.powers[i + 1] ?? 0));
      parts.push(sxMul(F.write(head.c), ...steps.map((v, i) => sxPow(s[i], sxNum(v)))));
      let product: Array<SparseTerm<(typeof F)['one']>> = [
        { powers: new Array<number>(n).fill(0), c: F.neg(head.c) },
      ];
      steps.forEach((v, i) => {
        const p = elementaryPowers(i + 1, n);
        for (let k = 0; k < v; k++) product = multiply(product, p);
      });
      rest = normalSparse(F, [...rest, ...product], 'lex');
    }
    const q = sxAdd(
      SX_ZERO,
      ...rest.map((t) =>
        sxExpand(sxMul(F.write(t.c), ...t.powers.map((v, i) => sxPow(symbols[i], sxNum(v)))))
      )
    );
    return [printSx(sxAdd(...parts)), printSx(q)];
  });
}
