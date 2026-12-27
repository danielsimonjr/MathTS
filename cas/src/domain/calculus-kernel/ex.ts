/**
 * The exact expression kernel of the calculus layer (#1619).
 *
 * An {@link Ex} is an immutable, canonical expression tree: sums and products are flat and
 * sorted, like terms and like bases are merged, numbers are exact rationals, and `sqrt(u)`,
 * `u/v` and `e^u` have one representation each (`u^(1/2)`, `u*v^(-1)`, `exp(u)`). So two equal
 * polynomials in canonical order have the same {@link Ex.key}, and a coefficient never passes
 * through a float.
 *
 * Every symbol stands for a real number, except the imaginary unit `i`. A rule that needs more
 * (`sqrt(a^2) = a`) asks {@link exIsPositive}, which reads the assumptions store of
 * `assume(...)`.
 *
 * @packageDocumentation
 */
import { assumptionsOf } from '../../../../functions/src/typed/algebra/assumptions-store.js';
import {
  absBigInt,
  gcdBig,
  makeRat,
  mpolyRatAdd,
  mpolyRatMul,
  ratNeg,
  ratPow,
  type ExactRat,
} from '../symbolic-polynomial/exact-mpoly.js';

/** An exact rational number `n / d` in lowest terms, `d > 0`. */
export interface ExNum {
  readonly k: 'num';
  readonly n: bigint;
  readonly d: bigint;
  readonly key: string;
}
/** A symbol: a variable, a parameter, or one of the constants `pi` and `i`. */
export interface ExSym {
  readonly k: 'sym';
  readonly name: string;
  readonly key: string;
}
/** A flat sum or a flat product of two or more operands; a numeric operand comes first. */
export interface ExNary {
  readonly k: 'add' | 'mul';
  readonly args: readonly Ex[];
  readonly key: string;
}
/** A power `base^exp`. */
export interface ExPow {
  readonly k: 'pow';
  readonly base: Ex;
  readonly exp: Ex;
  readonly key: string;
}
/** A function call. */
export interface ExFn {
  readonly k: 'fn';
  readonly name: string;
  readonly args: readonly Ex[];
  readonly key: string;
}
/** A canonical expression. */
export type Ex = ExNum | ExSym | ExNary | ExPow | ExFn;

/** The kernel cannot build a value: a division by zero, or a logarithm of zero. */
export class ExUndefinedError extends Error {}

/** Exact rational expression `n / d`. */
export function exRat(n: bigint | number, d: bigint | number = 1n): ExNum {
  const r = makeRat(BigInt(n), BigInt(d));
  return { k: 'num', n: r.n, d: r.d, key: r.d === 1n ? `${r.n}` : `${r.n}/${r.d}` };
}

/** The number node of an exact rational record. */
function fromRat(r: ExactRat): ExNum {
  return exRat(r.n, r.d);
}

/** The number 0. */
export const EX_ZERO = /* @__PURE__ */ exRat(0);
/** The number 1. */
export const EX_ONE = /* @__PURE__ */ exRat(1);
/** The number -1. */
export const EX_NEG_ONE = /* @__PURE__ */ exRat(-1);
/** The number 2. */
export const EX_TWO = /* @__PURE__ */ exRat(2);
/** The number 1/2. */
export const EX_HALF = /* @__PURE__ */ exRat(1, 2);

/** A symbol node. */
export function exSym(name: string): ExSym {
  return { k: 'sym', name, key: name };
}

/** The constant pi. */
export const EX_PI = /* @__PURE__ */ exSym('pi');
/** The imaginary unit. */
export const EX_I = /* @__PURE__ */ exSym('i');

/** True for the number node of the integer (or rational) `n / d`. */
export function exIs(e: Ex, n: number, d = 1): boolean {
  return e.k === 'num' && e.n === BigInt(n) && e.d === BigInt(d);
}

/** The value of an integer node as a JS number, or null for any other node. */
export function exInt(e: Ex): number | null {
  return e.k === 'num' && e.d === 1n && absBigInt(e.n) <= 9007199254740991n ? Number(e.n) : null;
}

/** True when the symbol `name` occurs in `e`. */
export function exHas(e: Ex, name: string): boolean {
  switch (e.k) {
    case 'num':
      return false;
    case 'sym':
      return e.name === name;
    case 'pow':
      return exHas(e.base, name) || exHas(e.exp, name);
    default:
      return e.args.some((a) => exHas(a, name));
  }
}

/** Calls `visit` on `e` and each of its subexpressions, parents first. */
export function exWalk(e: Ex, visit: (node: Ex) => void): void {
  visit(e);
  if (e.k === 'pow') {
    exWalk(e.base, visit);
    exWalk(e.exp, visit);
  } else if (e.k === 'add' || e.k === 'mul' || e.k === 'fn') {
    for (const a of e.args) exWalk(a, visit);
  }
}

/** The symbols of `e` other than `pi` and `i`, sorted. */
export function exSymbols(e: Ex): string[] {
  const out = new Set<string>();
  exWalk(e, (n) => {
    if (n.k === 'sym' && n.name !== 'pi' && n.name !== 'i') out.add(n.name);
  });
  return [...out].sort();
}

/** The number of nodes of `e`: the size that search limits are measured in. */
export function exSize(e: Ex): number {
  let n = 0;
  exWalk(e, () => n++);
  return n;
}

const byKey = (a: Ex, b: Ex): number => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);

function nary(k: 'add' | 'mul', args: readonly Ex[]): ExNary {
  return { k, args, key: `${k === 'add' ? '+' : '*'}(${args.map((a) => a.key).join(',')})` };
}

