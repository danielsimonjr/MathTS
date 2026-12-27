/**
 * Exact symbolic nodes for the transform, summation and recurrence engines (#1622).
 *
 * A node is immutable, has a canonical form (flattened sums and products, collected like
 * terms, merged powers, prime radicals, rational coefficients) and a string `key`: two nodes
 * with the same key are the same expression. Coefficients are exact rationals, so no rule
 * decides on a rounded value.
 *
 * Sign rules: every symbol is a real number. A symbol is taken as positive unless
 * {@link withSymbols} names it as a variable or `assume` gives it another sign. Integral
 * transforms need that reading for their convergence conditions (`exp(-a*t)`, `sqrt(a^2)`), as
 * SymPy does with `noconds=True` and positive symbols.
 *
 * @packageDocumentation
 */

import { factorialBig } from './bigint-helpers.js';
import {
  type ExactRat,
  absBigInt,
  floatToRat,
  makeRat,
  mpolyRatAdd,
  mpolyRatMul,
  ratPow,
} from '../symbolic-polynomial/exact-mpoly.js';
import { getAssumptions } from '../symbolic-core/assumptions.js';
import { symPreferences } from '../symbolic-core/sym-preferences.js';

/** A rational number `n/d` in lowest terms with `d > 0`. */
export interface KxNum {
  readonly kind: 'num';
  readonly key: string;
  readonly q: ExactRat;
}
/** A symbol: a variable, a parameter, or one of the constants `pi`, `i`, `Infinity`, `eulerGamma`. */
export interface KxSym {
  readonly kind: 'sym';
  readonly key: string;
  readonly name: string;
}
/** A sum of two or more terms, or a product of two or more factors. */
export interface KxNary {
  readonly kind: 'add' | 'mul';
  readonly key: string;
  readonly args: readonly Kx[];
}
/** A power `base^exp`. */
export interface KxPow {
  readonly kind: 'pow';
  readonly key: string;
  readonly base: Kx;
  readonly exp: Kx;
}
/** A function call. `exp(x)` is a call, never a power of `e`. */
export interface KxFn {
  readonly kind: 'fn';
  readonly key: string;
  readonly name: string;
  readonly args: readonly Kx[];
}
/** A symbolic expression node. */
export type Kx = KxNum | KxSym | KxNary | KxPow | KxFn;

// ---------------------------------------------------------------------------
// Symbol context
// ---------------------------------------------------------------------------

interface SymbolContext {
  readonly variables: ReadonlySet<string>;
  readonly integers: ReadonlySet<string>;
}
let context: SymbolContext = { variables: new Set(), integers: new Set() };

/**
 * Run `body` with a reading of the symbols: `variables` have no known sign, `integers` are
 * integer valued (`(-1)^(2*n)` is 1). Any other symbol is a positive parameter.
 */
export function withSymbols<T>(
  spec: { variables?: readonly string[]; integers?: readonly string[] },
  body: () => T
): T {
  const saved = context;
  context = {
    variables: new Set([...(spec.variables ?? [])]),
    integers: new Set([...(spec.integers ?? [])]),
  };
  try {
    return body();
  } finally {
    context = saved;
  }
}

/** True when the symbol `name` is integer valued in the current context. */
export function isIntegerSymbol(name: string): boolean {
  return context.integers.has(name) || getAssumptions(name).has('integer');
}

const CONSTANT_NAMES = /* @__PURE__ */ new Set(['pi', 'i', 'Infinity', 'eulerGamma']);

function symbolSign(name: string): 1 | -1 | null {
  if (name === 'pi' || name === 'eulerGamma' || name === 'Infinity') return 1;
  if (name === 'i') return null;
  const given = getAssumptions(name);
  if (given.has('negative')) return -1;
  if (given.has('positive')) return 1;
  if (given.has('real') || context.variables.has(name)) return null;
  return 1;
}

// ---------------------------------------------------------------------------
// Atoms
// ---------------------------------------------------------------------------

function rational(q: ExactRat): KxNum {
  return { kind: 'num', key: q.d === 1n ? `${q.n}` : `${q.n}/${q.d}`, q };
}

/** The exact rational `n/d`. */
function num(n: bigint | number, d: bigint | number = 1n): KxNum {
  return rational(makeRat(BigInt(n), BigInt(d)));
}

/** The node of an exact rational. */
export function fromRat(q: ExactRat): KxNum {
  return rational(q);
}

/** A symbol node. */
function sym(name: string): KxSym {
  return { kind: 'sym', key: name, name };
}

const ZERO: KxNum = /* @__PURE__ */ num(0n);
const ONE: KxNum = /* @__PURE__ */ num(1n);
const TWO: KxNum = /* @__PURE__ */ num(2n);
const HALF: KxNum = /* @__PURE__ */ num(1n, 2n);

