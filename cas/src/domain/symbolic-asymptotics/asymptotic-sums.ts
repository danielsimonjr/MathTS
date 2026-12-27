/**
 * Asymptotic expansions of sums and products (#1622).
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import {
  requireDistinct,
  requireTransformVariable,
  transformText,
} from '../integral-transforms/transform-input.js';
import { factorialBig } from '../symbolic-kernel/bigint-helpers.js';
import {
  type Kx,
  SX_EULER_GAMMA as EULER_GAMMA,
  SX_HALF as HALF,
  SX_ONE as ONE,
  SX_ZERO as ZERO,
  bernoulliRat,
  containsSym,
  fromRat,
  intValue,
  isZeroNode,
  kxAdd as add,
  kxDiv as div,
  kxExp as exp,
  kxFn as fn,
  kxMul as mul,
  kxNeg as neg,
  kxNum as num,
  kxPowi as powi,
  kxSub as sub,
  kxSym as sym,
} from '../symbolic-kernel/nodes.js';
import { realValue, kxSubstitute } from '../symbolic-kernel/ops.js';
import { kxSimplify } from '../symbolic-kernel/ratio.js';
import { decimalNode, parseKx } from '../symbolic-kernel/text.js';
import { productCore } from '../symbolic-sums/product-engine.js';
import { type SumBound, readSumBounds } from '../symbolic-sums/sum-bounds.js';
import { sumCore } from '../symbolic-sums/summation-engine.js';
import { makeRat, mpolyRatAdd as ratAdd } from '../symbolic-polynomial/exact-mpoly.js';
import {
  type ScaleTerm,
  type Sector,
  expandAtInfinity,
  exponentNode,
  exponentSign,
  ratCompare,
  scaleTermNode,
  sectorsNode,
} from './log-power-series.js';

/** The most powers of an expansion. */
const MAX_ORDER = 20;

const MINUS1 = /* @__PURE__ */ makeRat(-1n);

/** The index at which the constant of an expansion is measured. */
const CONSTANT_AT = 40;

/** Powers below the leading term that the measurement of a constant uses. */
const CONSTANT_ORDER = 14;

/** `integral of n^p log(n)^q`. */
function integrateTerm({ p, q, c }: ScaleTerm): ScaleTerm[] {
  if (q < 0) throw new NoClosedFormError('no rule for a negative power of a logarithm');
  const up = ratAdd(p, makeRat(1n));
  if (up.n === 0n) return [{ p: up, q: q + 1, c: mul(c, num(1n, BigInt(q + 1))) }];
  const out: ScaleTerm[] = [];
  let factor = mul(c, powi(fromRat(up), -1));
  for (let j = q; j >= 0; j--) {
    out.push({ p: up, q: j, c: factor });
    factor = neg(mul(factor, num(j), powi(fromRat(up), -1)));
  }
  return out;
}

const derivativeTerm = ({ p, q, c }: ScaleTerm): ScaleTerm[] => {
  const down = ratAdd(p, MINUS1);
  const out: ScaleTerm[] = p.n === 0n ? [] : [{ p: down, q, c: mul(c, fromRat(p)) }];
  if (q !== 0) out.push({ p: down, q: q - 1, c: mul(c, num(q)) });
  return out;
};

/**
 * The Euler-Maclaurin form of `sum for k <= n of the terms`, without its constant, down to the
 * power `n^(-order)`.
 */
function formalSum(terms: readonly ScaleTerm[], order: number): ScaleTerm[] {
  const out: ScaleTerm[] = [];
  const low = makeRat(BigInt(-order));
  for (const t of terms) {
    out.push(...integrateTerm(t), { ...t, c: mul(HALF, t.c) });
    let derivative = derivativeTerm(t);
    for (let j = 1; derivative.some((d) => ratCompare(d.p, low) >= 0); j++) {
      const b = mul(fromRat(bernoulliRat(2 * j)), num(1n, factorialBig(2 * j)));
      out.push(...derivative.map((d) => ({ ...d, c: mul(d.c, b) })));
      derivative = derivative.flatMap(derivativeTerm).flatMap(derivativeTerm);
    }
  }
  return out.filter((t) => ratCompare(t.p, low) >= 0);
}