/** Split a term into its numeric coefficient and the rest. */
export function exCoeff(e: Ex): [ExNum, Ex] {
  if (e.k === 'num') return [e, EX_ONE];
  if (e.k === 'mul' && e.args[0].k === 'num') {
    const rest = e.args.slice(1);
    return [e.args[0], rest.length === 1 ? rest[0] : nary('mul', rest)];
  }
  return [EX_ONE, e];
}

/** The terms of a sum (a single term for any other node). */
export function exTerms(e: Ex): readonly Ex[] {
  return e.k === 'add' ? e.args : [e];
}

/** The factors of a product (a single factor for any other node). */
export function exFactors(e: Ex): readonly Ex[] {
  return e.k === 'mul' ? e.args : [e];
}

/** The canonical sum of `terms`. */
export function exAdd(...terms: Ex[]): Ex {
  let constant: ExactRat = { n: 0n, d: 1n };
  const coeffs = new Map<string, { c: ExactRat; rest: Ex }>();
  const push = (t: Ex): void => {
    if (t.k === 'add') {
      t.args.forEach(push);
      return;
    }
    if (t.k === 'num') {
      constant = mpolyRatAdd(constant, t);
      return;
    }
    const [c, rest] = exCoeff(t);
    const seen = coeffs.get(rest.key);
    if (seen) seen.c = mpolyRatAdd(seen.c, c);
    else coeffs.set(rest.key, { c, rest });
  };
  terms.forEach(push);
  const out: Ex[] = [];
  for (const { c, rest } of coeffs.values()) {
    if (c.n !== 0n) out.push(c.n === 1n && c.d === 1n ? rest : scaleTerm(c, rest));
  }
  pythagoras(out);
  sortTerms(out);
  if (constant.n !== 0n) out.unshift(fromRat(constant));
  if (out.length === 0) return EX_ZERO;
  if (out.length === 1) return out[0];
  // A Pythagorean merge can leave a constant or a like term behind: one more pass settles it.
  if (out.slice(1).some((t) => t.k === 'num' || t.k === 'add')) return exAdd(...out);
  return nary('add', out);
}

/** Sort by the part without its coefficient: the order must not change with the sign of a term. */
function sortTerms(terms: Ex[]): void {
  const order = terms.map((t) => ({ t, key: exCoeff(t)[1].key }));
  order.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  order.forEach((o, i) => (terms[i] = o.t));
}

/** `c * rest` for a `rest` with no numeric factor. */
function scaleTerm(c: ExactRat, rest: Ex): Ex {
  const cn = fromRat(c);
  return rest.k === 'mul' ? nary('mul', [cn, ...rest.args]) : nary('mul', [cn, rest]);
}

/** Merge `c*r*sin(u)^2 + c*r*cos(u)^2` into `c*r` in place. */
function pythagoras(terms: Ex[]): void {
  for (let i = 0; i < terms.length; i++) {
    const hit = squareOf(terms[i], 'sin');
    if (!hit) continue;
    const partner = exMul(hit.rest, exPow(exFn('cos', hit.arg), EX_TWO)).key;
    const j = terms.findIndex((t, m) => m !== i && t.key === partner);
    if (j < 0) continue;
    terms.splice(Math.max(i, j), 1);
    terms.splice(Math.min(i, j), 1);
    terms.push(hit.rest);
    i = -1;
  }
}

function squareOf(t: Ex, fn: string): { arg: Ex; rest: Ex } | null {
  const factors = exFactors(t);
  for (let i = 0; i < factors.length; i++) {
    const f = factors[i];
    if (f.k === 'pow' && f.base.k === 'fn' && f.base.name === fn && exIs(f.exp, 2)) {
      return { arg: f.base.args[0], rest: exMul(...factors.filter((_, m) => m !== i)) };
    }
  }
  return null;
}

/** The base and the exponent of a factor. */
export function exBaseExp(f: Ex): [Ex, Ex] {
  return f.k === 'pow' ? [f.base, f.exp] : [f, EX_ONE];
}

/** The canonical product of `factors`. */
export function exMul(...factors: Ex[]): Ex {
  let c: ExactRat = { n: 1n, d: 1n };
  const powers = new Map<string, { base: Ex; exp: Ex }>();
  const expArgs: Ex[] = [];
  let again = false;
  const push = (f: Ex): void => {
    if (f.k === 'mul') {
      f.args.forEach(push);
      return;
    }
    if (f.k === 'num') {
      c = mpolyRatMul(c, f);
      return;
    }
    if (f.k === 'fn' && f.name === 'exp') {
      expArgs.push(f.args[0]);
      return;
    }
    const [base, exp] = exBaseExp(f);
    const seen = powers.get(base.key);
    if (seen) {
      seen.exp = exAdd(seen.exp, exp);
      again = true;
    } else powers.set(base.key, { base, exp });
  };
  factors.forEach(push);
  if (c.n === 0n) return EX_ZERO;
  // Surds of one exponent join: 2^(1/2) * 3^(1/2) = 6^(1/2).
  const surds = [...powers.values()].filter(
    (p) => p.base.k === 'num' && p.base.n > 0n && p.exp.k === 'num'
  );
  const byExp = new Map<string, { base: Ex; exp: Ex }[]>();
  for (const s of surds) byExp.set(s.exp.key, [...(byExp.get(s.exp.key) ?? []), s]);
  for (const group of byExp.values()) {
    if (group.length < 2) continue;
    for (const g of group) powers.delete(g.base.key);
    const joined = exPow(exMul(...group.map((g) => g.base)), group[0].exp);
    return exMul(
      fromRat(c),
      joined,
      ...[...powers.values()].map((p) => exPow(p.base, p.exp)),
      ...expArgs.map((a) => exFn('exp', a))
    );
  }
  const out: Ex[] = [];
  for (const p of powers.values()) out.push(again ? exPow(p.base, p.exp) : rawPow(p.base, p.exp));
  if (expArgs.length > 0) {
    const e = expArgs.length === 1 ? exFn('exp', expArgs[0]) : exFn('exp', exAdd(...expArgs));
    out.push(e);
  }
  // Merged powers can give numbers or products (sqrt(2)*sqrt(2) = 2): settle them.
  const settled = out.filter((f) => !(f.k === 'num' && f.n === f.d));
  if (again || expArgs.length > 0) {
    if (settled.some((f) => f.k === 'num' || f.k === 'mul')) return exMul(fromRat(c), ...settled);
  }
  settled.sort(byKey);
  const cn = fromRat(c);
  if (settled.length === 0) return cn;
  const one = c.n === 1n && c.d === 1n;
  if (settled.length === 1) {
    const only = settled[0];
    if (one) return only;
    // A number times a sum distributes, so that x - (x + 1) cancels.
    if (only.k === 'add') return exAdd(...only.args.map((t) => exMul(cn, t)));
    return nary('mul', [cn, only]);
  }
  return nary('mul', one ? settled : [cn, ...settled]);
}