/** `heaviside(0)`: 1/2 unless `sympref` gives another value. */
export function heavisideAtOrigin(): KxNum {
  const v = symPreferences.HeavisideAtOrigin;
  if (v === 0.5) return HALF;
  const r = floatToRat(v);
  return num(r.n, r.d);
}
const MINUS_ONE: KxNum = /* @__PURE__ */ num(-1n);
const PI: KxSym = /* @__PURE__ */ sym('pi');
const I: KxSym = /* @__PURE__ */ sym('i');
const INF: KxSym = /* @__PURE__ */ sym('Infinity');
const EULER_GAMMA: KxSym = /* @__PURE__ */ sym('eulerGamma');
const MINUS_INF: Kx = { kind: 'mul', key: '(* -1 Infinity)', args: [MINUS_ONE, INF] };

/** True for the exact zero node. */
export function isZeroNode(x: Kx): boolean {
  return x.kind === 'num' && x.q.n === 0n;
}

/** The value of a rational node as a small integer, or null. */
export function intValue(x: Kx): number | null {
  if (x.kind !== 'num' || x.q.d !== 1n) return null;
  const v = Number(x.q.n);
  return Number.isSafeInteger(v) ? v : null;
}

/** The rational value of a node, or null. */
export function ratValue(x: Kx): ExactRat | null {
  return x.kind === 'num' ? x.q : null;
}

const byKey = (a: Kx, b: Kx): number => {
  if (a.kind === 'num' || b.kind === 'num')
    return a.kind === 'num' ? (b.kind === 'num' ? 0 : -1) : 1;
  return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
};

function nary(kind: 'add' | 'mul', args: Kx[]): KxNary {
  return { kind, key: `(${kind === 'add' ? '+' : '*'} ${args.map((a) => a.key).join(' ')})`, args };
}

// ---------------------------------------------------------------------------
// Sums
// ---------------------------------------------------------------------------

/** Split a term into its rational coefficient and the rest. */
export function splitCoeff(x: Kx): { q: ExactRat; rest: Kx } {
  if (x.kind === 'num') return { q: x.q, rest: ONE };
  if (x.kind === 'mul' && x.args[0].kind === 'num') {
    const rest = x.args.slice(1);
    return { q: x.args[0].q, rest: rest.length === 1 ? rest[0] : nary('mul', rest) };
  }
  return { q: ONE.q, rest: x };
}

/** Multiply a product without a numeric coefficient by a rational. */
function scaled(q: ExactRat, rest: Kx): Kx {
  if (q.n === 0n) return ZERO;
  if (rest.kind === 'num') return rational(mpolyRatMul(q, rest.q));
  if (q.n === 1n && q.d === 1n) return rest;
  return nary('mul', rest.kind === 'mul' ? [rational(q), ...rest.args] : [rational(q), rest]);
}

/** The sum of the terms, in canonical form. */
function add(...terms: readonly Kx[]): Kx {
  let constant = ZERO.q;
  const groups = new Map<string, { q: ExactRat; rest: Kx }>();
  const visit = (x: Kx): void => {
    if (x.kind === 'add') {
      x.args.forEach(visit);
      return;
    }
    if (x.kind === 'num') {
      constant = mpolyRatAdd(constant, x.q);
      return;
    }
    const { q, rest } = splitCoeff(x);
    const known = groups.get(rest.key);
    if (known) known.q = mpolyRatAdd(known.q, q);
    else groups.set(rest.key, { q, rest });
  };
  terms.forEach(visit);
  const out: Kx[] = [];
  for (const { q, rest } of groups.values()) if (q.n !== 0n) out.push(scaled(q, rest));
  out.sort(byKey);
  if (constant.n !== 0n) out.unshift(rational(constant));
  if (out.length === 0) return ZERO;
  return out.length === 1 ? out[0] : nary('add', out);
}

/** `-x`. */
function neg(x: Kx): Kx {
  return mul(MINUS_ONE, x);
}

/** `a - b`. */
function sub(a: Kx, b: Kx): Kx {
  return add(a, neg(b));
}

// ---------------------------------------------------------------------------
// Products and powers
// ---------------------------------------------------------------------------