/** `sum for k = a to n of k^p` minus its powers of `n`: a zeta value, or null. */
function knownConstant(sector: Sector | undefined, exact: boolean, a: Kx): Kx | null {
  const start = intValue(a);
  if (!exact || start === null || start < 0 || start > 200) return null;
  const out: Kx[] = [];
  for (const { p, q, c } of sector?.terms ?? []) {
    if (q !== 0) return null;
    if (start === 0 && p.n < 0n) return null;
    const power = fromRat(p);
    const value = (k: number): Kx =>
      p.n === 0n ? ONE : kxSubstitute(scaleTermNode({ p, q, c: ONE }, '__k'), '__k', num(k));
    const whole = p.n === -p.d ? EULER_GAMMA : fn('zeta', neg(power));
    const head = Array.from({ length: Math.max(start - 1, 0) }, (_, j) => value(j + 1));
    // The term at 0 is 1 for k^0 and 0 for a higher power.
    const zero = start === 0 && p.n === 0n ? ONE : ZERO;
    out.push(mul(c, add(whole, zero, neg(add(...head)))));
  }
  return add(...out);
}

/** A decimal with 13 digits, so that the text does not show the rounding noise. */
const rounded = (x: number): Kx => decimalNode(Number(x.toPrecision(13)));

/** Measure the constant of an expansion as the sum up to an index minus the expansion there. */
function measuredConstant(term: (k: Kx) => Kx, terms: readonly ScaleTerm[], start: number): number {
  const last = Math.max(CONSTANT_AT, start + CONSTANT_AT);
  let total = 0;
  let lost = 0;
  const put = (value: number): void => {
    const y = value - lost;
    const next = total + y;
    lost = next - total - y;
    total = next;
  };
  for (let k = start; k <= last; k++) {
    const value = realValue(term(num(k)));
    if (value === null || !Number.isFinite(value)) {
      throw new NoClosedFormError(`the term at ${k} is not a finite number`);
    }
    put(value);
  }
  for (const t of formalSum(terms, CONSTANT_ORDER)) {
    const value = realValue(kxSubstitute(scaleTermNode(t, '__n'), '__n', num(last)));
    if (value === null) throw new NoClosedFormError('the constant depends on a parameter');
    put(-value);
  }
  return total;
}

/** `sum for k <= n of g(k)` for a sector with an exponential factor: `g(n) U(n)`. */
function dominantSum(s: Sector, k: string, order: number): Kx {
  const K = sym(k);
  const g = mul(exponentNode(s.E, k), add(...s.terms.map((t) => scaleTermNode(t, k))));
  const back = expandAtInfinity(div(kxSubstitute(g, k, sub(K, ONE)), g), k, order, false);
  if (back.length !== 1 || back[0].E.length > 0) throw new NoClosedFormError('no expansion');
  const w = back[0].terms;
  if (w.some((t) => t.p.d !== 1n || t.q !== 0 || t.p.n > 0n)) {
    throw new NoClosedFormError('no expansion in whole powers');
  }
  // U(n) = 1 + w(n) U(n - 1), solved power by power.
  const first = w.find((t) => t.p.n === 0n)?.c ?? ZERO;
  const ratio = add(...w.map((t) => scaleTermNode(t, k)));
  const pivot = powi(sub(ONE, first), -1);
  let U: Kx = ZERO;
  for (let j = 0; j <= order; j++) {
    const gap = sub(add(ONE, mul(ratio, kxSubstitute(U, k, sub(K, ONE)))), U);
    const rest = expandAtInfinity(gap, k, j, false).flatMap((x) => x.terms);
    const at = rest.find((t) => t.p.n === BigInt(-j) && t.q === 0);
    if (at !== undefined) U = add(U, mul(kxSimplify(mul(at.c, pivot)), powi(K, -j)));
  }
  return mul(g, U);
}