function rawPow(base: Ex, exp: Ex): Ex {
  return exIs(exp, 1) ? base : { k: 'pow', base, exp, key: `^(${base.key},${exp.key})` };
}

/** The largest exponent for which a number is raised exactly. */
const MAX_EXACT_POWER = 4096;
/** Trial division for surds stops at this prime. */
const SURD_PRIME_LIMIT = 10_000n;

/** `n^(p/q)` for `n > 0`, `0 < p/q < 1`, as the exact outside factor and the inside left over. */
function extractSurd(n: bigint, p: bigint, q: bigint): { outside: bigint; inside: bigint } {
  let outside = 1n;
  let inside = 1n;
  let m = n;
  const take = (prime: bigint, count: bigint): void => {
    const e = count * p;
    outside *= prime ** (e / q);
    // The rest stays under the root as prime^(e mod q / q) = (prime^(e mod q / p))^(p/q) when p
    // divides it; otherwise put back the whole power that is not a multiple of q.
    const whole = count - (count % q);
    if (e % q === 0n) return;
    outside /= prime ** (e / q);
    outside *= prime ** ((whole * p) / q);
    inside *= prime ** (count - whole);
  };
  for (let f = 2n; f * f <= m && f <= SURD_PRIME_LIMIT; f += f === 2n ? 1n : 2n) {
    let count = 0n;
    while (m % f === 0n) {
      m /= f;
      count++;
    }
    if (count > 0n) take(f, count);
  }
  if (m > 1n) {
    const root = integerRoot(m, Number(q));
    if (root !== null) take(root, q);
    else take(m, 1n);
  }
  return { outside, inside };
}

/** The exact integer `k`-th root of `n`, or null. */
function integerRoot(n: bigint, k: number): bigint | null {
  const guess = BigInt(Math.round(Math.pow(Number(n), 1 / k)));
  for (let g = guess > 2n ? guess - 2n : 1n; g <= guess + 2n; g++) {
    if (g ** BigInt(k) === n) return g;
  }
  return null;
}

/** `b^e` for numbers. */
function numPow(b: ExNum, e: ExNum): Ex {
  if (e.d === 1n) {
    if (b.n === 0n) {
      if (e.n < 0n) throw new ExUndefinedError('division by zero');
      return e.n === 0n ? EX_ONE : EX_ZERO;
    }
    if (absBigInt(e.n) > BigInt(MAX_EXACT_POWER) && !(absBigInt(b.n) === 1n && b.d === 1n)) {
      return rawPow(b, e);
    }
    if (absBigInt(b.n) === 1n && b.d === 1n) {
      return b.n === 1n || e.n % 2n === 0n ? EX_ONE : EX_NEG_ONE;
    }
    return fromRat(ratPow(b, Number(e.n)));
  }
  if (b.n === 0n) {
    if (e.n < 0n) throw new ExUndefinedError('division by zero');
    return EX_ZERO;
  }
  if (b.n < 0n) {
    if (e.d !== 2n) return rawPow(b, e);
    // (-b)^(k/2) = i^k * b^(k/2)
    return exMul(exPow(EX_I, fromRat({ n: e.n, d: 1n })), numPow(fromRat(ratNeg(b)), e));
  }
  if (b.n === 1n && b.d === 1n) return EX_ONE;
  // b^(w + f), 0 < f < 1; the numerator and the denominator of b go under one integer root.
  const w = e.n >= 0n ? e.n / e.d : -((-e.n + e.d - 1n) / e.d);
  const p = e.n - w * e.d;
  if (absBigInt(w) > BigInt(MAX_EXACT_POWER)) return rawPow(b, e);
  const under = b.n * b.d ** (e.d - 1n);
  let { outside, inside } = extractSurd(under, p, e.d);
  let scale = mpolyRatMul(ratPow(b, Number(w)), makeRat(outside, b.d ** p));
  let q = e.d;
  let r = p;
  // (m^s)^(p/q) with s | q has a smaller root: 4^(1/4) = 2^(1/2).
  for (let s = 2n; s <= q && inside > 1n; s++) {
    if (q % s !== 0n) continue;
    const root = integerRoot(inside, Number(s));
    if (root === null) continue;
    inside = root;
    const g = gcdBig(r * s, q);
    r = (r * s) / g;
    q /= g;
    if (q === 1n || r >= q) return exMul(fromRat(scale), numPow(exRat(inside), exRat(r, q)));
    s = 1n;
  }
  if (inside === 1n) return fromRat(scale);
  scale = makeRat(scale.n, scale.d);
  const surd = rawPow(exRat(inside), exRat(r, q));
  return scale.n === scale.d ? surd : nary('mul', [fromRat(scale), surd]);
}

