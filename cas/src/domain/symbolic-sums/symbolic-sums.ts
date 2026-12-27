/**
 * Symbolic sums and products with symbolic or infinite bounds (#1622).
 *
 * @packageDocumentation
 */

import { requireTransformVariable, transformText } from '../integral-transforms/transform-input.js';
import {
  type Kx,
  SX_ONE as ONE,
  containsSym,
  intValue,
  kxAdd as add,
  kxMul as mul,
  kxNum as num,
  kxSub as sub,
  kxSym as sym,
  withSymbols,
} from '../symbolic-kernel/nodes.js';
import { mapChildren, kxExpand, kxSubstitute } from '../symbolic-kernel/ops.js';
import { parseKx, toText } from '../symbolic-kernel/text.js';
import { shortestForm } from '../integral-transforms/pieces.js';
import { linearFactors, productCore } from './product-engine.js';
import { type SumBound, readSumBounds } from './sum-bounds.js';
import { antidifferenceCore, sumCore } from './summation-engine.js';

type Engine = (f: Kx, k: string, a: Kx, b: Kx) => Kx;

function definite(
  caller: string,
  expr: string,
  index: unknown,
  a: SumBound,
  b: SumBound,
  engine: Engine
): string {
  const k = requireTransformVariable(index, caller, 'the index');
  const { from, to, names } = readSumBounds(a, b, k, caller);
  return transformText(caller, expr, { variables: [k], integers: [k, ...names] }, (f) =>
    engine(f, k, from, to)
  );
}

/** The text of a sum with bounds; `caller` names the public function in the errors. */
export function definiteSum(
  caller: string,
  expr: string,
  k: string,
  a: SumBound,
  b: SumBound
): string {
  return definite(caller, expr, k, a, b, sumCore);
}

/** The text of a product with bounds; `caller` names the public function in the errors. */
export function definiteProduct(
  caller: string,
  expr: string,
  k: string,
  a: SumBound,
  b: SumBound
): string {
  return definite(caller, expr, k, a, b, productCore);
}

/**
 * The symbolic sum `sum for k = a to b of f(k)`, as the `symsum` of MATLAB.
 *
 * The rules cover polynomials, powers `r^k`, rational functions (through `harmonicNumber`,
 * `digamma` and `polygamma`), sines, binomials, factorials (by Gosper's algorithm) and the usual
 * infinite series. A sum with numeric bounds and at most 1000 terms is exact. Without bounds, the
 * result is `F(k)` with `F(k + 1) - F(k) = f(k)`. A symbol in a bound is an integer that is not
 * below the other bound, and any other symbol is a positive constant. A power series such as
 * `x^k` over all `k` is given in its region of convergence.
 *
 * @param expr - the summand
 * @param k - the index
 * @param a - the first index: an integer, `-Infinity` or an expression such as `'m'`
 * @param b - the last index: an integer, `Infinity` or an expression such as `'2*n - 1'`
 * @returns the text of the sum; `'Infinity'` for a sum that grows without a bound
 * @throws {NoClosedFormError} when no rule applies, the sum oscillates, or a term is singular
 *
 * @example
 * symsum('k^2', 'k', 1, 'n') // 'n^3/3 + n^2/2 + n/6'
 * symsum('1/k^2', 'k', 1, Infinity) // 'pi^2/6'
 */
export function symsum(expr: string, k: string, a?: SumBound, b?: SumBound): string {
  const caller = 'symsum';
  if (a === undefined && b === undefined) {
    const index = requireTransformVariable(k, caller, 'the index');
    return transformText(caller, expr, { variables: [index], integers: [index] }, (f) =>
      antidifferenceCore(f, index)
    );
  }
  if (a === undefined || b === undefined) throw new TypeError('symsum: give both bounds or none');
  return definiteSum(caller, expr, k, a, b);
}

/**
 * The symbolic product `product for k = a to b of f(k)`, as the `symprod` of MATLAB.
 *
 * A factor is a rational function of `k`, a power `c^g(k)`, `exp(g(k))`, or a constant power of
 * a rational function. The result uses factorials and gamma functions; an infinite product can
 * give sines. A product with numeric bounds and at most 1000 factors is exact. Without bounds,
 * the result is `P(k)` with `P(k + 1)/P(k) = f(k)`.
 *
 * @param expr - the factor
 * @param k - the index
 * @param a - the first index
 * @param b - the last index: an integer, `Infinity` or an expression such as `'n'`
 * @returns the text of the product
 * @throws {NoClosedFormError} when no rule applies or the product does not converge
 *
 * @example
 * symprod('k', 'k', 1, 'n') // 'factorial(n)'
 * symprod('1 - 1/k^2', 'k', 2, Infinity) // '1/2'
 */
