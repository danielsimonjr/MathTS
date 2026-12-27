/**
 * Integrals and sums to a chosen number of digits (#1619): MATLAB `vpaintegral` and `vpasum`.
 *
 * @packageDocumentation
 */
import { BigNumber } from '@danielsimonjr/mathts-core';
import { exactDefiniteIntegral } from '../antiderivative-rules/definite-integral.js';
import {
  exDiff,
  exReplace,
  exSubst,
  exTransform,
  exValue,
} from '../calculus-kernel/ex-calculus.js';
import {
  LimitUnknownError,
  EX_INFINITY,
  exExpansion,
  exInfinitySign,
  exLimitSide,
} from '../calculus-kernel/ex-limits.js';
import { exBernoulliNumbers } from '../calculus-kernel/ex-series.js';
import { exParse } from '../calculus-kernel/ex-text.js';
import {
  EX_NEG_ONE,
  EX_ONE,
  exAdd,
  exDiv,
  exHas,
  exInt,
  exIs,
  exMul,
  exNeg,
  exPow,
  exRat,
  exSym,
  exSymbols,
  exWalk,
  type Ex,
} from '../calculus-kernel/ex.js';
import type { SymInput } from '../symbolic-toolbox/expr-string.js';
import { variableName } from '../vector-fields/field-input.js';
import { compileBig, withDigits, type BigFunction } from './big-function.js';

/** Options of {@link vpaintegral} and {@link vpasum}. */
export interface VpaOptions {
  /** Significant digits of the result, 1 to 200 (default 32). */
  digits?: number;
}

/** Options of {@link vpaintegral}. */
export interface VpaIntegralOptions extends VpaOptions {
  /** Points inside the interval where the integrand or a derivative is singular. */
  breakpoints?: readonly SymInput[];
}

function readDigits(options: VpaOptions, caller: string): number {
  const d = options.digits ?? 32;
  if (typeof d !== 'number') throw new TypeError(`${caller}: digits must be a number`);
  if (!Number.isInteger(d) || d < 1 || d > 200) {
    throw new RangeError(`${caller}: digits must be an integer from 1 to 200, got ${d}`);
  }
  return d;
}

function requireOnly(e: Ex, x: string | null, caller: string): void {
  const free = exSymbols(e).find((s) => s !== x && s !== 'Infinity');
  if (free) throw new RangeError(`${caller}: the symbol ${free} has no value`);
}

/** The most levels of step halving; the last one has about 2^10 points per unit. */
const MAX_LEVEL = 10;

/**
 * A definite integral with arbitrary precision (MATLAB `vpaintegral`), by the double-exponential
 * rule. The ends can be infinite, and the integrand can be singular there.
 *
 * @param f - The integrand
 * @param variable - The integration variable
 * @param from - Lower bound; `'-Infinity'` is possible
 * @param to - Upper bound; `'Infinity'` is possible
 * @param options - Digits and interior break points
 * @returns The value as a decimal string with `digits` significant digits
 * @throws RangeError when the rule does not converge (a divergent or an endlessly oscillating
 *   integral, or a singular point that is not a break point), when the integrand is not real, or
 *   when it has a function without an arbitrary-precision rule
 *
 * @example
 * vpaintegral('exp(-x^2)', 'x', '-Infinity', 'Infinity')
 * // '1.7724538509055160272981674833411'
 * vpaintegral('log(x)*cos(x)', 'x', 0, 1, { digits: 50 })
 */
export function vpaintegral(
  f: SymInput,
  variable: string,
  from: SymInput,
  to: SymInput,
  options: VpaIntegralOptions = {}
): string {
  const caller = 'vpaintegral';
  const x = variableName(variable, caller);
  const digits = readDigits(options, caller);
  const e = exParse(f, caller);
  requireOnly(e, x, caller);
  const bounds = [from, ...(options.breakpoints ?? []), to].map((b) => {
    const at = exParse(b, caller);
    requireOnly(at, null, caller);
    if (exInfinitySign(at) === 0 && exValue(at) === null) {
      throw new RangeError(`${caller}: a bound is not a real number`);
    }
    return at;
  });
  // A square-root singularity needs abscissas that are eps^2 away from the end.
  return withDigits(2 * digits + 20, () => {
    const g = compileBig(e, [x], caller);
    const total = bounds
      .slice(1)
      .map((b, i) => doubleExponential((t) => g([t]), bounds[i], b, digits, caller))
      .reduce((a, b) => a.add(b));
    return decimalText(total, digits);
  });
}