/** Numeric content of a sum: the gcd of the coefficients, with the sign of the first one. */
export function exContent(e: Ex): ExNum {
  let g = 0n;
  let l = 1n;
  for (const t of exTerms(e)) {
    const [c] = exCoeff(t);
    g = gcdBig(g, c.n);
    l = (l * c.d) / gcdBig(l, c.d);
  }
  return exRat(g === 0n ? 1n : g, l);
}

/** The canonical power `base^exp`. */
export function exPow(base: Ex, exp: Ex): Ex {
  if (exIs(exp, 0)) return EX_ONE;
  if (exIs(exp, 1)) return base;
  if (exIs(base, 1)) return EX_ONE;
  if (base.k === 'num' && exp.k === 'num') return numPow(base, exp);
  if (base.k === 'num' && base.n === 0n) return exIsPositive(exp) ? EX_ZERO : rawPow(base, exp);
  if (base.k === 'fn' && base.name === 'exp' && (exp.k === 'num' || base.args[0].k !== 'num')) {
    return exFn('exp', exMul(base.args[0], exp));
  }
  if (base.k === 'fn' && base.name === 'exp') return exFn('exp', exMul(base.args[0], exp));
  if (exp.k === 'mul' || exp.k === 'fn') {
    // b^(c/log(b)) = e^c and b^(log(u)/log(b)) = u
    const over = exMul(exp, exFn('log', base));
    if (base.k === 'num' && over.k !== 'mul' && exFactors(exp).length > 1 && over.k === 'fn') {
      if (over.name === 'log') return over.args[0];
    }
  }
  const n = exInt(exp);
  if (base.k === 'sym' && base.name === 'i' && n !== null) {
    const r = ((n % 4) + 4) % 4;
    return r === 0 ? EX_ONE : r === 1 ? EX_I : r === 2 ? EX_NEG_ONE : exMul(EX_NEG_ONE, EX_I);
  }
  if (n !== null && n % 2 === 0 && base.k === 'fn' && base.name === 'abs') {
    return exPow(base.args[0], exp);
  }
  if (base.k === 'pow') {
    if (n !== null) return exPow(base.base, exMul(base.exp, exp));
    const inner = exInt(base.exp);
    if (exIsPositive(base.base)) return exPow(base.base, exMul(base.exp, exp));
    if (inner !== null && inner % 2 === 0 && exp.k === 'num') {
      // (x^2)^(1/2) = |x| for a real x
      return exPow(exFn('abs', base.base), exMul(base.exp, exp));
    }
    if (base.exp.k === 'num' && base.exp.d % 2n === 0n && exp.k === 'num') {
      return exPow(base.base, exMul(base.exp, exp));
    }
  }
  if (base.k === 'mul') {
    if (n !== null) return exMul(...base.args.map((f) => exPow(f, exp)));
    const outside: Ex[] = [];
    const inside: Ex[] = [];
    for (const f of base.args) {
      if (f.k === 'num' && f.n < 0n) {
        if (!exIs(f, -1)) outside.push(exPow(exMul(EX_NEG_ONE, f), exp));
        inside.push(EX_NEG_ONE);
      } else if (exIsNonNegative(f)) outside.push(exPow(f, exp));
      else inside.push(f);
    }
    if (outside.length > 0) {
      return exMul(...outside, inside.length === 0 ? EX_ONE : rootOf(exMul(...inside), exp));
    }
  }
  if (base.k === 'add') {
    // (2x + 2)^(-1) = (x + 1)^(-1)/2: one representation for each power of a sum.
    let c = exContent(base);
    if (n !== null && leadingSign(base) < 0) c = exMul(EX_NEG_ONE, c) as ExNum;
    if (!exIs(c, 1)) return exMul(exPow(c, exp), rawPow(exMul(exPow(c, EX_NEG_ONE), base), exp));
  }
  return rawPow(base, exp);
}

function rootOf(base: Ex, exp: Ex): Ex {
  return base.k === 'mul' && !exIs(base.args[0], -1) && base.args.some((f) => exIsNonNegative(f))
    ? exPow(base, exp)
    : base.k === 'mul'
      ? rawPow(base, exp)
      : exPow(base, exp);
}

/** The sign of the coefficient of the first non-numeric term of a sum. */
export function leadingSign(e: Ex): 1 | -1 {
  const t = exTerms(e).find((a) => a.k !== 'num') ?? e;
  return exCoeff(t)[0].n < 0n ? -1 : 1;
}

/** `a - b`. */
export function exSub(a: Ex, b: Ex): Ex {
  return exAdd(a, exMul(EX_NEG_ONE, b));
}
/** `-a`. */
export function exNeg(a: Ex): Ex {
  return exMul(EX_NEG_ONE, a);
}
/** `a / b`. */
export function exDiv(a: Ex, b: Ex): Ex {
  return exMul(a, exPow(b, EX_NEG_ONE));
}
/** `sqrt(a)`. */
export function exSqrt(a: Ex): Ex {
  return exPow(a, EX_HALF);
}
/** `exp(a)`. */
export function exExp(a: Ex): Ex {
  return exFn('exp', a);
}
/** `log(a)`. */
export function exLog(a: Ex): Ex {
  return exFn('log', a);
}

/** The symbols that {@link exAssumingPositive} declares positive for the time of a call. */
let positiveSymbols: ReadonlySet<string> = new Set();

/** Run `f` with the symbols `names` counted as positive, on top of the declared assumptions. */
export function exAssumingPositive<T>(names: readonly string[], f: () => T): T {
  const before = positiveSymbols;
  positiveSymbols = new Set([...before, ...names]);
  try {
    return f();
  } finally {
    positiveSymbols = before;
  }
}

function hasAssumption(name: string, fact: string): boolean {
  return positiveSymbols.has(name) || assumptionsOf(name).has(fact);
}