/** The product of the factors, in canonical form. A sum is not distributed over a product. */
function mul(...factors: readonly Kx[]): Kx {
  let coeff = ONE.q;
  const powers = new Map<string, { base: Kx; exps: Kx[] }>();
  const expArgs: Kx[] = [];
  const visit = (x: Kx): void => {
    if (x.kind === 'mul') x.args.forEach(visit);
    else if (x.kind === 'num') coeff = mpolyRatMul(coeff, x.q);
    else if (x.kind === 'fn' && x.name === 'exp') expArgs.push(x.args[0]);
    else {
      const base = x.kind === 'pow' ? x.base : x;
      const e = x.kind === 'pow' ? x.exp : ONE;
      const known = powers.get(base.key);
      if (known) known.exps.push(e);
      else powers.set(base.key, { base, exps: [e] });
    }
  };
  factors.forEach(visit);
  if (coeff.n === 0n) return ZERO;
  let again = false;
  const out: Kx[] = [];
  const push = (x: Kx): void => {
    if (x.kind === 'num') coeff = mpolyRatMul(coeff, x.q);
    else {
      if (x.kind === 'mul') again = true;
      out.push(x);
    }
  };
  for (const { base, exps } of powers.values()) {
    push(exps.length === 1 ? rebuildPower(base, exps[0]) : pow(base, add(...exps)));
  }
  if (expArgs.length > 0) push(expArgs.length === 1 ? expNode(expArgs[0]) : exp(add(...expArgs)));
  if (coeff.n === 0n) return ZERO;
  if (again) return mul(rational(coeff), ...out);
  out.sort(byKey);
  if (out.length === 0) return rational(coeff);
  if (coeff.n !== 1n || coeff.d !== 1n) {
    // A rational multiple of one sum is kept distributed, so that like terms always cancel.
    if (out.length === 1 && out[0].kind === 'add') {
      return add(...out[0].args.map((a) => mul(rational(coeff), a)));
    }
    out.unshift(rational(coeff));
  }
  return out.length === 1 ? out[0] : nary('mul', out);
}

/** A power that is already canonical. */
function rebuildPower(base: Kx, e: Kx): Kx {
  return e === ONE || e.key === '1' ? base : powNode(base, e);
}

function powNode(base: Kx, e: Kx): KxPow {
  return { kind: 'pow', key: `(^ ${base.key} ${e.key})`, base, exp: e };
}

/** `a / b`. */
function div(a: Kx, b: Kx): Kx {
  return mul(a, pow(b, MINUS_ONE));
}

/** `sqrt(x)`. */
function sqrt(x: Kx): Kx {
  return pow(x, HALF);
}

/** `x^k` for an integer or rational `k`. */
function powi(x: Kx, k: number): Kx {
  return pow(x, num(k));
}

const TRIAL_PRIME_LIMIT = 100_000n;

/** The prime powers of `n > 1`; a cofactor above the trial limit stays whole. */
function primePowers(n: bigint): Array<[bigint, number]> {
  const out: Array<[bigint, number]> = [];
  let rest = n;
  for (let p = 2n; p * p <= rest && p < TRIAL_PRIME_LIMIT; p += p === 2n ? 1n : 2n) {
    let k = 0;
    while (rest % p === 0n) {
      rest /= p;
      k++;
    }
    if (k > 0) out.push([p, k]);
  }
  if (rest > 1n) out.push([rest, 1]);
  return out;
}

const NUMERIC_POWER_LIMIT = 4096;

/** `q^e` for a rational base and an exponent that is not an integer. */
function numericPower(q: ExactRat, e: Kx): Kx {
  // A numeric part of a symbolic exponent splits off: 2^(n + 3) = 8*2^n.
  if (e.kind === 'add' && e.args[0].kind === 'num' && e.args[0].q.d === 1n) {
    return mul(pow(rational(q), e.args[0]), pow(rational(q), add(...e.args.slice(1))));
  }
  if (q.n < 0n) {
    const parity = powNode(MINUS_ONE, e);
    if (q.n === -1n && q.d === 1n) {
      if (e.kind === 'num') {
        // (-1)^(p/q): the principal value exp(i*pi*p/q).
        return exp(mul(I, PI, e));
      }
      const { q: c, rest } = splitCoeff(e);
      if (isIntegerNode(rest) && c.d === 1n) {
        return c.n % 2n === 0n ? ONE : powNode(MINUS_ONE, rest);
      }
      return parity;
    }
    return mul(pow(MINUS_ONE, e), pow(rational({ n: -q.n, d: q.d }), e));
  }
  if (e.kind === 'num') {
    let coeff: ExactRat = ONE.q;
    const radicals: Kx[] = [];
    for (const [value, sign] of [
      [q.n, 1n],
      [q.d, -1n],
    ] as const) {
      if (value === 1n) continue;
      for (const [p, k] of primePowers(value)) {
        const total = makeRat(sign * BigInt(k) * e.q.n, e.q.d);
        let whole = total.n / total.d;
        if (total.n < 0n && total.n % total.d !== 0n) whole -= 1n;
        const part = makeRat(total.n - whole * total.d, total.d);
        if (absBigInt(whole) > BigInt(NUMERIC_POWER_LIMIT)) {
          return powNode(rational(q), e);
        }
        coeff = mpolyRatMul(coeff, ratPow({ n: p, d: 1n }, Number(whole)));
        if (part.n !== 0n) radicals.push(powNode(num(p), rational(part)));
      }
    }
    if (radicals.length === 0) return rational(coeff);
    if (radicals.length === 1 && coeff.n === 1n && coeff.d === 1n) return radicals[0];
    return mul(rational(coeff), ...radicals);
  }
  const parts: Kx[] = [];
  for (const [value, sign] of [
    [q.n, 1],
    [q.d, -1],
  ] as const) {
    if (value === 1n) continue;
    for (const [p, k] of primePowers(value)) parts.push(powNode(num(p), mul(num(sign * k), e)));
  }
  if (parts.length === 1) return parts[0];
  return nary('mul', parts.sort(byKey));
}