/** The decimal text; the absolute error is about 10^(-digits - 10), so less than that is 0. */
function decimalText(v: BigNumber, digits: number): string {
  const floor = BigNumber.fromNumber(10).pow(-digits - 10);
  return v.abs().lessThan(floor) ? '0' : v.toSignificantDigits(digits).toString();
}

/** `∫_a^b f` by tanh-sinh, exp-sinh or sinh-sinh, with step halving. */
function doubleExponential(
  f: (t: BigNumber) => BigNumber,
  a: Ex,
  b: Ex,
  digits: number,
  caller: string
): BigNumber {
  const [sa, sb] = [exInfinitySign(a), exInfinitySign(b)];
  if (a.key === b.key) return new BigNumber(0);
  if (sa === 1 || sb === -1) return doubleExponential(f, b, a, digits, caller).negate();
  const value = (e: Ex): BigNumber => compileBig(e, [], caller)([]);
  const half = BigNumber.piAt(BigNumber.config().precision).div(2);
  const two = BigNumber.fromNumber(2);
  let node: (t: BigNumber) => { x: BigNumber; w: BigNumber };
  // sinh and cosh of t from one exponential
  const pair = (t: BigNumber): [BigNumber, BigNumber] => {
    const p = t.exp();
    const q = new BigNumber(1).div(p);
    return [p.sub(q).div(two), p.add(q).div(two)];
  };
  if (sa === 0 && sb === 0) {
    const [lo, hi] = [value(a), value(b)];
    const width = hi.sub(lo);
    node = (t) => {
      const [s, c] = pair(t);
      // 1/(1 + exp(2u)) is the distance to the nearer end, without cancellation.
      const near = new BigNumber(1).div(s.abs().mul(half).mul(2).exp().add(1));
      const d = width.mul(near);
      const w = width.mul(two).mul(half).mul(c).mul(near).mul(new BigNumber(1).sub(near));
      return { x: s.isNegative() ? lo.add(d) : hi.sub(d), w };
    };
  } else if (sa === 0 || sb === 0) {
    const end = value(sa === 0 ? a : b);
    node = (t) => {
      const [s, c] = pair(t);
      const d = half.mul(s).exp();
      return { x: sa === 0 ? end.add(d) : end.sub(d), w: half.mul(c).mul(d) };
    };
  } else {
    node = (t) => {
      const [s, c] = pair(t);
      const [S, C] = pair(half.mul(s));
      return { x: S, w: half.mul(c).mul(C) };
    };
  }
  const eps = BigNumber.fromNumber(10).pow(-digits - 12);
  const goal = BigNumber.fromNumber(10).pow(-digits - 1);
  const term = (t: BigNumber): BigNumber | null => {
    const { x, w } = node(t);
    if (w.isZero()) return null;
    const v = f(x);
    // An end point that rounding has reached
    return v.isNaN() || !v.isFinite() ? null : v.mul(w);
  };
  const center = term(new BigNumber(0));
  if (center === null) {
    throw new RangeError(`${caller}: the integrand is not a real number inside the interval`);
  }
  let sum = center;
  let last: BigNumber | null = null;
  let gap: BigNumber | null = null;
  for (let level = 0; level <= MAX_LEVEL; level++) {
    const h = new BigNumber(1).div(two.pow(level));
    const step = level === 0 ? 1 : 2;
    for (const side of [1, -1]) {
      let small = 0;
      for (let k = 1; ; k += step) {
        const t = h.mul(k * side);
        // sinh(7.2) * pi/2 = 1050: exp of it is far outside any digits that are allowed here
        if (t.abs().greaterThan(7.5)) break;
        const v = term(t);
        if (v === null) {
          if (t.abs().lessThan(2)) {
            throw new RangeError(`${caller}: the integrand is not a real number at an inner point`);
          }
          break;
        }
        sum = sum.add(v);
        small = v.abs().lessThan(sum.abs().add(1).mul(eps)) ? small + 1 : 0;
        // Closer to the middle, the integrand can still rise from a negligible value.
        if (small >= 3 && t.abs().greaterThan(3.5)) break;
      }
    }
    const now = sum.mul(h);
    if (last !== null) {
      const next = now.sub(last).abs();
      const size = now.abs().add(gap === null ? 1 : 0);
      const scale = size.greaterThan(eps) ? size : new BigNumber(1);
      // The number of correct digits doubles with each level.
      if (next.lessThan(scale.mul(goal)) || next.lessThan(eps)) return now;
      if (
        gap !== null &&
        level >= 5 &&
        next.mul(next).lessThan(scale.mul(scale).mul(goal).mul(eps))
      ) {
        return now;
      }
      gap = next;
    }
    last = now;
  }
  throw new RangeError(`${caller}: the integral does not converge to ${digits} digits`);
}