export function symprod(expr: string, k: string, a?: SumBound, b?: SumBound): string {
  const caller = 'symprod';
  if (a === undefined && b === undefined) {
    const index = requireTransformVariable(k, caller, 'the index');
    return transformText(caller, expr, { variables: [index], integers: [index] }, (f) => {
      const top = sub(sym(TOP), ONE);
      // The range ends at k - 1. Its first index is above every zero and pole of the factor.
      const start = firstRegular(f, index);
      return kxSubstitute(productCore(f, index, num(start), top), TOP, sym(index));
    });
  }
  if (a === undefined || b === undefined) throw new TypeError('symprod: give both bounds or none');
  return definiteProduct(caller, expr, k, a, b);
}

const TOP = '__top';

function firstRegular(f: Kx, k: string): number {
  let start = 1;
  for (const factor of f.kind === 'mul' ? f.args : [f]) {
    const roots = containsSym(factor, k) ? (linearFactors(factor, k)?.roots ?? []) : [];
    for (const { a } of roots) {
      const at = intValue(a);
      if (at !== null) start = Math.max(start, 1 - at);
    }
  }
  return start;
}

/** The calls that {@link TruncateSum} reads as a sum or a product, and how it joins the terms. */
const SUM_CALLS = /* @__PURE__ */ new Map<string, (...terms: Kx[]) => Kx>([
  ['symsum', add],
  ['Sum', add],
  ['symbolicSum', add],
  ['symprod', mul],
  ['Product', mul],
  ['symbolicProd', mul],
]);

/** The most terms of a truncated sum. */
const MAX_TERMS = 10000;

/**
 * Replace each sum and product in an expression by its first `n` terms.
 *
 * A sum is written as `symsum(f, k, a, b)`, or with the names `Sum` and `symbolicSum`, and a
 * product as `symprod(f, k, a, b)`, or with the names `Product` and `symbolicProd`. A sum with
 * fewer than `n` terms is written out in full. The first index must be finite.
 *
 * @param expr - the expression with the sums and products
 * @param n - the number of terms, an integer from 0 to 10000
 * @returns the text of the expression without them
 * @throws {RangeError} when `n` is out of range or a sum has no finite first index
 *
 * @example
 * TruncateSum('1 + symsum(x^k/k!, k, 0, Infinity)', 3) // 'x^2/2 + x + 2'
 */
export function TruncateSum(expr: string, n: number): string {
  if (typeof n !== 'number')
    throw new TypeError(`TruncateSum: n must be a number, got ${typeof n}`);
  if (!Number.isInteger(n) || n < 0 || n > MAX_TERMS) {
    throw new RangeError(`TruncateSum: n must be an integer from 0 to ${MAX_TERMS}, got ${n}`);
  }
  const indices = new Set<string>();
  const collect = (x: Kx): Kx => {
    if (x.kind === 'num' || x.kind === 'sym') return x;
    if (x.kind === 'fn' && SUM_CALLS.has(x.name)) {
      const k = x.args[1];
      if (x.args.length !== 4 || k.kind !== 'sym') {
        throw new RangeError('TruncateSum: a sum needs the arguments (f, k, a, b)');
      }
      indices.add(k.name);
    }
    return mapChildren(x, collect);
  };
  collect(parseKx(expr, 'TruncateSum'));
  const names = [...indices];
  return withSymbols({ variables: names, integers: names }, () => {
    const write = (x: Kx): Kx => {
      if (x.kind === 'num' || x.kind === 'sym') return x;
      const y = mapChildren(x, write);
      const join = y.kind === 'fn' ? SUM_CALLS.get(y.name) : undefined;
      if (y.kind !== 'fn' || join === undefined) return y;
      const [f, k, a, b] = y.args;
      if (k.kind !== 'sym' || a.key === '(* -1 Infinity)' || a.key === 'Infinity') {
        throw new RangeError('TruncateSum: the first index of a sum must be finite');
      }
      const last = intValue(kxExpand(sub(b, a)));
      const count = last === null ? n : Math.min(n, Math.max(last + 1, 0));
      return join(
        ...Array.from({ length: count }, (_, j) => kxSubstitute(f, k.name, add(a, num(j))))
      );
    };
    return toText(shortestForm(write(parseKx(expr, 'TruncateSum', names))));
  });
}