/** Factor the rational content and the sign out of a sum: `-2*x + 4` is `-2*(x - 2)`. */
export function sumContent(x: KxNary): { q: ExactRat; rest: Kx } {
  let n = 0n;
  let d = 1n;
  const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? absBigInt(a) : gcd(b, a % b));
  for (const a of x.args) {
    const { q } = splitCoeff(a);
    n = gcd(n, q.n);
    d = (d / gcd(d, q.d)) * q.d;
  }
  // The leading term must not depend on the signs, so that `x` and `-x` give the same rest.
  let lead = ONE.q;
  let leadKey: string | null = null;
  for (const a of x.args) {
    const { q, rest } = splitCoeff(a);
    // Order: a real term, then the number, then a term with the imaginary unit.
    const key =
      a.kind === 'num'
        ? '\u0001'
        : containsSym(rest, 'i')
          ? `\u0002${rest.key}`
          : `\u0000${rest.key}`;
    if (leadKey === null || key < leadKey) [lead, leadKey] = [q, key];
  }
  const q = makeRat(lead.n < 0n ? -n : n, d);
  if (q.n === 1n && q.d === 1n) return { q, rest: x };
  const inverse = rational(makeRat(q.d, q.n));
  return { q, rest: add(...x.args.map((a) => mul(inverse, a))) };
}

/** `base^e`, in canonical form. */
function pow(base: Kx, e: Kx): Kx {
  if (e.kind === 'num') {
    if (e.q.n === 0n) return ONE;
    if (e.q.n === 1n && e.q.d === 1n) return base;
  }
  const k = intValue(e);
  if (base.kind === 'num') {
    if (base.q.n === 0n) {
      if (e.kind === 'num' && e.q.n < 0n) throw new RangeError('Division by zero');
      return e.kind === 'num' ? ZERO : powNode(base, e);
    }
    if (base.q.n === 1n && base.q.d === 1n) return ONE;
    if (k !== null) {
      return Math.abs(k) <= NUMERIC_POWER_LIMIT ? rational(ratPow(base.q, k)) : powNode(base, e);
    }
    return numericPower(base.q, e);
  }
  if (base.key === 'i' && k !== null) {
    const r = ((k % 4) + 4) % 4;
    return [ONE, I, MINUS_ONE, mul(MINUS_ONE, I)][r];
  }
  if (base.key === 'i') return exp(mul(HALF, I, PI, e));
  if (base.kind === 'fn' && base.name === 'exp') {
    if (k !== null || !containsSym(base.args[0], 'i')) return exp(mul(base.args[0], e));
  }
  if (base.kind === 'pow' && (k !== null || isPositive(base.base) || realRootSafe(base, e))) {
    return pow(base.base, mul(base.exp, e));
  }
  if (base.kind === 'mul') {
    if (k !== null) return mul(...base.args.map((a) => pow(a, e)));
    const outside: Kx[] = [];
    const inside: Kx[] = [];
    let sign = ONE;
    for (const a of base.args) {
      if (isPositive(a)) outside.push(a);
      else if (a.kind === 'num') {
        sign = MINUS_ONE;
        outside.push(neg(a));
      } else inside.push(a);
    }
    outside.splice(0, outside.length, ...outside.filter((a) => a.key !== '1'));
    if (outside.length > 0) {
      const rest = sign === MINUS_ONE ? mul(MINUS_ONE, ...inside) : mul(...inside);
      return mul(...outside.map((a) => pow(a, e)), pow(rest, e));
    }
    if (inside.length === 0) return pow(sign, e);
    if (inside.length === 1 && inside[0].key === 'i' && sign === MINUS_ONE) {
      return exp(mul(num(-1n, 2n), I, PI, e));
    }
  }
  if (base.kind === 'add') {
    const { q, rest } = sumContent(base);
    if (k !== null) {
      if (q.n !== 1n || q.d !== 1n) return mul(rational(ratPow(q, k)), pow(rest, e));
    } else if (e.kind === 'num') {
      // Only a positive content leaves a root.
      const size = { n: absBigInt(q.n), d: q.d };
      if (size.n !== 1n || size.d !== 1n) {
        const inner = q.n < 0n ? neg(rest) : rest;
        return mul(numericPower(size, e), powNode(inner, e));
      }
    }
  }
  return powNode(base, e);
}