/** An expansion of a sum for a bound that tends to infinity, by the terms of the sum. */
function expandedSum(
  sectors: readonly Sector[],
  term: (k: Kx) => Kx,
  k: string,
  a: Kx,
  b: Kx,
  n: string,
  order: number
): { body: Kx; constant: Kx } {
  const grows = sectors.some((s) => exponentSign(s.E) === 1);
  const plain = sectors.find((s) => s.E.length === 0);
  const terms = plain?.terms ?? [];
  const node = (list: readonly ScaleTerm[], at: Kx): Kx =>
    kxSubstitute(add(...list.map((t) => scaleTermNode(t, k))), k, at);
  const formal = formalSum(terms, order);
  if (containsSym(a, n)) {
    if (sectors.some((s) => s.E.length > 0)) throw new NoClosedFormError('no rule for this tail');
    const lower = neg(node(formal, sub(a, ONE)));
    if (b.key !== 'Infinity') return { body: add(node(formal, b), lower), constant: ZERO };
    if (formal.some((t) => t.p.n > 0n || (t.p.n === 0n && t.q > 0))) {
      throw new NoClosedFormError('the sum does not converge');
    }
    return { body: lower, constant: ZERO };
  }
  if (!containsSym(b, n)) throw new NoClosedFormError(`the bounds do not contain ${n}`);
  const start = intValue(a);
  if (start === null) throw new NoClosedFormError('the first index must be a number');
  if (grows) {
    const large = sectors.filter((s) => exponentSign(s.E) === 1);
    const body = add(...large.map((s) => dominantSum(s, k, order)));
    return { body: kxSubstitute(body, k, b), constant: ZERO };
  }
  const exact = isZeroNode(kxSimplify(sub(term(sym(k)), sectorsNode(sectors, k))));
  const constant =
    (sectors.every((s) => s.E.length === 0) ? knownConstant(plain, exact, a) : null) ??
    rounded(measuredConstant(term, terms, start));
  return { body: node(formal, b), constant };
}

interface Request {
  readonly k: string;
  readonly a: Kx;
  readonly b: Kx;
  readonly n: string;
  readonly order: number;
}

function run(
  caller: string,
  expr: string,
  index: unknown,
  a: SumBound,
  b: SumBound,
  variable: unknown,
  order: unknown,
  body: (f: Kx, request: Request) => Kx
): string {
  const k = requireTransformVariable(index, caller, 'the index');
  const n = requireTransformVariable(variable, caller, 'the large variable');
  requireDistinct([k, n], caller);
  if (typeof order !== 'number') throw new TypeError(`${caller}: order must be a number`);
  if (!Number.isInteger(order) || order < 0 || order > MAX_ORDER) {
    throw new RangeError(`${caller}: order must be an integer from 0 to ${MAX_ORDER}`);
  }
  const { from, to, names } = readSumBounds(a, b, k, caller);
  const integers = [...new Set([k, n, ...names])];
  return transformText(caller, expr, { variables: [k], integers }, (f) =>
    body(f, { k, a: from, b: to, n, order })
  );
}

const finish = (x: Kx, n: string, order: number): Kx => {
  const sectors = expandAtInfinity(x, n, order, false);
  return sectors.length === 0 ? ZERO : sectorsNode(sectors, n);
};

const attempt = <T>(body: () => T): T | null => {
  try {
    return body();
  } catch (error) {
    if (error instanceof NoClosedFormError || error instanceof RangeError) return null;
    throw error;
  }
};

/**
 * The expansion of `sum for k = a to b of f(k)` for a large variable in a bound, down to the
 * power `n^(-order)`.
 *
 * A sum with a closed form is expanded from it. Any other sum of powers, logarithms and roots
 * goes through the Euler-Maclaurin formula: the constant is a zeta value for powers of `k`, and a
 * measured decimal with about 12 correct digits otherwise. A sum whose terms grow exponentially
 * keeps `order` powers after its leading term. The terms that are left out are smaller than the
 * last power by a power of `n`, or exponentially small.
 *
 * @param expr - the summand
 * @param k - the index
 * @param a - the first index: a number or an expression in `n`
 * @param b - the last index: an expression in `n`, or `Infinity`
 * @param n - the variable that tends to infinity
 * @param order - the lowest power is `n^(-order)`, default 4
 * @returns the text of the expansion
 * @throws {NoClosedFormError} when no rule applies
 *
 * @example
 * AsymptoticSum('1/k', 'k', 1, 'n', 'n', 2) // 'eulerGamma + log(n) + 1/(2*n) - 1/(12*n^2)'
 */