/** True when `e` is a positive real for every real value of its symbols under the assumptions. */
export function exIsPositive(e: Ex): boolean {
  switch (e.k) {
    case 'num':
      return e.n > 0n;
    case 'sym':
      return e.name === 'pi' || (e.name !== 'i' && hasAssumption(e.name, 'positive'));
    case 'mul':
      return e.args.every(exIsPositive);
    case 'add':
      return e.args.every(exIsNonNegative) && e.args.some(exIsPositive);
    case 'pow':
      return exIsPositive(e.base) && !exHas(e.exp, 'i');
    case 'fn':
      if (e.name === 'exp') return !exHas(e.args[0], 'i');
      if (e.name === 'cosh') return true;
      if (e.name === 'abs') return exIsPositive(e.args[0]) || isNonZero(e.args[0]);
      return e.name === 'gamma' || e.name === 'factorial' ? e.args.every(exIsPositive) : false;
  }
}

function isNonZero(e: Ex): boolean {
  if (e.k === 'num') return e.n !== 0n;
  return e.k === 'sym' && (hasAssumption(e.name, 'nonzero') || exIsPositive(e));
}

/** True when `e` is known to be a non-negative real. */
export function exIsNonNegative(e: Ex): boolean {
  if (exIsPositive(e) || (e.k === 'num' && e.n === 0n)) return true;
  switch (e.k) {
    case 'sym':
      return e.name !== 'i' && hasAssumption(e.name, 'nonnegative');
    case 'mul':
      return e.args.every(exIsNonNegative);
    case 'add':
      return e.args.every(exIsNonNegative);
    case 'pow': {
      const n = exInt(e.exp);
      if (n !== null && n % 2 === 0) return !exHas(e.base, 'i');
      if (e.exp.k === 'num' && e.exp.d % 2n === 0n) return true;
      return exIsNonNegative(e.base);
    }
    case 'fn':
      return e.name === 'abs';
    default:
      return false;
  }
}

/** Odd functions: `f(-u) = -f(u)`. */
const ODD = new Set([
  'sin',
  'tan',
  'sinh',
  'tanh',
  'asin',
  'atan',
  'asinh',
  'atanh',
  'erf',
  'erfi',
  'sinIntegral',
  'sinhIntegral',
  'fresnelC',
  'fresnelS',
  'sign',
]);
/** Even functions: `f(-u) = f(u)`. */
const EVEN = new Set(['cos', 'cosh', 'abs']);
/** Functions that are 0 at 0. */
function isZeroAtZero(name: string): boolean {
  return ODD.has(name) || name === 'abs' || name === 'lambertW';
}

/** `sin(r*pi)` for a rational `r` with a closed form in square roots, or null. */
function sinPi(r: ExactRat): Ex | null {
  const twoD = 2n * r.d;
  let n = ((r.n % twoD) + twoD) % twoD;
  let sign = 1n;
  if (n >= r.d) {
    n -= r.d;
    sign = -1n;
  }
  if (2n * n > r.d) n = r.d - n;
  const v = makeRat(n, r.d);
  const at = `${v.n}/${v.d}`;
  const s = (e: Ex): Ex => (sign < 0n ? exNeg(e) : e);
  switch (at) {
    case '0/1':
      return EX_ZERO;
    case '1/2':
      return s(EX_ONE);
    case '1/6':
      return s(EX_HALF);
    case '1/4':
      return s(exMul(EX_HALF, exSqrt(EX_TWO)));
    case '1/3':
      return s(exMul(EX_HALF, exSqrt(exRat(3))));
    case '1/12':
      return s(exMul(exRat(1, 4), exSub(exSqrt(exRat(6)), exSqrt(EX_TWO))));
    case '5/12':
      return s(exMul(exRat(1, 4), exAdd(exSqrt(exRat(6)), exSqrt(EX_TWO))));
    case '1/5':
      return s(exMul(exRat(1, 4), exSqrt(exSub(exRat(10), exMul(EX_TWO, exSqrt(exRat(5)))))));
    case '2/5':
      return s(exMul(exRat(1, 4), exSqrt(exAdd(exRat(10), exMul(EX_TWO, exSqrt(exRat(5)))))));
    case '1/10':
      return s(exMul(exRat(1, 4), exSub(exSqrt(exRat(5)), EX_ONE)));
    case '3/10':
      return s(exMul(exRat(1, 4), exAdd(exSqrt(exRat(5)), EX_ONE)));
    default:
      return null;
  }
}

/** The coefficient `r` when `e = r*pi`, or null. */
function piMultiple(e: Ex): ExactRat | null {
  if (exIs(e, 0)) return { n: 0n, d: 1n };
  const [c, rest] = exCoeff(e);
  return rest.k === 'sym' && rest.name === 'pi' ? c : null;
}

/** Split `u = v + r*pi` with `r` a multiple of 1/2, to use the shift identities of sin and cos. */
function halfPiShift(u: Ex): { v: Ex; quarter: number } | null {
  if (u.k !== 'add') return null;
  for (const t of u.args) {
    const r = piMultiple(t);
    if (r === null) continue;
    const twice = mpolyRatMul(r, { n: 2n, d: 1n });
    if (twice.d !== 1n) return null;
    return { v: exSub(u, t), quarter: Number(((twice.n % 4n) + 4n) % 4n) };
  }
  return null;
}