/** `(x^2)^(1/2)` is `x` only for a base of known sign; `(x^(1/2))^(1/2)` is always `x^(1/4)`. */
function realRootSafe(base: KxPow, e: Kx): boolean {
  if (base.exp.kind !== 'num' || e.kind !== 'num') return false;
  const { n, d } = base.exp.q;
  return absBigInt(n) < d || (n === d && e.kind === 'num');
}

// ---------------------------------------------------------------------------
// Signs
// ---------------------------------------------------------------------------

/** The sign of a real node when the structure shows it: 1, -1, 0, or null when unknown. */
export function signOf(x: Kx): 1 | -1 | 0 | null {
  switch (x.kind) {
    case 'num':
      return x.q.n > 0n ? 1 : x.q.n < 0n ? -1 : 0;
    case 'sym':
      return symbolSign(x.name);
    case 'mul': {
      let sign: 1 | -1 = 1;
      for (const a of x.args) {
        const s = signOf(a);
        if (s === null || s === 0) return s;
        sign = sign === s ? 1 : -1;
      }
      return sign;
    }
    case 'add': {
      const signs = new Set(x.args.map(signOf));
      if (signs.size === 1) {
        const [only] = signs;
        if (only !== null) return only;
      }
      return null;
    }
    case 'pow': {
      const s = signOf(x.base);
      if (s === 1 && !containsSym(x.exp, 'i')) return 1;
      const k = intValue(x.exp);
      if (k !== null && k % 2 === 0 && !containsSym(x.base, 'i')) return 1;
      return k !== null && s === -1 ? -1 : null;
    }
    case 'fn':
      if ((x.name === 'exp' || x.name === 'cosh') && !containsSym(x.args[0], 'i')) return 1;
      if (x.name === 'abs') return 1;
      if (x.name === 'gamma' && signOf(x.args[0]) === 1) return 1;
      return null;
  }
}

/** True when the node is known to be positive. */
function isPositive(x: Kx): boolean {
  return signOf(x) === 1;
}

/** True when the node is an integer in the current context. */
export function isIntegerNode(x: Kx): boolean {
  switch (x.kind) {
    case 'num':
      return x.q.d === 1n;
    case 'sym':
      return !CONSTANT_NAMES.has(x.name) && isIntegerSymbol(x.name);
    case 'add':
    case 'mul':
      return x.args.every(isIntegerNode);
    case 'pow': {
      const k = intValue(x.exp);
      return k !== null && k > 0 && isIntegerNode(x.base);
    }
    default:
      return false;
  }
}

/** True when the node holds the symbol `name`. */
export function containsSym(x: Kx, name: string): boolean {
  switch (x.kind) {
    case 'num':
      return false;
    case 'sym':
      return x.name === name;
    case 'pow':
      return containsSym(x.base, name) || containsSym(x.exp, name);
    default:
      return x.args.some((a) => containsSym(a, name));
  }
}

/** The free symbols of a node, without the constants. */
export function freeSymbols(x: Kx, into: Set<string> = new Set()): Set<string> {
  if (x.kind === 'sym') {
    if (!CONSTANT_NAMES.has(x.name)) into.add(x.name);
  } else if (x.kind === 'pow') {
    freeSymbols(x.base, into);
    freeSymbols(x.exp, into);
  } else if (x.kind !== 'num') {
    for (const a of x.args) freeSymbols(a, into);
  }
  return into;
}

// ---------------------------------------------------------------------------
// Functions
// ---------------------------------------------------------------------------

function fnNode(name: string, args: readonly Kx[]): KxFn {
  return { kind: 'fn', key: `(${name} ${args.map((a) => a.key).join(' ')})`, name, args };
}
const expNode = (x: Kx): KxFn => fnNode('exp', [x]);

/** The coefficient `q` of a node `q*pi`, or null. */
function piMultiple(x: Kx): ExactRat | null {
  if (isZeroNode(x)) return ZERO.q;
  const { q, rest } = splitCoeff(x);
  return rest.key === 'pi' ? q : null;
}