export function AsymptoticSum(
  expr: string,
  k: string,
  a: SumBound,
  b: SumBound,
  n: string,
  order = 4
): string {
  return run('AsymptoticSum', expr, k, a, b, n, order, (f, r) => {
    const closed = attempt(() => finish(sumCore(f, r.k, r.a, r.b), r.n, r.order));
    if (closed !== null) return closed;
    if (containsSym(f, r.n)) throw new NoClosedFormError(`the summand contains ${r.n}`);
    const sectors = expandAtInfinity(f, r.k, Math.max(r.order, CONSTANT_ORDER) + 2, true);
    const term = (at: Kx): Kx => kxSubstitute(f, r.k, at);
    const { body, constant } = expandedSum(sectors, term, r.k, r.a, r.b, r.n, r.order);
    return add(constant, finish(body, r.n, r.order));
  });
}

/**
 * The expansion of `product for k = a to b of f(k)` for a large variable in a bound.
 *
 * The factor in front of the series is kept as it is, and the series that follows runs down to
 * the relative power `n^(-order)`. A product of rational factors and exponentials has an exact
 * constant. Any other constant is a decimal with about 12 correct digits.
 *
 * @param expr - the factor
 * @param k - the index
 * @param a - the first index
 * @param b - the last index: an expression in `n`
 * @param n - the variable that tends to infinity
 * @param order - the number of powers after the leading term, default 4
 * @returns the text of the expansion
 * @throws {NoClosedFormError} when no rule applies
 *
 * @example
 * AsymptoticProduct('k', 'k', 1, 'n', 'n', 1) // Stirling's formula
 */
export function AsymptoticProduct(
  expr: string,
  k: string,
  a: SumBound,
  b: SumBound,
  n: string,
  order = 4
): string {
  return run('AsymptoticProduct', expr, k, a, b, n, order, (f, r) => {
    const relative = (x: Kx): Kx => sectorsNode(expandAtInfinity(x, r.n, r.order, true), r.n);
    const closed = attempt(() => relative(productCore(f, r.k, r.a, r.b)));
    if (closed !== null) return closed;
    if (containsSym(f, r.n)) throw new NoClosedFormError(`the factor contains ${r.n}`);
    const log = fn('log', f);
    const sectors = expandAtInfinity(log, r.k, CONSTANT_ORDER + 2, true);
    const term = (at: Kx): Kx => kxSubstitute(log, r.k, at);
    const { body, constant } = expandedSum(sectors, term, r.k, r.a, r.b, r.n, r.order + 2);
    const value = realValue(constant);
    const lead = value === null ? exp(constant) : rounded(Math.exp(value));
    return mul(lead, relative(exp(body)));
  });
}

/**
 * The leading term `c x^p` of an expression at plus infinity, or at minus infinity when `below` is
 * set. Null when the expression is no plain power there or has another symbol.
 */
export function leadingPower(
  expr: string,
  x: string,
  below: boolean
): { coefficient: number; power: number } | null {
  let f: Kx;
  try {
    f = parseKx(expr, 'asymptotic', [x]);
  } catch {
    return null;
  }
  const at = below ? kxSubstitute(f, x, neg(sym(x))) : f;
  const sectors = attempt(() => expandAtInfinity(at, x, 0, true));
  if (sectors === null || sectors.length !== 1 || sectors[0].E.length > 0) return null;
  const [t] = sectors[0].terms;
  const value = realValue(t.c);
  if (t.q !== 0 || value === null) return null;
  // (-x)^p = (-1)^p x^p, for a whole p.
  if (below && t.p.d !== 1n) return null;
  const sign = below && t.p.n % 2n !== 0n ? -1 : 1;
  return { coefficient: sign * value, power: Number(t.p.n) / Number(t.p.d) };
}
