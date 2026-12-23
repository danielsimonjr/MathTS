/**
 * Linear recurrences with constant coefficients, and generating functions of a list (#1622).
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import {
  type ExactRat,
  RAT_ONE as ONE,
  makeRat,
  mpolyRatAdd as ratAdd,
  mpolyRatDiv as ratDiv,
  mpolyRatMul as ratMul,
  mpolyRatSub as ratSub,
} from '../symbolic-polynomial/exact-mpoly.js';
import {
  type Kx,
  SX_HALF,
  SX_ONE,
  fromRat,
  isZeroNode,
  ratValue,
  kxAdd,
  kxDiv,
  kxFn,
  kxMul,
  kxNeg,
  kxNum,
  kxPow,
  kxPowi,
  kxSub,
  kxSym,
  withSymbols,
} from '../symbolic-kernel/nodes.js';
import { fromPolynomial, kxSubstitute } from '../symbolic-kernel/ops.js';
import { kxSimplify } from '../symbolic-kernel/ratio.js';
import { parseKx, toText } from '../symbolic-kernel/text.js';
import { shortestForm } from '../integral-transforms/pieces.js';
import { requireTransformVariable } from '../integral-transforms/transform-input.js';
import { solveNodes } from '../symbolic-sums/gosper.js';
import { powerSeriesCore } from '../symbolic-sums/power-series.js';
import { linearFactors } from '../symbolic-sums/product-engine.js';

/** An entry of an exact list: a number, a big integer, or a text such as `'1/6'`. */
export type ExactEntry = number | bigint | string;

const ZERO = /* @__PURE__ */ makeRat(0n);

/** The simplest rational within one rounding error of a number. */
function nearestRational(x: number): ExactRat {
  if (Number.isInteger(x)) return makeRat(BigInt(x));
  let [p0, q0, p1, q1] = [0n, 1n, 1n, 0n];
  let rest = x;
  for (let j = 0; j < 40; j++) {
    const a = BigInt(Math.floor(rest));
    [p0, p1] = [p1, a * p1 + p0];
    [q0, q1] = [q1, a * q1 + q0];
    if (Number(p1) / Number(q1) === x) return makeRat(p1, q1);
    rest = 1 / (rest - Math.floor(rest));
    if (!Number.isFinite(rest)) break;
  }
  return makeRat(p1, q1);
}

function readList(list: unknown, caller: string, role: string): ExactRat[] {
  if (!Array.isArray(list)) throw new TypeError(`${caller}: ${role} must be an array`);
  return list.map((x: unknown, i) => {
    if (typeof x === 'bigint') return makeRat(x);
    if (typeof x === 'number') {
      if (!Number.isFinite(x)) throw new RangeError(`${caller}: ${role}[${i}] must be finite`);
      return nearestRational(x);
    }
    if (typeof x === 'string') {
      const q = ratValue(kxSimplify(parseKx(x, caller)));
      if (q !== null) return q;
    }
    throw new TypeError(`${caller}: ${role}[${i}] must be a rational number`);
  });
}

/** The shortest recurrence of a list by the Berlekamp-Massey algorithm over the rationals. */
function shortestRecurrence(s: readonly ExactRat[]): ExactRat[] {
  let C: ExactRat[] = [ONE];
  let B: ExactRat[] = [ONE];
  let L = 0;
  let m = 1;
  let b = ONE;
  for (let n = 0; n < s.length; n++) {
    let d = s[n];
    for (let i = 1; i <= L; i++) d = ratAdd(d, ratMul(C[i] ?? ZERO, s[n - i]));
    if (d.n === 0n) {
      m++;
      continue;
    }
    const f = ratDiv(d, b);
    const next = Array.from({ length: Math.max(C.length, B.length + m) }, (_, i) =>
      ratSub(C[i] ?? ZERO, i >= m ? ratMul(f, B[i - m] ?? ZERO) : ZERO)
    );
    if (2 * L <= n) {
      B = C;
      b = d;
      L = n + 1 - L;
      m = 1;
    } else m++;
    C = next;
  }
  return Array.from({ length: L }, (_, i) => {
    const c = C[i + 1] ?? ZERO;
    return { n: -c.n, d: c.d };
  });
}