/** `exp(x)`. Multiples of `i*pi/2`, integer multiples of `i*pi` and logarithms are resolved. */
function exp(x: Kx): Kx {
  if (isZeroNode(x)) return ONE;
  if (x.key === MINUS_INF.key) return ZERO;
  const terms = x.kind === 'add' ? x.args : [x];
  const factors: Kx[] = [];
  const kept: Kx[] = [];
  for (const t of terms) {
    const { q, rest } = splitCoeff(t);
    if (rest.kind === 'fn' && rest.name === 'log') {
      factors.push(pow(rest.args[0], rational(q)));
      continue;
    }
    if (rest.kind === 'mul') {
      const logAt = rest.args.findIndex((a) => a.kind === 'fn' && a.name === 'log');
      if (logAt >= 0 && !rest.args.some((a) => a.key === 'i')) {
        const log = rest.args[logAt] as KxFn;
        const others = rest.args.filter((_, i) => i !== logAt);
        factors.push(pow(log.args[0], mul(rational(q), ...others)));
        continue;
      }
      if (rest.args.length >= 2 && rest.args.some((a) => a.key === 'i')) {
        const others = rest.args.filter((a) => a.key !== 'i' && a.key !== 'pi');
        const hasPi = rest.args.some((a) => a.key === 'pi');
        if (hasPi && others.length === 0) {
          // exp(i*pi*q): reduce q into (-1, 1], and resolve the quarter turns.
          const two = 2n * q.d;
          let n = ((q.n % two) + two) % two;
          if (n > q.d) n -= two;
          const turn = makeRat(n, q.d);
          if (turn.d === 1n) factors.push(turn.n === 0n ? ONE : MINUS_ONE);
          else if (turn.d === 2n) factors.push(turn.n > 0n ? I : neg(I));
          else kept.push(scaled(turn, rest));
          continue;
        }
        if (hasPi && q.d === 1n && others.every(isIntegerNode)) {
          factors.push(q.n % 2n === 0n ? ONE : pow(MINUS_ONE, mul(...others)));
          continue;
        }
      }
    }
    kept.push(t);
  }
  if (factors.length === 0) return expNode(x);
  const rest = kept.length === 0 ? ONE : expNode(add(...kept));
  return mul(...factors, rest);
}

const SIN_TABLE: Readonly<Record<string, () => Kx>> = {
  '0': () => ZERO,
  '1/6': () => HALF,
  '1/4': () => mul(HALF, sqrt(TWO)),
  '1/3': () => mul(HALF, sqrt(num(3n))),
  '1/2': () => ONE,
  '2/3': () => mul(HALF, sqrt(num(3n))),
  '3/4': () => mul(HALF, sqrt(TWO)),
  '5/6': () => HALF,
  '1': () => ZERO,
};

/** `sin(pi*q)` when it has a simple surd value. */
function sinPi(q: ExactRat): Kx | null {
  const two = 2n * q.d;
  let n = ((q.n % two) + two) % two;
  let sign = 1n;
  if (n > q.d) {
    n -= q.d;
    sign = -1n;
  }
  const key = rational(makeRat(n, q.d)).key;
  const value = Object.hasOwn(SIN_TABLE, key) ? SIN_TABLE[key]() : null;
  return value === null ? null : mul(num(sign), value);
}

/** True when the leading coefficient of the node is negative, so `f(-x)` rules apply. */
function leadsNegative(x: Kx): boolean {
  if (x.kind === 'num') return x.q.n < 0n;
  if (x.kind === 'mul') return x.args[0].kind === 'num' && x.args[0].q.n < 0n;
  if (x.kind !== 'add') return false;
  // The deciding term must not depend on the signs: it has the last key without its factor.
  let negative = false;
  let last = '';
  for (const a of x.args) {
    if (a.kind === 'num') continue;
    const { q, rest } = splitCoeff(a);
    if (rest.key > last) [negative, last] = [q.n < 0n, rest.key];
  }
  return negative;
}

const ODD = /* @__PURE__ */ new Set([
  'sin',
  'tan',
  'sinh',
  'tanh',
  'coth',
  'csch',
  'csc',
  'cot',
  'atan',
  'asin',
  'asinh',
  'atanh',
  'erf',
  'erfi',
  'dawson',
  'sign',
]);
const EVEN = /* @__PURE__ */ new Set(['cos', 'cosh', 'sec', 'sech', 'abs', 'dirac', 'diracComb']);
/** `f(n, -x) = (-1)^n f(n, x)` for an integer `n`. */
const REFLECTED = /* @__PURE__ */ new Set(['besselJ', 'besselI', 'dirac']);
const ZERO_AT_ZERO = /* @__PURE__ */ new Set([
  'sin',
  'tan',
  'sinh',
  'tanh',
  'atan',
  'asin',
  'asinh',
  'atanh',
  'erf',
  'erfi',
  'dawson',
  'sign',
  'abs',
]);

/** Split the integer part of a `k*pi` shift with an integer symbol `k` out of an angle. */
function angleTurns(x: Kx): { rest: Kx; parity: Kx } | null {
  const terms = x.kind === 'add' ? x.args : [x];
  const parity: Kx[] = [];
  const rest: Kx[] = [];
  for (const t of terms) {
    const over = t.kind === 'mul' && t.args.some((a) => a.key === 'pi') ? div(t, PI) : null;
    if (over !== null && !containsSym(over, 'pi') && isIntegerNode(over)) parity.push(over);
    else rest.push(t);
  }
  return parity.length === 0
    ? null
    : { rest: add(...rest), parity: pow(MINUS_ONE, add(...parity)) };
}

