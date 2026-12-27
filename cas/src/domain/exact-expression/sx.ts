/**
 * Canonical exact expressions for the exact series, limit, equation and recurrence code.
 *
 * An {@link Sx} is a rational number, a symbol, a sum, a product, a power or a function call.
 * The constructors ({@link sxAdd}, {@link sxMul}, {@link sxPow}, {@link sxCall}) keep every
 * value in one canonical form: sums and products are flat, sorted and collected, rational
 * arithmetic is exact, integer radicals are split into prime bases (`sqrt(8)` is `2*sqrt(2)`),
 * and `i^2` is `-1`. Two equal canonical forms have the same `key`. Symbols stand for real
 * numbers; a symbol that is made with `positive: true` stands for a positive number.
 *
 * @packageDocumentation
 */

import {
  type BigRat,
  bigRat,
  bigRatAdd,
  bigRatDiv,
  bigRatMul,
  bigRatNeg,
  bigRatPow,
  bigRatToNumber,
} from '../../../../functions/src/typed/algebra/expr-ast.js';

/** A rational number. */
export interface SxNum {
  readonly kind: 'num';
  readonly key: string;
  readonly value: BigRat;
}
/** A symbol (`pi` and the imaginary unit `i` are symbols with fixed values). */
export interface SxSym {
  readonly kind: 'sym';
  readonly key: string;
  readonly name: string;
  readonly positive: boolean;
}
/** A flat sum of two terms or more. */
export interface SxSum {
  readonly kind: 'add';
  readonly key: string;
  readonly terms: readonly Sx[];
}
/** A flat product of two factors or more; a rational coefficient is the first factor. */
export interface SxProduct {
  readonly kind: 'mul';
  readonly key: string;
  readonly factors: readonly Sx[];
}
/** A power. */
export interface SxPower {
  readonly kind: 'pow';
  readonly key: string;
  readonly base: Sx;
  readonly exp: Sx;
}
/** A function call. */
export interface SxCall {
  readonly kind: 'call';
  readonly key: string;
  readonly fn: string;
  readonly args: readonly Sx[];
}
/** A canonical exact expression. */
export type Sx = SxNum | SxSym | SxSum | SxProduct | SxPower | SxCall;

/** An operation that has no value in exact arithmetic (`1/0`, `log(0)`). */
export class SxDomainError extends RangeError {
  constructor(message: string) {
    super(message);
    this.name = 'SxDomainError';
  }
}

// ---------------------------------------------------------------------------
// Leaves
// ---------------------------------------------------------------------------

/** The rational number `value`. */
export function sxRat(value: BigRat): SxNum {
  return { kind: 'num', key: `${value.num}/${value.den}`, value };
}

/** The rational number `n / d`. */
export function sxNum(n: number | bigint, d: number | bigint = 1): SxNum {
  return sxRat(bigRat(BigInt(n), BigInt(d)));
}

/** A symbol. `positive` marks a symbol that takes positive values only. */
export function sxSym(name: string, positive = false): SxSym {
  return { kind: 'sym', key: positive ? `${name}+` : name, name, positive };
}

export const SX_ZERO = /* @__PURE__ */ sxNum(0);
export const SX_ONE = /* @__PURE__ */ sxNum(1);
export const SX_TWO = /* @__PURE__ */ sxNum(2);
export const SX_NEG_ONE = /* @__PURE__ */ sxNum(-1);
export const SX_HALF = /* @__PURE__ */ sxNum(1, 2);
/** The constant pi. */
export const SX_PI = /* @__PURE__ */ sxSym('pi', true);
/** The imaginary unit. */
export const SX_I = /* @__PURE__ */ sxSym('i');

/** True when `e` is the rational number 0. */
export function sxIsZeroNum(e: Sx): boolean {
  return e.kind === 'num' && e.value.num === 0n;
}
/** True when `e` is the rational number 1. */
export function sxIsOneNum(e: Sx): boolean {
  return e.kind === 'num' && e.value.num === 1n && e.value.den === 1n;
}
/** The integer value of `e` as a safe number, or null. */
export function sxInteger(e: Sx): number | null {
  if (e.kind !== 'num' || e.value.den !== 1n) return null;
  const n = Number(e.value.num);
  return Number.isSafeInteger(n) ? n : null;
}
/** The rational value of `e`, or null. */
export function sxRational(e: Sx): BigRat | null {
  return e.kind === 'num' ? e.value : null;
}

/** True when `e` holds the symbol `name`. */
export function sxHas(e: Sx, name: string): boolean {
  switch (e.kind) {
    case 'num':
      return false;
    case 'sym':
      return e.name === name;
    case 'add':
      return e.terms.some((t) => sxHas(t, name));
    case 'mul':
      return e.factors.some((t) => sxHas(t, name));
    case 'pow':
      return sxHas(e.base, name) || sxHas(e.exp, name);
    case 'call':
      return e.args.some((t) => sxHas(t, name));
  }
}

/** Collect the names of the free symbols of `e` (`pi` and `i` are constants). */
export function sxFreeSymbols(e: Sx, out: Set<string> = new Set()): Set<string> {
  switch (e.kind) {
    case 'num':
      break;
    case 'sym':
      if (e.name !== 'pi' && e.name !== 'i') out.add(e.name);
      break;
    case 'add':
      for (const t of e.terms) sxFreeSymbols(t, out);
      break;
    case 'mul':
      for (const t of e.factors) sxFreeSymbols(t, out);
      break;
    case 'pow':
      sxFreeSymbols(e.base, out);
      sxFreeSymbols(e.exp, out);
      break;
    case 'call':
      for (const t of e.args) sxFreeSymbols(t, out);
      break;
  }
  return out;
}