/** Values of the inverse trigonometric functions at the usual points, as multiples of pi. */
const INVERSE_VALUES: Record<string, readonly [Ex, bigint, bigint][]> = /* @__PURE__ */ (() => {
  const s2 = exMul(EX_HALF, exSqrt(EX_TWO));
  const s3 = exMul(EX_HALF, exSqrt(exRat(3)));
  return {
    asin: [
      [EX_HALF, 1n, 6n],
      [s2, 1n, 4n],
      [s3, 1n, 3n],
      [EX_ONE, 1n, 2n],
    ],
    atan: [
      [exPow(exRat(3), exRat(-1, 2)), 1n, 6n],
      [EX_ONE, 1n, 4n],
      [exSqrt(exRat(3)), 1n, 3n],
      [exSub(EX_TWO, exSqrt(exRat(3))), 1n, 12n],
      [exAdd(EX_TWO, exSqrt(exRat(3))), 5n, 12n],
      [exSub(exSqrt(EX_TWO), EX_ONE), 1n, 8n],
      [exAdd(exSqrt(EX_TWO), EX_ONE), 3n, 8n],
    ],
    acos: [
      [EX_ZERO, 1n, 2n],
      [EX_HALF, 1n, 3n],
      [s2, 1n, 4n],
      [s3, 1n, 6n],
      [EX_ONE, 0n, 1n],
      [exNeg(EX_HALF), 2n, 3n],
      [exNeg(s2), 3n, 4n],
      [exNeg(s3), 5n, 6n],
      [EX_NEG_ONE, 1n, 1n],
    ],
  };
})();

function rawFn(name: string, args: readonly Ex[]): Ex {
  return { k: 'fn', name, args, key: `${name}[${args.map((a) => a.key).join(',')}]` };
}

/** Functions that the kernel writes with other functions. */
const REWRITES: Record<string, (u: Ex, v?: Ex) => Ex> = {
  ln: (u) => exLog(u),
  sqrt: (u) => exSqrt(u),
  cbrt: (u) => (exIsNonNegative(u) ? exPow(u, exRat(1, 3)) : rawFn('cbrt', [u])),
  square: (u) => exPow(u, EX_TWO),
  cube: (u) => exPow(u, exRat(3)),
  log10: (u) => exDiv(exLog(u), exLog(exRat(10))),
  log2: (u) => exDiv(exLog(u), exLog(EX_TWO)),
  log1p: (u) => exLog(exAdd(EX_ONE, u)),
  expm1: (u) => exSub(exExp(u), EX_ONE),
  sec: (u) => exPow(exFn('cos', u), EX_NEG_ONE),
  csc: (u) => exPow(exFn('sin', u), EX_NEG_ONE),
  cot: (u) => exDiv(exFn('cos', u), exFn('sin', u)),
  sech: (u) => exPow(exFn('cosh', u), EX_NEG_ONE),
  csch: (u) => exPow(exFn('sinh', u), EX_NEG_ONE),
  coth: (u) => exDiv(exFn('cosh', u), exFn('sinh', u)),
  acot: (u) => exFn('atan', exPow(u, EX_NEG_ONE)),
  asec: (u) => exFn('acos', exPow(u, EX_NEG_ONE)),
  acsc: (u) => exFn('asin', exPow(u, EX_NEG_ONE)),
  acoth: (u) => exFn('atanh', exPow(u, EX_NEG_ONE)),
  asech: (u) => exFn('acosh', exPow(u, EX_NEG_ONE)),
  acsch: (u) => exFn('asinh', exPow(u, EX_NEG_ONE)),
  erfc: (u) => exSub(EX_ONE, exFn('erf', u)),
  arcsin: (u) => exFn('asin', u),
  arccos: (u) => exFn('acos', u),
  arctan: (u) => exFn('atan', u),
  pow: (u, v) => exPow(u, v ?? EX_ONE),
  subtract: (u, v) => exSub(u, v ?? EX_ZERO),
  divide: (u, v) => exDiv(u, v ?? EX_ONE),
};

/** Values of special functions at one point: `name(argument key)`. */
const POINT_VALUES: Record<string, () => Ex> = {
  'cos[0]': () => EX_ONE,
  'cosh[0]': () => EX_ONE,
  'exp[0]': () => EX_ONE,
  'log[1]': () => EX_ZERO,
  'factorial[0]': () => EX_ONE,
  'gamma[1/2]': () => exSqrt(EX_PI),
  'zeta[2]': () => exMul(exRat(1, 6), exPow(EX_PI, EX_TWO)),
  'zeta[4]': () => exMul(exRat(1, 90), exPow(EX_PI, exRat(4))),
  'zeta[0]': () => exRat(-1, 2),
  'zeta[-1]': () => exRat(-1, 12),
  'polylog[2,1]': () => exMul(exRat(1, 6), exPow(EX_PI, EX_TWO)),
  'polylog[2,-1]': () => exMul(exRat(-1, 12), exPow(EX_PI, EX_TWO)),
  'polylog[2,0]': () => EX_ZERO,
  'acosh[1]': () => EX_ZERO,
  'ellipticK[0]': () => exMul(EX_HALF, EX_PI),
  'ellipticE[0]': () => exMul(EX_HALF, EX_PI),
};