/** Even zeta values are rational multiples of powers of pi. */
function zetaEven(k: number): Kx {
  // zeta(2m) = (-1)^(m+1) B_{2m} (2 pi)^(2m) / (2 (2m)!)
  const m = k / 2;
  const b = bernoulliRat(k);
  return mul(
    num(m % 2 === 1 ? 1n : -1n),
    rational(b),
    powi(mul(TWO, PI), k),
    num(1n, 2n * factorialBig(k))
  );
}

const bernoulliCache: ExactRat[] = [];
/** The Bernoulli number `B_n` (`B_1 = -1/2`) as an exact rational. */
export function bernoulliRat(n: number): ExactRat {
  if (bernoulliCache.length === 0) bernoulliCache.push(ONE.q);
  for (let m = bernoulliCache.length; m <= n; m++) {
    let total = ZERO.q;
    let binom = 1n;
    for (let k = 0; k < m; k++) {
      total = mpolyRatAdd(total, mpolyRatMul({ n: binom, d: 1n }, bernoulliCache[k]));
      binom = (binom * BigInt(m + 1 - k)) / BigInt(k + 1);
    }
    bernoulliCache.push(mpolyRatMul(total, makeRat(-1n, BigInt(m + 1))));
  }
  return bernoulliCache[n];
}

const GAMMA_INTEGER_LIMIT = 300;