/** True when `e` is known to be positive from its form. */
export function sxIsPositive(e: Sx): boolean {
  switch (e.kind) {
    case 'num':
      return e.value.num > 0n;
    case 'sym':
      return e.positive;
    case 'add':
      return e.terms.every(sxIsPositive);
    case 'mul':
      return e.factors.every(sxIsPositive);
    case 'pow': {
      if (sxIsPositive(e.base)) return !sxHas(e.exp, 'i');
      return false;
    }
    case 'call':
      return (e.fn === 'exp' || e.fn === 'cosh') && !sxHas(e, 'i');
  }
}

// ---------------------------------------------------------------------------
// Sums
// ---------------------------------------------------------------------------

/** Split a term into its rational coefficient and the rest (null for a pure number). */
export function sxSplitCoefficient(e: Sx): { c: BigRat; rest: Sx | null } {
  if (e.kind === 'num') return { c: e.value, rest: null };
  if (e.kind === 'mul' && e.factors[0].kind === 'num') {
    const rest = e.factors.slice(1);
    return { c: e.factors[0].value, rest: rest.length === 1 ? rest[0] : rawMul(rest) };
  }
  return { c: { num: 1n, den: 1n }, rest: e };
}

function rawMul(factors: readonly Sx[]): Sx {
  return { kind: 'mul', key: `(*${factors.map((f) => f.key).join(' ')})`, factors };
}

function rawAdd(terms: readonly Sx[]): Sx {
  return { kind: 'add', key: `(+${terms.map((f) => f.key).join(' ')})`, terms };
}

const byKey = (a: Sx, b: Sx): number => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);

/** `c * rest` for a rest that holds no rational factor. */
function withCoefficient(c: BigRat, rest: Sx): Sx {
  if (c.num === 0n) return SX_ZERO;
  if (c.num === 1n && c.den === 1n) return rest;
  if (rest.kind === 'mul') return rawMul([sxRat(c), ...rest.factors]);
  if (rest.kind === 'add') return sxMul(sxRat(c), rest);
  return rawMul([sxRat(c), rest]);
}

/** The canonical sum of the arguments. */
export function sxAdd(...input: Sx[]): Sx {
  let constant: BigRat = { num: 0n, den: 1n };
  const collected = new Map<string, { c: BigRat; rest: Sx }>();
  const visit = (e: Sx): void => {
    if (e.kind === 'add') {
      for (const t of e.terms) visit(t);
      return;
    }
    const { c, rest } = sxSplitCoefficient(e);
    if (rest === null) {
      constant = bigRatAdd(constant, c);
      return;
    }
    const old = collected.get(rest.key);
    collected.set(rest.key, { c: old ? bigRatAdd(old.c, c) : c, rest });
  };
  for (const e of input) visit(e);
  const terms: Sx[] = [];
  for (const { c, rest } of collected.values()) {
    if (c.num !== 0n) terms.push(withCoefficient(c, rest));
  }
  terms.sort(byKey);
  if (constant.num !== 0n) terms.unshift(sxRat(constant));
  if (terms.length === 0) return SX_ZERO;
  return terms.length === 1 ? terms[0] : rawAdd(terms);
}