/** The most terms that are added one by one. */
const MAX_TERMS = 200000;

/**
 * A finite or infinite sum with arbitrary precision (MATLAB `vpasum`).
 *
 * An infinite sum uses direct addition for terms that decay exponentially, the Cohen–Rodriguez
 * Villegas–Zagier method for alternating terms, and the Euler–Maclaurin formula for terms that
 * decay like a power.
 *
 * @param f - The term
 * @param variable - The index
 * @param from - First index, an integer; `'-Infinity'` is possible
 * @param to - Last index, an integer; `'Infinity'` is possible
 * @param options - Digits
 * @returns The value as a decimal string with `digits` significant digits
 * @throws RangeError when the sum diverges or no method gives the digits
 *
 * @example
 * vpasum('1/k^2', 'k', 1, 'Infinity') // '1.644934066848226436472415166646'
 * vpasum('(-1)^k/(2*k + 1)', 'k', 0, 'Infinity', { digits: 40 })
 */
export function vpasum(
  f: SymInput,
  variable: string,
  from: SymInput,
  to: SymInput,
  options: VpaOptions = {}
): string {
  const caller = 'vpasum';
  const k = variableName(variable, caller);
  const digits = readDigits(options, caller);
  const e = exParse(f, caller);
  requireOnly(e, k, caller);
  const [a, b] = [from, to].map((v) => {
    const at = exParse(v, caller);
    if (exInfinitySign(at) === 0 && exInt(at) === null) {
      throw new RangeError(`${caller}: a bound must be an integer or infinite`);
    }
    return at;
  });
  return withDigits(digits + 25, () => {
    const total = sumOver(e, k, a, b, digits, caller);
    return total.isZero() ? '0' : total.toSignificantDigits(digits).toString();
  });
}

function sumOver(e: Ex, k: string, a: Ex, b: Ex, digits: number, caller: string): BigNumber {
  const [sa, sb] = [exInfinitySign(a), exInfinitySign(b)];
  if (sa === 1 || sb === -1) return new BigNumber(0);
  const mirrored = exSubst(e, { [k]: exNeg(exSym(k)) });
  if (sa === -1 && sb === 1) {
    return tailSum(e, k, 0, digits, caller).add(tailSum(mirrored, k, 1, digits, caller));
  }
  if (sa === -1) return tailSum(mirrored, k, -(exInt(b) ?? 0), digits, caller);
  if (sb === 1) return tailSum(e, k, exInt(a) ?? 0, digits, caller);
  const [first, last] = [exInt(a) ?? 0, exInt(b) ?? 0];
  if (last - first >= MAX_TERMS) {
    throw new RangeError(`${caller}: more than ${MAX_TERMS} terms`);
  }
  return partial(compileBig(e, [k], caller), first, last, caller);
}