/** A function call in canonical form: known special values and parity rules are applied. */
function fn(name: string, ...args: readonly Kx[]): Kx {
  if (args.length === 1) {
    const x = args[0];
    if (name === 'exp') return exp(x);
    if (name === 'sqrt') return sqrt(x);
    if (isZeroNode(x)) {
      if (ZERO_AT_ZERO.has(name)) return ZERO;
      if (name === 'cos' || name === 'cosh' || name === 'sech' || name === 'sec' || name === 'erfc')
        return ONE;
    }
    if (ODD.has(name) && leadsNegative(x)) return neg(fn(name, neg(x)));
    if (EVEN.has(name) && leadsNegative(x)) return fn(name, neg(x));
    switch (name) {
      case 'sin':
      case 'cos': {
        const q = piMultiple(x);
        const value = q === null ? null : sinPi(name === 'sin' ? q : mpolyRatAdd(q, HALF.q));
        if (value !== null) return value;
        const turns = q === null ? angleTurns(x) : null;
        if (turns !== null) return mul(turns.parity, fn(name, turns.rest));
        break;
      }
      case 'log': {
        if (x.kind === 'num' && x.q.n > 0n) {
          if (x.q.n === 1n && x.q.d === 1n) return ZERO;
          const parts = [
            ...primePowers(x.q.n).map(([p, k]) => mul(num(k), fnNode('log', [num(p)]))),
            ...primePowers(x.q.d).map(([p, k]) => mul(num(-k), fnNode('log', [num(p)]))),
          ];
          return parts.length === 1 && parts[0].kind === 'fn' ? parts[0] : add(...parts);
        }
        if (x.kind === 'fn' && x.name === 'exp' && !containsSym(x.args[0], 'i')) return x.args[0];
        if (x.key === 'Infinity') return INF;
        if (x.kind === 'mul' && x.args.every(isPositive)) {
          return add(...x.args.map((a) => fn('log', a)));
        }
        if (x.kind === 'pow' && isPositive(x.base)) return mul(x.exp, fn('log', x.base));
        break;
      }
      case 'abs':
      case 'sign':
      case 'heaviside':
      case 'unitStep': {
        const s = signOf(x);
        if (s !== null) {
          if (name === 'abs') return s < 0 ? neg(x) : x;
          if (name === 'sign') return num(s);
          if (s === 0) return name === 'heaviside' ? heavisideAtOrigin() : ONE;
          return s > 0 ? ONE : ZERO;
        }
        if (name === 'abs' && x.kind === 'mul') {
          return mul(
            ...x.args.map((a) =>
              a.kind === 'num' || isPositive(a) ? fn('abs', a) : fnNode('abs', [a])
            )
          );
        }
        break;
      }
      case 'gamma': {
        const k = intValue(x);
        if (k !== null && k >= 1 && k <= GAMMA_INTEGER_LIMIT) return num(factorialBig(k - 1));
        if (x.kind === 'num' && x.q.d === 2n && absBigInt(x.q.n) < 200n) {
          let value = sqrt(PI);
          for (let h = x.q.n; h > 1n; h -= 2n) value = mul(value, num(h - 2n, 2n));
          for (let h = x.q.n; h < 1n; h += 2n) value = mul(value, num(2n, h));
          return value;
        }
        break;
      }
      case 'loggamma': {
        const k = intValue(x);
        if (k !== null && k >= 1 && k <= GAMMA_INTEGER_LIMIT)
          return fn('log', num(factorialBig(k - 1)));
        break;
      }
      case 'harmonicNumber': {
        const k = intValue(x);
        if (k !== null && k >= 0 && k <= GAMMA_INTEGER_LIMIT) {
          return add(...Array.from({ length: k }, (_, j) => num(1n, BigInt(j + 1))));
        }
        break;
      }
      case 'digamma': {
        const q = ratValue(x);
        if (q !== null && q.n > 0n && q.n < 400n && (q.d === 1n || q.d === 2n)) {
          let value: Kx = neg(EULER_GAMMA);
          if (q.d === 2n) value = add(value, mul(num(-2n), fn('log', TWO)));
          for (let h = q.d === 1n ? 1n : 1n; h < q.n; h += q.d) value = add(value, num(q.d, h));
          return value;
        }
        break;
      }
      case 'zeta': {
        const k = intValue(x);
        if (k === 0) return num(-1n, 2n);
        if (k !== null && k > 0 && k % 2 === 0 && k <= 40) return zetaEven(k);
        if (k !== null && k < 0 && k >= -40)
          return rational(mpolyRatMul(bernoulliRat(1 - k), makeRat(-1n, BigInt(1 - k))));
        break;
      }
      case 'atan':
        if (x.key === '1') return div(PI, num(4n));
        if (x.key === 'Infinity') return div(PI, TWO);
        break;
      default:
    }
  }
  if (args.length === 2 && REFLECTED.has(name) && leadsNegative(args[1])) {
    const n = intValue(args[0]);
    if (n !== null && (n >= 0 || name !== 'dirac')) {
      return mul(num(n % 2 === 0 ? 1n : -1n), fn(name, args[0], neg(args[1])));
    }
  }
  if ((name === 'besselJ' || name === 'besselI') && args.length === 2 && isZeroNode(args[1])) {
    const n = intValue(args[0]);
    if (n !== null) return n === 0 ? ONE : ZERO;
  }
  if ((name === 'besselJ' || name === 'besselI') && args.length === 2) {
    // The functions of the orders n and -n are the same up to a sign.
    const n = intValue(args[0]);
    if (n !== null && n < 0) {
      const sign = name === 'besselJ' && n % 2 !== 0 ? MINUS_ONE : ONE;
      return mul(sign, fn(name, num(-n), args[1]));
    }
  }
  if (name === 'polygamma' && args.length === 2) {
    const m = intValue(args[0]);
    const q = ratValue(args[1]);
    if (m === 0) return fn('digamma', args[1]);
    if (
      m !== null &&
      m <= 40 &&
      q !== null &&
      q.n > 0n &&
      q.n < 400n &&
      (q.d === 1n || q.d === 2n)
    ) {
      // psi_m(1) = (-1)^(m+1) m! zeta(m+1); psi_m(1/2) = (2^(m+1) - 1) psi_m(1).
      const sign = m % 2 === 1 ? 1n : -1n;
      let value = mul(num(sign * factorialBig(m)), fn('zeta', num(m + 1)));
      if (q.d === 2n) value = mul(num(2n ** BigInt(m + 1) - 1n), value);
      for (let h = 1n; h < q.n; h += q.d) {
        value = add(value, mul(num(-sign * factorialBig(m)), powi(num(h, q.d), -(m + 1))));
      }
      return value;
    }
  }
  if (name === 'kroneckerDelta' && args.length === 2) {
    const d = sub(args[0], args[1]);
    if (d.kind === 'num') return isZeroNode(d) ? ONE : ZERO;
    if (args[1].kind !== 'num' && args[0].key > args[1].key)
      return fnNode(name, [args[1], args[0]]);
  }
  return fnNode(name, args);
}

// Exported under `sx` names: the short names belong to the public arithmetic of the packages.
export {
  num as kxNum,
  sym as kxSym,
  add as kxAdd,
  neg as kxNeg,
  sub as kxSub,
  mul as kxMul,
  div as kxDiv,
  sqrt as kxSqrt,
  powi as kxPowi,
  pow as kxPow,
  exp as kxExp,
  fn as kxFn,
  isPositive as kxIsPositive,
  ZERO as SX_ZERO,
  ONE as SX_ONE,
  TWO as SX_TWO,
  HALF as SX_HALF,
  MINUS_ONE as SX_MINUS_ONE,
  PI as SX_PI,
  I as SX_I,
  INF as SX_INF,
  EULER_GAMMA as SX_EULER_GAMMA,
  MINUS_INF as SX_MINUS_INF,
};