/** `-e`. */
export function sxNeg(e: Sx): Sx {
  return sxMul(SX_NEG_ONE, e);
}
/** `a - b`. */
export function sxSub(a: Sx, b: Sx): Sx {
  return sxAdd(a, sxNeg(b));
}
/** `a / b`. @throws SxDomainError when `b` is 0. */
export function sxDiv(a: Sx, b: Sx): Sx {
  return sxMul(a, sxPow(b, SX_NEG_ONE));
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

/** The canonical product of the arguments. */
export function sxMul(...input: Sx[]): Sx {
  let coefficient: BigRat = { num: 1n, den: 1n };
  let expArg: Sx[] = [];
  let imaginary = 0;
  let bases = new Map<string, { base: Sx; exps: Sx[] }>();
  let changed = false;
  const visit = (e: Sx): void => {
    switch (e.kind) {
      case 'num':
        coefficient = bigRatMul(coefficient, e.value);
        return;
      case 'mul':
        for (const f of e.factors) visit(f);
        return;
      case 'sym':
        if (e.name === 'i') {
          imaginary += 1;
          return;
        }
        break;
      case 'call':
        if (e.fn === 'exp') {
          expArg.push(e.args[0]);
          return;
        }
        break;
      default:
        break;
    }
    const base = e.kind === 'pow' ? e.base : e;
    const exp = e.kind === 'pow' ? e.exp : SX_ONE;
    const old = bases.get(base.key);
    if (old) {
      old.exps.push(exp);
      changed = true;
    } else bases.set(base.key, { base, exps: [exp] });
  };
  for (const e of input) visit(e);
  // A merged power can give a number, a product or an exponential, so repeat until it is stable.
  for (let pass = 0; pass < 8 && changed; pass++) {
    changed = false;
    const previous = bases;
    bases = new Map();
    for (const { base, exps } of previous.values()) {
      if (exps.length === 1) {
        const old = bases.get(base.key);
        if (old) {
          old.exps.push(exps[0]);
          changed = true;
        } else bases.set(base.key, { base, exps });
      } else visit(sxPow(base, sxAdd(...exps)));
    }
  }
  if (coefficient.num === 0n) return SX_ZERO;
  const factors: Sx[] = [];
  for (const { base, exps } of bases.values()) factors.push(rawPower(base, sxAdd(...exps)));
  if (expArg.length > 0) {
    const e = expArg.length === 1 ? rawCall('exp', [expArg[0]]) : sxCall('exp', sxAdd(...expArg));
    expArg = [];
    if (e.kind === 'call' && e.fn === 'exp') factors.push(e);
    else if (!sxIsOneNum(e)) return sxMul(sxRat(coefficient), ...factors, e, ...iPower(imaginary));
  }
  const unit = ((imaginary % 4) + 4) % 4;
  if (unit >= 2) coefficient = bigRatNeg(coefficient);
  if (unit % 2 === 1) factors.push(SX_I);
  if (factors.length === 0) return sxRat(coefficient);
  const isOne = coefficient.num === 1n && coefficient.den === 1n;
  if (factors.length === 1) {
    const only = factors[0];
    if (isOne) return only;
    if (only.kind === 'add') return rawAdd(distribute(coefficient, only.terms));
  }
  factors.sort(byKey);
  if (!isOne) factors.unshift(sxRat(coefficient));
  return rawMul(factors);
}

function iPower(n: number): Sx[] {
  return Array.from({ length: ((n % 4) + 4) % 4 }, () => SX_I);
}

function distribute(c: BigRat, terms: readonly Sx[]): Sx[] {
  return terms.map((t) => {
    const s = sxSplitCoefficient(t);
    const product = bigRatMul(c, s.c);
    return s.rest === null ? sxRat(product) : withCoefficient(product, s.rest);
  });
}

function rawPower(base: Sx, exp: Sx): Sx {
  if (sxIsOneNum(exp)) return base;
  return { kind: 'pow', key: `(^${base.key} ${exp.key})`, base, exp };
}

// ---------------------------------------------------------------------------
// Powers
// ---------------------------------------------------------------------------

/** Trial-division bound for the prime split of a radical base. */
const RADICAL_TRIAL_LIMIT = 10_000n;

/** The integer k-th root of `n >= 0`, rounded down. */
function integerRoot(n: bigint, k: number): bigint {
  if (n < 2n) return n;
  let x = 1n << BigInt(Math.ceil(n.toString(2).length / k));
  const kb = BigInt(k);
  for (;;) {
    const y = ((kb - 1n) * x + n / x ** (kb - 1n)) / kb;
    if (y >= x) return x;
    x = y;
  }
}

/** Write `n >= 2` as `root^k` with the largest `k`. */
export function perfectPower(n: bigint): { root: bigint; k: number } {
  const bits = n.toString(2).length;
  for (let k = bits; k >= 2; k--) {
    const r = integerRoot(n, k);
    if (r > 1n && r ** BigInt(k) === n) return { root: r, k };
  }
  return { root: n, k: 1 };
}

/** The prime split of `n >= 1` by trial division; a large cofactor stays one base. */
export function splitInteger(n: bigint): Array<[bigint, number]> {
  const out: Array<[bigint, number]> = [];
  let rest = n;
  for (let p = 2n; p <= RADICAL_TRIAL_LIMIT && p * p <= rest; p += p === 2n ? 1n : 2n) {
    let k = 0;
    while (rest % p === 0n) {
      rest /= p;
      k++;
    }
    if (k > 0) out.push([p, k]);
  }
  if (rest > 1n) {
    const { root, k } = perfectPower(rest);
    out.push([root, k]);
  }
  return out;
}

/** Split a rational exponent into its floor and the rest in `[0, 1)`. */
function splitExponent(e: BigRat): { whole: bigint; rest: BigRat } {
  let whole = e.num / e.den;
  if (e.num % e.den !== 0n && e.num < 0n) whole -= 1n;
  return { whole, rest: bigRat(e.num - whole * e.den, e.den) };
}

/** The largest exponent (as a count of digits of the result) that exact powers build. */
const MAX_EXACT_POWER_BITS = 200_000;

function numberPower(b: BigRat, e: BigRat): Sx {
  if (e.den === 1n) {
    const n = Number(e.num);
    if (b.num === 0n && n < 0) throw new SxDomainError('division by zero');
    const bits = Math.max(b.num.toString(2).length, b.den.toString(2).length) * Math.abs(n);
    if (bits > MAX_EXACT_POWER_BITS && !(b.den === 1n && (b.num === 1n || b.num === -1n))) {
      throw new SxDomainError('an exact power has too many digits');
    }
    return sxRat(bigRatPow(b, n));
  }
  if (b.num === 0n) {
    if (e.num < 0n) throw new SxDomainError('division by zero');
    return SX_ZERO;
  }
  const parts: Sx[] = [];
  let coefficient: BigRat = { num: 1n, den: 1n };
  if (b.num < 0n) {
    // (-1)^r with r reduced into [0, 2): (-1)^(1/2) is i, and (-1)^(r+1) is -(-1)^r.
    const { whole, rest } = splitExponent(e);
    if (whole % 2n !== 0n) coefficient = { num: -1n, den: 1n };
    if (rest.num === 1n && rest.den === 2n) parts.push(SX_I);
    else if (rest.num !== 0n) parts.push(rawPower(SX_NEG_ONE, sxRat(rest)));
  }
  const addBase = (n: bigint, sign: 1n | -1n): void => {
    for (const [p, k] of splitInteger(n)) {
      const { whole, rest } = splitExponent(bigRat(e.num * BigInt(k) * sign, e.den));
      coefficient = bigRatMul(coefficient, bigRatPow({ num: p, den: 1n }, Number(whole)));
      if (rest.num !== 0n) parts.push(rawPower(sxRat({ num: p, den: 1n }), sxRat(rest)));
    }
  };
  addBase(b.num < 0n ? -b.num : b.num, 1n);
  addBase(b.den, -1n);
  if (parts.length === 0) return sxRat(coefficient);
  if (parts.length === 1 && coefficient.num === 1n && coefficient.den === 1n) return parts[0];
  return sxMul(sxRat(coefficient), ...parts);
}

/** The positive rational content of a sum: `6*x + 4` has content 2. */
function sumContent(terms: readonly Sx[]): BigRat {
  let num = 0n;
  let den = 1n;
  for (const t of terms) {
    const { c } = sxSplitCoefficient(t);
    let a = num;
    let b = c.num < 0n ? -c.num : c.num;
    while (b !== 0n) [a, b] = [b, a % b];
    num = a;
    a = den;
    b = c.den;
    while (b !== 0n) [a, b] = [b, a % b];
    den = (den / a) * c.den;
  }
  return bigRat(num, den);
}

/** The canonical power `base^exp`. @throws SxDomainError for `0^(-1)` and similar. */
export function sxPow(base: Sx, exp: Sx): Sx {
  if (sxIsZeroNum(exp)) return SX_ONE;
  if (sxIsOneNum(exp)) return base;
  if (base.kind === 'num') {
    if (exp.kind === 'num') return numberPower(base.value, exp.value);
    if (sxIsOneNum(base)) return SX_ONE;
    if (sxIsZeroNum(base)) {
      if (sxIsPositive(exp)) return SX_ZERO;
      return rawPower(base, exp);
    }
    if (exp.kind === 'add' && exp.terms[0].kind === 'num') {
      // 2^(x + 3/2) is 2*2^(x + 1/2).
      const { whole, rest } = splitExponent(exp.terms[0].value);
      if (whole !== 0n) {
        return sxMul(
          numberPower(base.value, { num: whole, den: 1n }),
          sxPow(base, sxAdd(sxRat(rest), ...exp.terms.slice(1)))
        );
      }
    }
    const { num, den } = base.value;
    if (num > 0n) {
      if (num === 1n) return sxPow(sxRat({ num: den, den: 1n }), sxNeg(exp));
      if (den === 1n) {
        const { root, k } = perfectPower(num);
        if (k > 1) return sxPow(sxRat({ num: root, den: 1n }), sxMul(sxNum(k), exp));
      }
    }
    return rawPower(base, exp);
  }
  const n = sxInteger(exp);
  if (base.kind === 'sym' && base.name === 'i' && n !== null) {
    const unit = ((n % 4) + 4) % 4;
    return [SX_ONE, SX_I, SX_NEG_ONE, sxMul(SX_NEG_ONE, SX_I)][unit];
  }
  if (base.kind === 'call' && base.fn === 'exp') {
    if (n !== null || !sxHas(base, 'i')) return sxCall('exp', sxMul(base.args[0], exp));
  }
  if (base.kind === 'pow') {
    const inner = sxRational(base.exp);
    const small = inner !== null && inner.num > -inner.den && inner.num <= inner.den;
    if (n !== null || small || sxIsPositive(base.base)) {
      return sxPow(base.base, sxMul(base.exp, exp));
    }
  }
  if (base.kind === 'mul') {
    if (n !== null) return sxMul(...base.factors.map((f) => sxPow(f, exp)));
    const outside: Sx[] = [];
    const inside: Sx[] = [];
    for (const f of base.factors) {
      if (sxIsPositive(f)) outside.push(sxPow(f, exp));
      else if (f.kind === 'num' && f.value.num < 0n && f.value.num !== -f.value.den) {
        outside.push(sxPow(sxRat(bigRatNeg(f.value)), exp));
        inside.push(SX_NEG_ONE);
      } else inside.push(f);
    }
    if (outside.length > 0) {
      if (inside.length === 0) return sxMul(...outside);
      const rest = sxMul(...inside);
      return sxMul(
        ...outside,
        rest.kind === 'mul' || rest.kind === 'add' ? rawPower(rest, exp) : sxPow(rest, exp)
      );
    }
  }
  if (base.kind === 'add' && exp.kind === 'num') {
    const c = sumContent(base.terms);
    if (!(c.num === 1n && c.den === 1n)) {
      const inverse = bigRatDiv({ num: 1n, den: 1n }, c);
      return sxMul(sxPow(sxRat(c), exp), rawPower(rawAdd(distribute(inverse, base.terms)), exp));
    }
  }
  return rawPower(base, exp);
}

/** `sqrt(e)`. */
export function sxSqrt(e: Sx): Sx {
  return sxPow(e, SX_HALF);
}

// ---------------------------------------------------------------------------
// Function calls
// ---------------------------------------------------------------------------

function rawCall(fn: string, args: readonly Sx[]): Sx {
  return { kind: 'call', key: `(${fn} ${args.map((a) => a.key).join(' ')})`, fn, args };
}

/** The exact value of `cos(pi*r)` for `r` in `[0, 1/2]` with a short radical form. */
function specialCosine(r: BigRat): Sx | null {
  switch (`${r.num}/${r.den}`) {
    case '0/1':
      return SX_ONE;
    case '1/2':
      return SX_ZERO;
    case '1/3':
      return SX_HALF;
    case '1/4':
      return sxMul(SX_HALF, sxSqrt(SX_TWO));
    case '1/6':
      return sxMul(SX_HALF, sxSqrt(sxNum(3)));
    case '1/5':
      return sxAdd(sxNum(1, 4), sxMul(sxNum(1, 4), sxSqrt(sxNum(5))));
    case '2/5':
      return sxAdd(sxNum(-1, 4), sxMul(sxNum(1, 4), sxSqrt(sxNum(5))));
    case '1/12':
      return sxMul(sxNum(1, 4), sxAdd(sxSqrt(sxNum(6)), sxSqrt(SX_TWO)));
    case '5/12':
      return sxMul(sxNum(1, 4), sxAdd(sxSqrt(sxNum(6)), sxNeg(sxSqrt(SX_TWO))));
    default:
      return null;
  }
}

/** `cos(pi*r)` for a rational `r`, or null when it has no short radical form. */
function cosineOfPi(r: BigRat): Sx | null {
  let { num } = r;
  const { den } = r;
  num = ((num % (2n * den)) + 2n * den) % (2n * den);
  if (num > den) num = 2n * den - num;
  if (2n * num > den) {
    const s = specialCosine(bigRat(den - num, den));
    return s === null ? null : sxNeg(s);
  }
  return specialCosine(bigRat(num, den));
}

/** Split an angle into `pi*r + rest`. */
function splitPi(u: Sx): { r: BigRat; rest: Sx } {
  let r: BigRat = { num: 0n, den: 1n };
  const rest: Sx[] = [];
  for (const t of u.kind === 'add' ? u.terms : [u]) {
    const s = sxSplitCoefficient(t);
    if (s.rest !== null && s.rest.kind === 'sym' && s.rest.name === 'pi') r = bigRatAdd(r, s.c);
    else rest.push(t);
  }
  return { r, rest: sxAdd(...rest) };
}

/** True when the first coefficient of `e` is negative, so an odd function moves the sign out. */
export function sxHasLeadingMinus(e: Sx): boolean {
  if (e.kind === 'add') {
    const sorted = [...e.terms].sort(displayCompare);
    return sxHasLeadingMinus(sorted[0]);
  }
  return sxSplitCoefficient(e).c.num < 0n;
}

/** Order of terms for display: high powers of symbols first, constants last, numbers first. */
export function displayCompare(a: Sx, b: Sx): number {
  const ka = displayRank(a);
  const kb = displayRank(b);
  if (ka.constant !== kb.constant) return ka.constant ? 1 : -1;
  if (ka.constant) {
    if (a.kind === 'num') return -1;
    if (b.kind === 'num') return 1;
  }
  if (ka.degree !== kb.degree) return kb.degree - ka.degree;
  return ka.text < kb.text ? -1 : ka.text > kb.text ? 1 : 0;
}

function displayRank(e: Sx): { constant: boolean; degree: number; text: string } {
  const { rest } = sxSplitCoefficient(e);
  if (rest === null) return { constant: true, degree: 0, text: '' };
  let degree = 0;
  let constant = true;
  for (const f of rest.kind === 'mul' ? rest.factors : [rest]) {
    if (sxFreeSymbols(f).size === 0) continue;
    constant = false;
    if (f.kind === 'pow') {
      const p = sxRational(f.exp);
      if (p !== null && f.base.kind === 'sym') degree += bigRatToNumber(p);
    } else if (f.kind === 'sym') degree += 1;
  }
  return { constant, degree, text: rest.key };
}

const ODD_CALLS = new Set([
  'sin',
  'tan',
  'cot',
  'csc',
  'asin',
  'atan',
  'sinh',
  'tanh',
  'coth',
  'csch',
  'asinh',
  'atanh',
  'erf',
  'erfi',
  'sign',
  'Si',
]);
const EVEN_CALLS = new Set(['cos', 'sec', 'cosh', 'sech', 'abs']);

function trigCall(fn: 'sin' | 'cos', u: Sx): Sx | null {
  const { r, rest } = splitPi(u);
  if (sxIsZeroNum(rest)) {
    // sin(pi*r) = cos(pi*(1/2 - r))
    return cosineOfPi(fn === 'cos' ? r : bigRat(r.den - 2n * r.num, 2n * r.den));
  }
  if (r.num === 0n || (2n * r.num) % r.den !== 0n) return null;
  // A quarter turn count: sin(x + k*pi/2).
  const k = Number((((2n * r.num) / r.den) % 4n) + 4n) % 4;
  const phase = fn === 'cos' ? k + 1 : k;
  const s = sxCall('sin', rest);
  const c = sxCall('cos', rest);
  return [s, c, sxNeg(s), sxNeg(c)][phase % 4];
}

/** Inverse trigonometric values: `f(pi*r) = v` for the special angles. */
const INVERSE_ANGLES: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 12],
  [1, 6],
  [1, 5],
  [1, 4],
  [1, 3],
  [2, 5],
  [5, 12],
  [1, 2],
];