function findKernel(s: readonly ExactRat[], maxOrder: number): ExactRat[] | null {
  const kernel = shortestRecurrence(s);
  return kernel.length <= maxOrder && 2 * kernel.length <= s.length ? kernel : null;
}

/**
 * The shortest linear recurrence that a list satisfies: the kernel `[c1, ..., cd]` with
 * `a(n) = c1 a(n - 1) + ... + cd a(n - d)`.
 *
 * The search is exact over the rational numbers. A number that is no integer stands for the
 * simplest fraction that rounds to it, so `1/3` is exact. Like in the Wolfram Language, a list
 * with fewer than `2 d` entries does not prove a recurrence of order `d`.
 *
 * @param list - the entries
 * @param maxOrder - the largest order to accept, default unlimited
 * @returns the kernel, or `null` when the list has no such recurrence
 *
 * @example
 * FindLinearRecurrence([1, 1, 2, 3, 5, 8]) // [1, 1]
 * FindLinearRecurrence([1, 2, 6, 24, 120]) // null
 */
export function FindLinearRecurrence(
  list: readonly ExactEntry[],
  maxOrder = Infinity
): number[] | null {
  const caller = 'FindLinearRecurrence';
  if (typeof maxOrder !== 'number') throw new TypeError(`${caller}: maxOrder must be a number`);
  if (!(maxOrder >= 1)) throw new RangeError(`${caller}: maxOrder must be at least 1`);
  const s = readList(list, caller, 'the list');
  if (s.length === 0) throw new RangeError(`${caller}: the list is empty`);
  const kernel = findKernel(s, maxOrder);
  return kernel === null ? null : kernel.map((c) => Number(c.n) / Number(c.d));
}

/** The most entries of a list from {@link LinearRecurrence}. */
const MAX_LENGTH = 10_000_000;

/**
 * The terms of `a(n) = c1 a(n - 1) + ... + cd a(n - d)` from initial values.
 *
 * All entries as `bigint` give exact terms of any size. Numbers give rounded terms.
 *
 * @param kernel - the coefficients `[c1, ..., cd]`
 * @param init - the first `d` terms; with more entries, the last `d` start the recurrence
 * @param n - the number of terms, or `[first, last]` for a range of indices from 1
 * @returns the terms
 *
 * @example
 * LinearRecurrence([1, 1], [1, 1], 6) // [1, 1, 2, 3, 5, 8]
 * LinearRecurrence([1n, 1n], [1n, 1n], [100, 100]) // [354224848179261915075n]
 */
export function LinearRecurrence(
  kernel: readonly bigint[],
  init: readonly bigint[],
  n: number | readonly [number, number]
): bigint[];
export function LinearRecurrence(
  kernel: readonly number[],
  init: readonly number[],
  n: number | readonly [number, number]
): number[];
export function LinearRecurrence(
  kernel: readonly number[] | readonly bigint[],
  init: readonly number[] | readonly bigint[],
  n: number | readonly [number, number]
): number[] | bigint[] {
  const caller = 'LinearRecurrence';
  if (!Array.isArray(kernel) || !Array.isArray(init)) {
    throw new TypeError(`${caller}: the kernel and the initial values must be arrays`);
  }
  if (kernel.length === 0) throw new RangeError(`${caller}: the kernel is empty`);
  if (init.length < kernel.length) {
    throw new RangeError(`${caller}: ${kernel.length} initial values are necessary`);
  }
  const [first, last] = readRange(n, caller);
  const all: unknown[] = [...kernel, ...init];
  if (all.every((x) => typeof x === 'bigint')) {
    const [c, s] = [kernel as readonly bigint[], init as readonly bigint[]];
    return iterate(c, s, first, last, 0n, (a, b, x) => a + b * x);
  }
  if (!all.every((x) => typeof x === 'number')) {
    throw new TypeError(`${caller}: the entries must be all numbers or all big integers`);
  }
  const [c, s] = [kernel as readonly number[], init as readonly number[]];
  return iterate(c, s, first, last, 0, (a, b, x) => a + b * x);
}