/** The canonical call `name(args...)`. */
export function exFn(name: string, ...args: Ex[]): Ex {
  const u = args[0];
  if (name === 'log' && args.length === 2) return exDiv(exLog(u), exLog(args[1]));
  if (name === 'add') return exAdd(...args);
  if (name === 'multiply') return exMul(...args);
  if (name === 'besselJ' && args.length === 2 && exIs(args[1], 0) && exInt(u) !== null) {
    return exIs(u, 0) ? EX_ONE : EX_ZERO;
  }
  const rewrite = Object.hasOwn(REWRITES, name) ? REWRITES[name] : undefined;
  if (rewrite && args.length >= 1 && args.length <= 2) return rewrite(u, args[1]);
  const at = `${name}[${args.map((a) => a.key).join(',')}]`;
  if (Object.hasOwn(POINT_VALUES, at)) return POINT_VALUES[at]();
  if (args.length !== 1) return rawFn(name, args);

  if (exIs(u, 0) && isZeroAtZero(name)) return EX_ZERO;
  if ((ODD.has(name) || EVEN.has(name)) && (exCoeff(u)[0].n < 0n || negativeSum(u))) {
    const flipped = exFn(name, exNeg(u));
    return ODD.has(name) ? exNeg(flipped) : flipped;
  }
  if (EVEN.has(name) && u.k === 'fn' && u.name === 'abs') return exFn(name, u.args[0]);
  if (name === 'exp') return expOf(u);
  if (name === 'log') return logOf(u);
  if (name === 'abs') return absOf(u);
  if (name === 'sign') {
    if (exIsPositive(u)) return EX_ONE;
    if (u.k === 'num') return exRat(u.n > 0n ? 1 : -1);
  }
  if (name === 'sin' || name === 'cos' || name === 'tan') {
    const r = piMultiple(u);
    if (r !== null) {
      const s = sinPi(r);
      const c = sinPi(mpolyRatAdd(r, { n: 1n, d: 2n }));
      if (s !== null && c !== null) {
        if (name === 'sin') return s;
        if (name === 'cos') return c;
        if (exIs(c, 0)) throw new ExUndefinedError('tan at a pole');
        return exRadicalSimplify(exDiv(s, c));
      }
    }
    const shift = halfPiShift(u);
    if (shift) {
      const { v, quarter } = shift;
      if (name === 'tan') {
        return quarter % 2 === 0 ? exFn('tan', v) : exNeg(exDiv(exFn('cos', v), exFn('sin', v)));
      }
      const q = name === 'sin' ? quarter : (quarter + 1) % 4;
      const f = exFn(q % 2 === 0 ? 'sin' : 'cos', v);
      return q < 2 ? f : exNeg(f);
    }
    if (u.k === 'fn') {
      const inner = inverseTrig(name, u);
      if (inner) return inner;
    }
  }
  if (name === 'sinh' && u.k === 'fn' && u.name === 'asinh') return u.args[0];
  if (name === 'cosh' && u.k === 'fn' && u.name === 'acosh') return u.args[0];
  if (Object.hasOwn(INVERSE_VALUES, name)) {
    const hit = INVERSE_VALUES[name].find(([v]) => v.key === u.key);
    if (hit) return exMul(exRat(hit[1], hit[2]), EX_PI);
  }
  const n = exInt(u);
  if ((name === 'factorial' || name === 'gamma') && n !== null && n >= 0 && n <= 170) {
    const top = name === 'gamma' ? n - 1 : n;
    if (top < 0) throw new ExUndefinedError('gamma at a pole');
    let f = 1n;
    for (let i = 2n; i <= BigInt(top); i++) f *= i;
    return exRat(f);
  }
  if (name === 'gamma' && u.k === 'num' && u.d === 2n && absBigInt(u.n) < 200n) {
    // gamma(z) = (z - 1)*gamma(z - 1), down or up to gamma(1/2) = sqrt(pi)
    return u.n > 1n
      ? exMul(exRat(u.n - 2n, 2n), exFn('gamma', exRat(u.n - 2n, 2n)))
      : exDiv(exFn('gamma', exRat(u.n + 2n, 2n)), u);
  }
  if ((name === 'floor' || name === 'ceil') && u.k === 'num') {
    const q = u.n / u.d;
    const floor = u.n < 0n && u.d !== 1n ? q - 1n : q;
    return exRat(name === 'floor' || u.d === 1n ? floor : floor + 1n);
  }
  return rawFn(name, args);
}

function negativeSum(u: Ex): boolean {
  return u.k === 'add' && leadingSign(u) < 0;
}

/** While true, `exp(a*log(b))` becomes `b^a` for a numeric `a` only. */
let rawPowers = false;

/**
 * Run `f` with `exp(a*log(b))` kept as an exponential for each `a` that is not a number. The
 * limit engine compares growth rates of exponentials, so it must not see them as powers.
 */
export function exWithRawPowers<T>(f: () => T): T {
  const before = rawPowers;
  rawPowers = true;
  try {
    return f();
  } finally {
    rawPowers = before;
  }
}

function expOf(u: Ex): Ex {
  // exp(c*log(v) + w) = v^c * exp(w)
  if (u.k === 'num' || u.k === 'sym') return rawFn('exp', [u]);
  const powers: Ex[] = [];
  const rest: Ex[] = [];
  for (const t of exTerms(u)) {
    const logs = exFactors(t).filter((f) => f.k === 'fn' && f.name === 'log');
    const others = exFactors(t).filter((f) => f !== logs[0]);
    const constant = others.every((f) => f.k === 'num');
    if (logs.length === 1 && logs[0].k === 'fn' && (constant || !rawPowers)) {
      powers.push(exPow(logs[0].args[0], exMul(...others)));
    } else rest.push(t);
  }
  if (exHas(u, 'i')) {
    // exp(i*r*pi) at a value with a closed form
    const im = exDiv(u, EX_I);
    const r = piMultiple(im);
    if (r !== null) {
      const s = sinPi(r);
      const c = sinPi(mpolyRatAdd(r, { n: 1n, d: 2n }));
      if (s && c) return exAdd(c, exMul(EX_I, s));
    }
  }
  if (powers.length === 0) return rawFn('exp', [u]);
  return exMul(...powers, rest.length === 0 ? EX_ONE : expOf(exAdd(...rest)));
}