function inverseTrig(fn: 'asin' | 'atan', u: Sx): Sx | null {
  if (sxFreeSymbols(u).size > 0) return null;
  for (const [n, d] of INVERSE_ANGLES) {
    const angle = sxMul(sxNum(n, d), SX_PI);
    const s = sxCall('sin', angle);
    if (fn === 'asin') {
      if (s.key === u.key) return angle;
      continue;
    }
    if (d === 2 || (d !== 4 && d !== 3 && d !== 6 && n !== 0)) continue;
    const value =
      n === 0 ? SX_ZERO : d === 4 ? SX_ONE : sxPow(sxNum(3), sxNum(d === 3 ? 1 : -1, 2));
    if (value.key === u.key) return angle;
  }
  return null;
}

function gammaValue(u: Sx): Sx | null {
  const r = sxRational(u);
  if (r === null) return null;
  if (r.den === 1n) {
    if (r.num <= 0n) throw new SxDomainError('gamma has a pole at a non-positive integer');
    if (r.num > 500n) return null;
    let f = 1n;
    for (let k = 2n; k < r.num; k++) f *= k;
    return sxNum(f);
  }
  if (r.den === 2n && r.num < 400n && r.num > -400n) {
    // gamma(z + 1) = z*gamma(z) from gamma(1/2) = sqrt(pi).
    let value: BigRat = { num: 1n, den: 1n };
    for (let n = 1n; n < r.num; n += 2n) value = bigRatMul(value, bigRat(n, 2n));
    for (let n = 1n; n > r.num; n -= 2n) value = bigRatDiv(value, bigRat(n - 2n, 2n));
    return sxMul(sxRat(value), sxSqrt(SX_PI));
  }
  return null;
}