function readRange(n: unknown, caller: string): [number, number] {
  const range = Array.isArray(n) ? (n as unknown[]) : [1, n];
  const [first, last] = range;
  if (range.length !== 2 || typeof first !== 'number' || typeof last !== 'number') {
    throw new TypeError(`${caller}: n must be a number or a pair of numbers`);
  }
  if (!Number.isInteger(first) || !Number.isInteger(last) || first < 1 || last > MAX_LENGTH) {
    throw new RangeError(`${caller}: the indices must be integers from 1 to ${MAX_LENGTH}`);
  }
  if (last < (Array.isArray(n) ? first : 0)) {
    throw new RangeError(`${caller}: the number of terms must not be negative`);
  }
  return [first, last];
}

function iterate<T>(
  kernel: readonly T[],
  init: readonly T[],
  first: number,
  last: number,
  zero: T,
  step: (sum: T, c: T, x: T) => T
): T[] {
  const d = kernel.length;
  const terms = init.slice(0, last);
  while (terms.length < last) {
    let sum = zero;
    for (let j = 0; j < d; j++) sum = step(sum, kernel[j], terms[terms.length - 1 - j]);
    terms.push(sum);
  }
  return terms.slice(first - 1);
}

/** The rational generating function of a list with a linear recurrence. */
function rationalGenerator(s: readonly ExactRat[], x: Kx): Kx | null {
  const kernel = findKernel(s, Infinity);
  if (kernel === null) return null;
  const d = kernel.length;
  if (d === 0) return kxSub(SX_ONE, SX_ONE);
  const bottom = [ONE, ...kernel.map((c) => ({ n: -c.n, d: c.d }))];
  const top = Array.from({ length: d }, (_, k) => {
    let c = ZERO;
    for (let j = 0; j <= k; j++) c = ratAdd(c, ratMul(bottom[j], s[k - j]));
    return c;
  });
  return kxDiv(fromPolynomial(top.map(fromRat), x), fromPolynomial(bottom.map(fromRat), x));
}

/** `product of (gamma(N + a)/gamma(a))^power`, with pairs `a`, `a + 1/2` joined to one function. */
function gammaRatios(roots: ReadonlyArray<{ a: Kx; power: number }>, N: Kx): Kx[] {
  const open = roots.flatMap(({ a, power }) =>
    Array.from({ length: Math.abs(power) }, () => ({ a, sign: Math.sign(power) }))
  );
  const parts: Kx[] = [];
  while (open.length > 0) {
    const { a, sign } = open.pop()!;
    const mate = open.findIndex(
      (r) => r.sign === sign && kxPowi(kxSub(r.a, a), 2).key === kxPowi(SX_HALF, 2).key
    );
    const ratio = (z: Kx, step: Kx): Kx => kxDiv(kxFn('gamma', kxAdd(step, z)), kxFn('gamma', z));
    if (mate === -1) {
      parts.push(kxPowi(ratio(a, N), sign));
      continue;
    }
    // Legendre: gamma(z) gamma(z + 1/2) = 2^(1 - 2 z) sqrt(pi) gamma(2 z).
    const [other] = open.splice(mate, 1);
    const low = kxSub(other.a, a).key === SX_HALF.key ? a : other.a;
    const joined = ratio(kxMul(kxNum(2), low), kxMul(kxNum(2), N));
    parts.push(kxPowi(kxMul(joined, kxPow(kxNum(4), kxNeg(N))), sign));
  }
  return parts;
}