function partial(g: BigFunction, first: number, last: number, caller: string): BigNumber {
  let s = new BigNumber(0);
  for (let i = first; i <= last; i++) s = s.add(termAt(g, i, caller));
  return s;
}

function termAt(g: BigFunction, i: number, caller: string): BigNumber {
  const v = g([new BigNumber(i)]);
  if (v.isNaN() || !v.isFinite()) {
    throw new RangeError(`${caller}: the term at ${i} is not a finite real number`);
  }
  return v;
}

/** `Σ_{k >= first} e(k)`. */
function tailSum(e: Ex, k: string, first: number, digits: number, caller: string): BigNumber {
  if (exIs(e, 0)) return new BigNumber(0);
  // Split off (-1)^k
  const sign = exPow(EX_NEG_ONE, exSym(k));
  const smooth = exReplace(e, new Map([[sign.key, EX_ONE]]));
  const alternating = exHas(e, k) && smooth.key !== e.key && isMultiple(e, smooth, sign);
  const h = alternating ? smooth : e;
  const g = compileBig(e, [k], caller);
  const ratio = limitOf(exDiv(exSubst(h, { [k]: exAdd(exSym(k), EX_ONE) }), h), k);
  if (ratio !== null) {
    const r = exInfinitySign(ratio) !== 0 ? Infinity : Math.abs(exValue(ratio) ?? NaN);
    if (r > 1 + 1e-12) throw new RangeError(`${caller}: the sum diverges`);
    if (r < 0.98) return geometric(g, first, r, digits, caller);
  }
  const zero = limitOf(h, k);
  if (zero !== null && !exIs(zero, 0)) throw new RangeError(`${caller}: the sum diverges`);
  if (alternating && zero !== null) return alternatingSum(h, k, first, digits, caller);
  if (!alternating) return eulerMaclaurin(e, k, first, digits, caller);
  throw new RangeError(`${caller}: no method for these terms`);
}

/** True when `e = smooth * (-1)^k`. */
function isMultiple(e: Ex, smooth: Ex, sign: Ex): boolean {
  return exMul(smooth, sign).key === e.key || exDiv(e, smooth).key === sign.key;
}

function limitOf(e: Ex, k: string): Ex | null {
  try {
    return exLimitSide(e, k, EX_INFINITY, 1);
  } catch (err) {
    if (err instanceof LimitUnknownError) return null;
    throw err;
  }
}

function geometric(
  g: BigFunction,
  first: number,
  r: number,
  digits: number,
  caller: string
): BigNumber {
  const eps = BigNumber.fromNumber(10)
    .pow(-digits - 6)
    .mul(1 - r);
  let s = new BigNumber(0);
  let small = 0;
  for (let i = first; i < first + MAX_TERMS; i++) {
    const t = termAt(g, i, caller);
    s = s.add(t);
    small = t.abs().lessThan(s.abs().mul(eps)) || (t.isZero() && !s.isZero()) ? small + 1 : 0;
    if (small >= 5) return s;
  }
  throw new RangeError(`${caller}: the terms decay too slowly`);
}