/** `zeta(n)` for an even `n >= 2` as a rational multiple of `pi^n`, by the recurrence of the values. */
function evenZeta(n: number): Sx {
  // zeta(2n) = sum_{k=1}^{n-1} zeta(2k)*zeta(2n-2k) / (n + 1/2)
  const c: BigRat[] = [{ num: 0n, den: 1n }, bigRat(1n, 6n)];
  for (let j = 2; j <= n / 2; j++) {
    let sum: BigRat = { num: 0n, den: 1n };
    for (let k = 1; k < j; k++) sum = bigRatAdd(sum, bigRatMul(c[k], c[j - k]));
    c.push(bigRatMul(sum, bigRat(2n, BigInt(2 * j + 1))));
  }
  return sxMul(sxRat(c[n / 2]), sxPow(SX_PI, sxNum(n)));
}

/** `polygamma(m, n)` for integers `m >= 1` and `n >= 1`: a zeta value minus a finite sum. */
function polygammaValue(m: number | null, n: number | null): Sx | null {
  if (m === null || n === null || m < 1 || m > 60) return null;
  if (n <= 0) throw new SxDomainError('polygamma has a pole at a non-positive integer');
  if (n > 200) return null;
  let f = 1n;
  for (let k = 2n; k <= BigInt(m); k++) f *= k;
  let sum: BigRat = { num: 0n, den: 1n };
  for (let k = 1n; k < BigInt(n); k++) sum = bigRatAdd(sum, bigRat(1n, k ** BigInt(m + 1)));
  const zeta = m % 2 === 1 ? evenZeta(m + 1) : rawCall('zeta', [sxNum(m + 1)]);
  return sxMul(sxNum(m % 2 === 1 ? f : -f), sxAdd(zeta, sxRat(bigRatNeg(sum))));
}