/** The closed form of a list whose ratios `a(n + 1)/a(n)` are a rational function of `n`. */
function hypergeometricTerm(s: readonly ExactRat[], n: string): Kx | null {
  if (s.length < 5 || s.some((a) => a.n === 0n)) return null;
  const ratios = s.slice(1).map((a, i) => ratDiv(a, s[i]));
  const N = kxSym(n);
  for (let degree = 0; degree + 1 < ratios.length; degree++) {
    // P(j) - r(j) Q(j) = 0 with a monic Q, and one ratio more than unknowns.
    for (let up = 0; up <= degree; up++) {
      const down = degree - up;
      const unknowns = up + 1 + down;
      const rows = ratios.map((r, j) => {
        const power = (k: number): ExactRat => makeRat(BigInt(j) ** BigInt(k));
        return [
          ...Array.from({ length: up + 1 }, (_, k) => power(k)),
          ...Array.from({ length: down }, (_, k) => ratMul({ n: -r.n, d: r.d }, power(k))),
          ratMul(r, power(down)),
        ].map(fromRat);
      });
      const c = solveNodes(rows, unknowns);
      if (c === null) continue;
      const P = fromPolynomial(c.slice(0, up + 1), N);
      const Q = kxAdd(fromPolynomial(c.slice(up + 1), N), kxPowi(N, down));
      const factors = linearFactors(kxDiv(P, Q), n);
      if (factors === null) continue;
      return kxMul(fromRat(s[0]), kxPow(factors.lead, N), ...gammaRatios(factors.roots, N));
    }
  }
  return null;
}

function gcdInt(a: number, b: number): number {
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

/**
 * A generating function `sum of a(n) x^n` for the first terms `a(0), a(1), ...` of a sequence.
 *
 * The search finds rational functions (sequences with a linear recurrence) and the series whose
 * ratio of terms is a rational function of `n`, such as `exp(x)`, `(1 - x)^(-1/2)` and
 * `log(1 - x)`, also with zeros at regular places as in `sin(x)`. The rule must hold for all given entries, with more entries than free
 * coefficients. A number that is no integer stands for the simplest fraction that rounds to it.
 *
 * @param list - the entries
 * @param x - the variable
 * @returns the text of the generating function, or `null` when none is found
 *
 * @example
 * FindGeneratingFunction([1, 1, 2, 3, 5, 8, 13], 'x') // '1/(1 - x^2 - x)'
 * FindGeneratingFunction([1, 1, 1 / 2, 1 / 6, 1 / 24, 1 / 120], 'x') // 'exp(x)'
 */
export function FindGeneratingFunction(list: readonly ExactEntry[], x: string): string | null {
  const caller = 'FindGeneratingFunction';
  const v = requireTransformVariable(x, caller, 'the variable');
  const s = readList(list, caller, 'the list');
  if (s.length === 0) throw new RangeError(`${caller}: the list is empty`);
  const n = v === 'n' ? 'm' : 'n';
  return withSymbols({ variables: [v, n], integers: [n] }, () => {
    const x = kxSym(v);
    // A recurrence of half the length fits any list, so the rule needs fewer coefficients.
    if (2 * shortestRecurrence(s).length < s.length) {
      const rational = rationalGenerator(s, x);
      if (rational !== null) return toText(shortestForm(rational));
    }
    // A list such as 0, 1, 0, -1/6 has its entries at the indices first + j period.
    const support = s.flatMap((a, i) => (a.n === 0n ? [] : [i]));
    const first = support[0];
    const period = support.reduce((g, i) => gcdInt(g, i - first), 0) || 1;
    const f = hypergeometricTerm(
      s.filter((_, i) => i >= first && (i - first) % period === 0),
      n
    );
    if (f === null || isZeroNode(f)) return null;
    try {
      // The sum is analytic, so its form for x > 0, where sqrt(x^2) is x, holds everywhere.
      const p = kxSym('__p');
      const sum = shortestForm(kxMul(kxPowi(p, first), powerSeriesCore(f, n, kxPowi(p, period))));
      return toText(shortestForm(kxSubstitute(sum, '__p', x)));
    } catch (error) {
      if (error instanceof NoClosedFormError) return null;
      throw error;
    }
  });
}