/** Algorithm 1 of Cohen, Rodriguez Villegas and Zagier (2000), after a stretch of plain terms. */
function alternatingSum(
  h: Ex,
  k: string,
  first: number,
  digits: number,
  caller: string
): BigNumber {
  const g = compileBig(h, [k], caller);
  const one = new BigNumber(1);
  const run = (skip: number, n: number): BigNumber => {
    let head = new BigNumber(0);
    for (let i = 0; i < skip; i++) {
      const t = termAt(g, first + i, caller);
      head = i % 2 === 0 ? head.add(t) : head.sub(t);
    }
    let d = new BigNumber(3).add(new BigNumber(8).sqrt()).pow(n);
    d = d.add(one.div(d)).div(2);
    let b = one.negate();
    let c = d.negate();
    let s = new BigNumber(0);
    for (let i = 0; i < n; i++) {
      c = b.sub(c);
      s = s.add(c.mul(termAt(g, first + skip + i, caller)));
      b = b.mul((i + n) * (i - n)).div(new BigNumber(i + 0.5).mul(i + 1));
    }
    const tail = s.div(d);
    return skip % 2 === 0 ? head.add(tail) : head.sub(tail);
  };
  const n = Math.ceil(1.31 * (digits + 8));
  const [p, q] = [run(10, n), run(24, n + 8)];
  const allowed = BigNumber.fromNumber(10).pow(-digits - 2);
  if (p.sub(q).abs().greaterThan(q.abs().add(allowed).mul(allowed))) {
    throw new RangeError(`${caller}: the alternating sum does not converge to ${digits} digits`);
  }
  return first % 2 === 0 ? q : q.negate();
}

/** `Σ_{k>=a} f = Σ_{k<N} f + ∫_N^∞ f + f(N)/2 - Σ B_2j/(2j)! f^(2j-1)(N)`. */
function eulerMaclaurin(
  e: Ex,
  k: string,
  first: number,
  digits: number,
  caller: string
): BigNumber {
  // The series converges when the integral of the leading term does.
  let lead: Ex | undefined;
  try {
    [lead] = exExpansion(e, k, EX_INFINITY, 1, 1);
  } catch (err) {
    if (!(err instanceof LimitUnknownError)) throw err;
  }
  if (lead === undefined) throw new RangeError(`${caller}: no method for these terms`);
  let waves = false;
  exWalk(lead, (n) => {
    if (n.k === 'fn' && (n.name === 'sin' || n.name === 'cos') && exHas(n, k)) waves = true;
  });
  if (waves) throw new RangeError(`${caller}: no method for oscillating terms`);
  const tail = exactDefiniteIntegral(lead, k, exRat(3), EX_INFINITY);
  if (tail.kind === 'divergent' || (tail.kind === 'exact' && exInfinitySign(tail.value) !== 0)) {
    throw new RangeError(`${caller}: the sum diverges`);
  }
  const g = compileBig(e, [k], caller);
  const eps = BigNumber.fromNumber(10).pow(-digits - 3);
  for (const N of [first + 20 + digits, first + 60 + 4 * digits]) {
    const start = Math.max(N, N - first);
    let s = partial(g, first, start - 1, caller);
    s = s.add(termAt(g, start, caller).div(2));
    s = s.add(integralFrom(e, k, start, digits, caller));
    const B = exBernoulliNumbers(40);
    let d = exDiff(e, k);
    let factor: Ex = exRat(1, 2);
    for (let j = 1; j <= 20; j++) {
      const t = termAt(compileBig(exMul(B[2 * j], factor, d), [k], caller), start, caller);
      s = s.sub(t);
      if (t.abs().lessThan(s.abs().add(eps).mul(eps))) return s;
      d = shortForm(exDiff(shortForm(exDiff(d, k)), k));
      factor = exDiv(factor, exRat((2 * j + 1) * (2 * j + 2)));
    }
  }
  throw new RangeError(`${caller}: the sum does not converge to ${digits} digits`);
}

function shortForm(e: Ex): Ex {
  return exTransform(e, (n) => n);
}

/** `∫_start^∞ e`, in closed form when there is one with arbitrary-precision functions. */
function integralFrom(e: Ex, k: string, start: number, digits: number, caller: string): BigNumber {
  const exact = exactDefiniteIntegral(e, k, exRat(start), EX_INFINITY);
  if (exact.kind === 'exact') {
    try {
      return compileBig(exact.value, [], caller)([]);
    } catch (err) {
      if (!(err instanceof RangeError)) throw err;
    }
  }
  return withDigits(2 * digits + 20, () => {
    const g = compileBig(e, [k], caller);
    return doubleExponential((t) => g([t]), exRat(start), EX_INFINITY, digits + 2, caller);
  });
}