function logValue(u: Sx): Sx | null {
  if (u.kind === 'call' && u.fn === 'exp' && !sxHas(u, 'i')) return u.args[0];
  if (u.kind === 'num') {
    const { num, den } = u.value;
    if (num === 0n) throw new SxDomainError('log(0) has no finite value');
    if (num < 0n) return sxAdd(sxCall('log', sxRat(bigRatNeg(u.value))), sxMul(SX_I, SX_PI));
    if (num === 1n && den === 1n) return SX_ZERO;
    if (num < den) return sxNeg(sxCall('log', sxRat({ num: den, den: num })));
    if (den === 1n) {
      const { root, k } = perfectPower(num);
      if (k > 1) return sxMul(sxNum(k), sxCall('log', sxRat({ num: root, den: 1n })));
    }
    return null;
  }
  if (u.kind === 'sym' && u.name === 'i') return sxMul(SX_HALF, SX_I, SX_PI);
  if (u.kind === 'pow' && sxIsPositive(u.base) && !sxHas(u.exp, 'i')) {
    return sxMul(u.exp, sxCall('log', u.base));
  }
  if (u.kind === 'mul') {
    const outside = u.factors.filter(sxIsPositive);
    if (outside.length > 0) {
      const inside = u.factors.filter((f) => !sxIsPositive(f));
      const logs = outside.map((f) => sxCall('log', f));
      return inside.length === 0 ? sxAdd(...logs) : sxAdd(...logs, sxCall('log', sxMul(...inside)));
    }
  }
  return null;
}

function expValue(u: Sx): Sx | null {
  if (sxIsZeroNum(u)) return SX_ONE;
  // exp(a + c*log(b)) is exp(a)*b^c, and exp(i*pi*r) is a point of the unit circle.
  const outside: Sx[] = [];
  const inside: Sx[] = [];
  let turn: BigRat | null = null;
  for (const t of u.kind === 'add' ? u.terms : [u]) {
    const factors = t.kind === 'mul' ? t.factors : [t];
    const logs = factors.filter((f) => f.kind === 'call' && f.fn === 'log');
    if (logs.length === 1) {
      const [log] = logs;
      const others = factors.filter((f) => f !== log);
      if (
        others.every((f) => sxFreeSymbols(f).size === 0 && !sxHas(f, 'i')) ||
        others.length === 0
      ) {
        if (log.kind === 'call') {
          outside.push(sxPow(log.args[0], sxMul(...others)));
          continue;
        }
      }
    }
    if (factors.length <= 3 && sxHas(t, 'i') && sxHas(t, 'pi') && turn === null) {
      const r = sxRational(sxMul(t, sxPow(SX_PI, SX_NEG_ONE), sxNeg(SX_I)));
      if (r !== null) {
        const re = cosineOfPi(r);
        const im = cosineOfPi(bigRat(r.den - 2n * r.num, 2n * r.den));
        if (re !== null && im !== null) {
          turn = r;
          outside.push(sxAdd(re, sxMul(SX_I, im)));
          continue;
        }
      }
    }
    inside.push(t);
  }
  if (outside.length === 0) return null;
  return sxMul(...outside, inside.length === 0 ? SX_ONE : sxCall('exp', sxAdd(...inside)));
}

/** Names that mean another call. */
const CALL_ALIASES: Readonly<Record<string, string>> = {
  ln: 'log',
  arcsin: 'asin',
  arccos: 'acos',
  arctan: 'atan',
  Gamma: 'gamma',
  psi: 'digamma',
};