function logOf(u: Ex): Ex {
  if (exIs(u, 0)) throw new ExUndefinedError('log(0)');
  if (u.k === 'fn' && u.name === 'exp') return u.args[0];
  if (u.k === 'num' && u.n > 0n) {
    if (u.n === 1n) return exNeg(logOf(exRat(u.d)));
    if (u.d === 1n) {
      const power = perfectPower(u.n);
      if (power) return exMul(exRat(power.k), rawFn('log', [exRat(power.b)]));
      return rawFn('log', [u]);
    }
    return exSub(logOf(exRat(u.n)), logOf(exRat(u.d)));
  }
  if (u.k === 'pow' && u.exp.k !== 'num' && exIsPositive(u.base)) {
    return exMul(u.exp, exLog(u.base));
  }
  if (u.k === 'pow' && u.exp.k === 'num' && (exIsPositive(u.base) || u.exp.d % 2n === 0n)) {
    return exMul(u.exp, exLog(u.base));
  }
  if (u.k === 'mul') {
    const positive = u.args.filter((f) => exIsPositive(f));
    const others = u.args.filter((f) => !exIsPositive(f));
    if (positive.length > 0 && (others.length === 0 || positive.some((p) => p.k !== 'num'))) {
      return exAdd(
        ...positive.map((f) => exLog(f)),
        others.length === 0 ? EX_ZERO : exLog(exMul(...others))
      );
    }
  }
  return rawFn('log', [u]);
}

/** `n = b^k` with the largest `k > 1`, or null. */
function perfectPower(n: bigint): { b: bigint; k: number } | null {
  if (n < 4n || n > 1n << 200n) return null;
  for (let k = n.toString(2).length; k >= 2; k--) {
    const b = integerRoot(n, k);
    if (b !== null && b > 1n) return { b, k };
  }
  return null;
}

function absOf(u: Ex): Ex {
  if (u.k === 'num') return exRat(absBigInt(u.n), u.d);
  if (exIsNonNegative(u)) return u;
  if (u.k === 'fn' && u.name === 'abs') return u;
  if (u.k === 'mul') return exMul(...u.args.map((f) => exFn('abs', f)));
  if (u.k === 'pow' && exInt(u.exp) !== null) return exPow(exFn('abs', u.base), u.exp);
  if (exSymbols(u).length === 0) {
    const v = roughValue(u);
    if (v !== null && Math.abs(v) > 1e-9) return v > 0 ? u : exNeg(u);
  }
  return rawFn('abs', [u]);
}

/** A double value of a constant of numbers, `pi`, powers and logarithms (enough for a sign). */
function roughValue(e: Ex): number | null {
  switch (e.k) {
    case 'num':
      return Number(e.n) / Number(e.d);
    case 'sym':
      return e.name === 'pi' ? Math.PI : null;
    case 'add':
    case 'mul': {
      let acc = e.k === 'add' ? 0 : 1;
      for (const a of e.args) {
        const v = roughValue(a);
        if (v === null) return null;
        acc = e.k === 'add' ? acc + v : acc * v;
      }
      return acc;
    }
    case 'pow': {
      const b = roughValue(e.base);
      const p = roughValue(e.exp);
      const v = b === null || p === null ? NaN : Math.pow(b, p);
      return Number.isFinite(v) ? v : null;
    }
    case 'fn': {
      const fns: Record<string, (x: number) => number> = {
        exp: Math.exp,
        log: Math.log,
        sin: Math.sin,
        cos: Math.cos,
        tan: Math.tan,
        atan: Math.atan,
      };
      const f = e.args.length === 1 ? fns[e.name] : undefined;
      const x = f ? roughValue(e.args[0]) : null;
      const v = f && x !== null ? f(x) : NaN;
      return Number.isFinite(v) ? v : null;
    }
  }
}

/** `sin(atan(u))` and its relatives. */
function inverseTrig(name: string, inner: ExFn): Ex | null {
  const v = inner.args[0];
  if (inner.args.length !== 1) return null;
  const one = (sign: 1 | -1): Ex => exAdd(EX_ONE, exMul(exRat(sign), exPow(v, EX_TWO)));
  if (inner.name === 'a' + name) return v;
  if (inner.name === 'atan') {
    return name === 'sin' ? exMul(v, exPow(one(1), exRat(-1, 2))) : exPow(one(1), exRat(-1, 2));
  }
  if (inner.name === 'asin') {
    return name === 'cos' ? exSqrt(one(-1)) : exMul(v, exPow(one(-1), exRat(-1, 2)));
  }
  if (inner.name === 'acos') {
    return name === 'sin' ? exSqrt(one(-1)) : exDiv(exSqrt(one(-1)), v);
  }
  return null;
}

/** Rationalise a constant quotient `n/(a + b*sqrt(c))` that appears in trigonometric values. */
export function exRadicalSimplify(e: Ex): Ex {
  if (e.k === 'add') return exAdd(...e.args.map(exRadicalSimplify));
  if (e.k !== 'mul' && e.k !== 'pow') return e;
  for (const f of exFactors(e)) {
    if (f.k !== 'pow' || !exIs(f.exp, -1) || f.base.k !== 'add' || f.base.args.length !== 2)
      continue;
    const [a, b] = f.base.args;
    const isSurd = (t: Ex): boolean => {
      const r = exCoeff(t)[1];
      return exIs(r, 1) || (r.k === 'pow' && r.base.k === 'num' && exIs(r.exp, 1, 2));
    };
    if (!isSurd(a) || !isSurd(b)) continue;
    const conjugate = exSub(a, b);
    const norm = exSub(exPow(a, EX_TWO), exPow(b, EX_TWO));
    if (norm.k !== 'num' || norm.n === 0n) continue;
    const top = exMul(...exFactors(e).filter((g) => g !== f), conjugate);
    return exMul(exPow(norm, EX_NEG_ONE), exExpandProduct(top));
  }
  return e;
}

/** Multiply out the products of sums of `e` (one level; see `exExpand` for the whole tree). */
export function exExpandProduct(e: Ex): Ex {
  if (e.k !== 'mul') return e;
  let acc: Ex[] = [EX_ONE];
  for (const f of e.args) {
    const terms = exTerms(f);
    acc = acc.flatMap((a) => terms.map((t) => exMul(a, t)));
  }
  return exAdd(...acc);
}