/** The canonical call `fn(...args)`, with exact values at special arguments. */
export function sxCall(name: string, ...args: Sx[]): Sx {
  const fn = CALL_ALIASES[name] ?? name;
  if (fn === 'mod' && args.length === 2 && args[1].kind === 'num' && args[1].value.num > 0n) {
    const [u, m] = args;
    return sxSub(u, sxMul(m, sxCall('floor', sxDiv(u, m))));
  }
  if (args.length === 1) {
    const u = args[0];
    switch (fn) {
      case 'sqrt':
        return sxSqrt(u);
      case 'square':
        return sxPow(u, SX_TWO);
      case 'cube':
        return sxPow(u, sxNum(3));
      case 'log2':
        return sxDiv(sxCall('log', u), sxCall('log', SX_TWO));
      case 'log10':
        return sxDiv(sxCall('log', u), sxCall('log', sxNum(10)));
      case 'log1p':
        return sxCall('log', sxAdd(SX_ONE, u));
      case 'expm1':
        return sxSub(sxCall('exp', u), SX_ONE);
      case 'cbrt':
        return sxHasLeadingMinus(u) && u.kind === 'num'
          ? sxNeg(sxPow(sxNeg(u), sxNum(1, 3)))
          : u.kind === 'num' || sxIsPositive(u)
            ? sxPow(u, sxNum(1, 3))
            : rawCall(fn, args);
      case 'exp':
        return expValue(u) ?? rawCall(fn, args);
      case 'log':
        return logValue(u) ?? rawCall(fn, args);
      case 'abs':
        if (u.kind === 'num') return u.value.num < 0n ? sxNeg(u) : u;
        if (sxIsPositive(u)) return u;
        break;
      case 'sign':
        if (u.kind === 'num') return sxNum(u.value.num > 0n ? 1 : u.value.num < 0n ? -1 : 0);
        if (sxIsPositive(u)) return SX_ONE;
        break;
      case 'factorial': {
        const n = sxInteger(u);
        if (n !== null && n <= 500) return gammaValue(sxNum(n + 1)) ?? rawCall(fn, args);
        break;
      }
      case 'gamma':
        return gammaValue(u) ?? rawCall(fn, args);
      case 'floor':
      case 'ceil':
        if (u.kind === 'num') {
          const { whole, rest } = splitExponent(u.value);
          return sxNum(fn === 'floor' || rest.num === 0n ? whole : whole + 1n);
        }
        break;
      case 'digamma': {
        const r = sxRational(u);
        if (r === null || r.num > 400n || r.num < -400n) break;
        if (r.den === 1n && r.num <= 0n) {
          throw new SxDomainError('digamma has a pole at a non-positive integer');
        }
        if (r.den > 2n || (r.num === 1n && r.den === 1n)) break;
        if (r.den === 2n && r.num === 1n) {
          // psi(1/2) = psi(1) - 2*log(2)
          return sxAdd(rawCall(fn, [SX_ONE]), sxMul(sxNum(-2), sxCall('log', SX_TWO)));
        }
        const down = bigRatAdd(r, { num: r.num > 0n ? -1n : 1n, den: 1n });
        return r.num > 0n
          ? sxAdd(sxCall(fn, sxRat(down)), sxRat(bigRatDiv({ num: 1n, den: 1n }, down)))
          : sxSub(sxCall(fn, sxRat(down)), sxRat(bigRatDiv({ num: 1n, den: 1n }, r)));
      }
      case 'zeta': {
        const n = sxInteger(u);
        if (n === 1) throw new SxDomainError('zeta has a pole at 1');
        if (n !== null && n >= 2 && n % 2 === 0 && n <= 60) return evenZeta(n);
        break;
      }
      case 'lambertW':
        if (sxIsZeroNum(u)) return SX_ZERO;
        if (u.kind === 'call' && u.fn === 'exp' && sxIsOneNum(u.args[0])) return SX_ONE;
        break;
      default:
        break;
    }
    if (ODD_CALLS.has(fn)) {
      if (sxIsZeroNum(u)) {
        if (fn === 'cot' || fn === 'csc' || fn === 'coth' || fn === 'csch') {
          throw new SxDomainError(`${fn}(0) has no finite value`);
        }
        return SX_ZERO;
      }
      if (sxHasLeadingMinus(u)) return sxNeg(sxCall(fn, sxNeg(u)));
    } else if (EVEN_CALLS.has(fn)) {
      if (sxIsZeroNum(u)) return fn === 'abs' ? SX_ZERO : SX_ONE;
      if (sxHasLeadingMinus(u)) return sxCall(fn, sxNeg(u));
    } else if (fn === 'erfc' && sxIsZeroNum(u)) return SX_ONE;
    if (fn === 'sin' || fn === 'cos') {
      const inverse = u.kind === 'call' ? u : null;
      if (inverse?.fn === (fn === 'sin' ? 'asin' : 'acos')) return inverse.args[0];
      if (inverse?.fn === (fn === 'sin' ? 'acos' : 'asin')) {
        return sxSqrt(sxSub(SX_ONE, sxPow(inverse.args[0], SX_TWO)));
      }
      if (inverse?.fn === 'atan') {
        const root = sxPow(sxAdd(SX_ONE, sxPow(inverse.args[0], SX_TWO)), sxNum(-1, 2));
        return fn === 'cos' ? root : sxMul(inverse.args[0], root);
      }
      return trigCall(fn, u) ?? rawCall(fn, args);
    }
    if (fn === 'tan' || fn === 'cot' || fn === 'sec' || fn === 'csc') {
      if (fn === 'tan' && u.kind === 'call' && u.fn === 'atan') return u.args[0];
      const { r, rest } = splitPi(u);
      if (sxIsZeroNum(rest)) {
        const c = sxCall('cos', u);
        const s = sxCall('sin', u);
        if (!(c.kind === 'call') && !(s.kind === 'call')) {
          const top = fn === 'tan' ? s : fn === 'cot' ? c : SX_ONE;
          const bottom = fn === 'tan' || fn === 'sec' ? c : s;
          if (bottom.kind === 'add') {
            return sxExpand(sxDiv(sxMul(top, conjugateSurd(bottom)), sxExpandSquare(bottom)));
          }
          return sxDiv(top, bottom);
        }
      } else if (r.den === 1n && r.num !== 0n && (fn === 'tan' || fn === 'cot')) {
        return sxCall(fn, rest);
      }
    }
    if (fn === 'asin' || fn === 'atan') return inverseTrig(fn, u) ?? rawCall(fn, args);
    if (fn === 'acos') {
      if (sxHasLeadingMinus(u)) return sxSub(SX_PI, sxCall('acos', sxNeg(u)));
      const s = inverseTrig('asin', u);
      return s === null ? rawCall(fn, args) : sxSub(sxMul(SX_HALF, SX_PI), s);
    }
    if (fn === 'acosh' && sxIsOneNum(u)) return SX_ZERO;
    return rawCall(fn, args);
  }
  if (args.length === 2) {
    const [a, b] = args;
    if (fn === 'log') return sxDiv(sxCall('log', a), sxCall('log', b));
    if (fn === 'pow') return sxPow(a, b);
    if (fn === 'nthRoot') {
      const n = sxInteger(b);
      if (n === null || n % 2 === 0 || n < 0) return sxPow(a, sxPow(b, SX_NEG_ONE));
      if (n === 3) return sxCall('cbrt', a);
      // The odd root of a negative value is real, unlike the principal power.
      return sxMul(sxCall('sign', a), sxPow(sxCall('abs', a), sxNum(1, n)));
    }
    if (fn === 'polygamma') {
      if (sxIsZeroNum(a)) return sxCall('digamma', b);
      const value = polygammaValue(sxInteger(a), sxInteger(b));
      if (value !== null) return value;
    }
    if ((fn === 'besselJ' || fn === 'besselI') && sxIsZeroNum(b)) {
      const n = sxRational(a);
      if (n !== null && n.num >= 0n) return n.num === 0n ? SX_ONE : SX_ZERO;
    }
    if (fn === 'binomial' || fn === 'combinations') {
      const n = sxInteger(a);
      const k = sxInteger(b);
      if (n !== null && k !== null && n >= 0 && n <= 1000) {
        if (k < 0 || k > n) return SX_ZERO;
        let c = 1n;
        for (let j = 1; j <= k; j++) c = (c * BigInt(n - j + 1)) / BigInt(j);
        return sxNum(c);
      }
      return rawCall('combinations', args);
    }
  }
  return rawCall(fn, args);
}

/** The conjugate `a - b` of a two-term sum of constants. */
function conjugateSurd(e: SxSum): Sx {
  return sxAdd(e.terms[0], sxNeg(sxAdd(...e.terms.slice(1))));
}
/** `(a + b)*(a - b)` for a two-term sum of constants. */
function sxExpandSquare(e: SxSum): Sx {
  const a = e.terms[0];
  const b = sxAdd(...e.terms.slice(1));
  return sxSub(sxPow(a, SX_TWO), sxExpand(sxPow(b, SX_TWO)));
}

// ---------------------------------------------------------------------------
// Structure maps
// ---------------------------------------------------------------------------

/** Rebuild `e` with `fn` applied to each child. */
export function sxMapChildren(e: Sx, fn: (child: Sx) => Sx): Sx {
  switch (e.kind) {
    case 'num':
    case 'sym':
      return e;
    case 'add':
      return sxAdd(...e.terms.map(fn));
    case 'mul':
      return sxMul(...e.factors.map(fn));
    case 'pow':
      return sxPow(fn(e.base), fn(e.exp));
    case 'call':
      return sxCall(e.fn, ...e.args.map(fn));
  }
}

/** Replace each symbol that `values` names. */
export function sxSubstitute(e: Sx, values: ReadonlyMap<string, Sx>): Sx {
  if (e.kind === 'sym') return values.get(e.name) ?? e;
  if (e.kind === 'num') return e;
  return sxMapChildren(e, (c) => sxSubstitute(c, values));
}

/** Replace the symbol `name` by `value`. */
export function sxReplaceSymbol(e: Sx, name: string, value: Sx): Sx {
  return sxSubstitute(e, new Map([[name, value]]));
}

/** Replace each subexpression whose key is in `values`. */
export function sxReplaceKeys(e: Sx, values: ReadonlyMap<string, Sx>): Sx {
  const hit = values.get(e.key);
  if (hit !== undefined) return hit;
  if (e.kind === 'num' || e.kind === 'sym') return e;
  return sxMapChildren(e, (c) => sxReplaceKeys(c, values));
}

/** The largest number of terms that {@link sxExpand} builds. */
const EXPAND_TERM_LIMIT = 20_000;

/** Multiply out products and positive integer powers of sums. */
export function sxExpand(e: Sx): Sx {
  switch (e.kind) {
    case 'num':
    case 'sym':
      return e;
    case 'add':
      return sxAdd(...e.terms.map(sxExpand));
    case 'call':
      return sxCall(e.fn, ...e.args.map(sxExpand));
    case 'pow': {
      const base = sxExpand(e.base);
      const exp = sxExpand(e.exp);
      const n = sxInteger(exp);
      if (base.kind === 'add' && n !== null && n > 1 && n <= 200) {
        let out: Sx = SX_ONE;
        for (let k = 0; k < n; k++) out = sxExpandProduct(out, base);
        return out;
      }
      const p = sxPow(base, exp);
      return p.kind === 'mul' ? sxExpand(p) : p;
    }
    case 'mul': {
      let out: Sx = SX_ONE;
      for (const f of e.factors) out = sxExpandProduct(out, sxExpand(f));
      return out;
    }
  }
}

function sxExpandProduct(a: Sx, b: Sx): Sx {
  const left = a.kind === 'add' ? a.terms : [a];
  const right = b.kind === 'add' ? b.terms : [b];
  if (left.length === 1 && right.length === 1) return sxMul(a, b);
  if (left.length * right.length > EXPAND_TERM_LIMIT) {
    throw new RangeError('the expanded expression has too many terms');
  }
  const products: Sx[] = [];
  for (const x of left) for (const y of right) products.push(sxMul(x, y));
  const again = products.some((p) => p.kind === 'mul' && p.factors.some((f) => f.kind === 'add'));
  return again ? sxAdd(...products.map(reexpand)) : sxAdd(...products);
}

/** A product of two powers can leave a plain sum as a factor: `(a+b)^(1/2)*(a+b)^(1/2)`. */
function reexpand(p: Sx): Sx {
  return p.kind === 'mul' && p.factors.some((f) => f.kind === 'add') ? sxExpand(p) : p;
}
