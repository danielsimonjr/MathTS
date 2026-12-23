/**
 * Closed forms of finite and infinite sums (#1622).
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import { binomialBig, factorialBig } from '../symbolic-kernel/bigint-helpers.js';
import {
  type Kx,
  SX_EULER_GAMMA as EULER_GAMMA,
  SX_HALF as HALF,
  SX_INF as INF,
  SX_MINUS_INF as MINUS_INF,
  SX_ONE as ONE,
  SX_ZERO as ZERO,
  bernoulliRat,
  containsSym,
  fromRat,
  intValue,
  isIntegerNode,
  isZeroNode,
  kxAdd as add,
  kxDiv as div,
  kxFn as fn,
  kxMul as mul,
  kxNeg as neg,
  kxNum as num,
  kxPow as pow,
  kxPowi as powi,
  kxSub as sub,
  kxSym as sym,
} from '../symbolic-kernel/nodes.js';
import {
  linearParts,
  mapChildren,
  numericValue,
  kxSubstitute,
  kxDerivative,
  kxExpand,
  replaceNode,
} from '../symbolic-kernel/ops.js';
import { decideSign, partialFractionsOf, poleNode } from '../symbolic-kernel/partial-fractions.js';
import { isZeroKx, kxSimplify } from '../symbolic-kernel/ratio.js';
import { toText } from '../symbolic-kernel/text.js';
import { shortestForm } from '../integral-transforms/pieces.js';
import { definiteDifference, gosperAntidifference } from './gosper.js';
import { powerSeriesCore } from './power-series.js';
import { type SequenceTerm, readSequenceTerms, termAt, termNode } from './sequence-terms.js';

/** A sum with numeric ends and at most this many terms is added term by term. */
const DIRECT_LIMIT = 1000;

/** `B(k)` with `B(k + 1) - B(k) = k^p`: the Bernoulli polynomial over `p + 1`. */
function powerAntidifference(p: number, K: Kx): Kx {
  const m = p + 1;
  const terms: Kx[] = [];
  for (let j = 0; j < m; j++) {
    const b = bernoulliRat(j);
    if (b.n !== 0n) terms.push(mul(num(binomialBig(m, j)), fromRat(b), powi(K, m - j)));
  }
  return mul(num(1n, m), add(...terms));
}

/** `q(k)` with `r^(k+1) q(k+1) - r^k q(k) = r^k k^p` for `r != 1`. */
function geometricAntidifference(p: number, r: Kx, K: Kx): Kx {
  const gap = sub(r, ONE);
  const q: Kx[] = [];
  for (let j = p; j >= 0; j--) {
    // The coefficient of k^j: (r - 1) q_j + r sum_{i>j} C(i, j) q_i = [j = p].
    const higher = q.map((c, at) => mul(num(binomialBig(p - at, j)), c));
    q.push(kxSimplify(div(sub(j === p ? ONE : ZERO, mul(r, add(...higher))), gap)));
  }
  return add(...q.map((c, at) => mul(c, powi(K, p - at))));
}

/** The antidifference of `sum of c/(k + a)^m`, with the poles that differ by integers joined. */
function reciprocalAntidifference(
  parts: ReadonlyArray<{ a: Kx; coefficients: readonly Kx[] }>,
  K: Kx
): Kx {
  const groups: Array<{ a: Kx; members: Array<{ shift: number; coefficients: readonly Kx[] }> }> =
    [];
  for (const { a, coefficients } of parts) {
    const g = groups.find((x) => intValue(kxExpand(sub(a, x.a))) !== null);
    if (g) g.members.push({ shift: intValue(kxExpand(sub(a, g.a)))!, coefficients });
    else groups.push({ a, members: [{ shift: 0, coefficients }] });
  }
  const out: Kx[] = [];
  for (const { a, members } of groups) {
    const least = Math.min(...members.map((m) => m.shift));
    const base = add(K, a, num(least));
    const order = Math.max(...members.map((m) => m.coefficients.length));
    for (let m = 1; m <= order; m++) {
      const total: Kx[] = [];
      for (const { shift, coefficients } of members) {
        const c = coefficients[m - 1] ?? ZERO;
        if (isZeroNode(c)) continue;
        total.push(c);
        // F(k + j) = F(k) + sum of the first j terms.
        for (let i = 0; i < shift - least; i++) out.push(mul(c, powi(add(base, num(i)), -m)));
      }
      const c = kxSimplify(add(...total));
      const scale = num(m % 2 === 1 ? 1n : -1n, factorialBig(m - 1));
      if (!isZeroNode(c)) out.push(mul(c, scale, fn('polygamma', num(m - 1), base)));
    }
  }
  return add(...out);
}

/** `F(k)` with `F(k + 1) - F(k) = term(k)`, without the window of the term. */
function termAntidifference(t: SequenceTerm, k: string): Kx {
  const K = sym(k);
  const fail = (): NoClosedFormError =>
    new NoClosedFormError(`no rule for the sum of ${toText(termNode(t, k))}`);
  if (t.gammas.length === 0 && t.rest.key === '1') {
    const form = partialFractionsOf(t.R, k);
    if (form !== null) {
      const plain = t.r.key === '1';
      const parts = form.parts.map(({ pole, coefficients }) => ({
        a: neg(poleNode(pole)),
        coefficients,
      }));
      if (plain || parts.length === 0) {
        const polynomial = form.polynomial.map((c, p) =>
          plain
            ? mul(c, powerAntidifference(p, K))
            : mul(c, pow(t.r, K), geometricAntidifference(p, t.r, K))
        );
        const rest = parts.length === 0 ? ZERO : reciprocalAntidifference(parts, K);
        return mul(t.c, add(...polynomial, rest));
      }
    }
  }
  if (t.rest.key === '1') {
    const T = gosperAntidifference(t, k);
    if (T !== null) return T;
  }
  const special = namedAntidifference(t, k);
  if (special !== null) return special;
  throw fail();
}

/** Antidifferences of `log(k + a)` and `harmonicNumber(k)` terms. */
function namedAntidifference(t: SequenceTerm, k: string): Kx | null {
  const { rest } = t;
  if (rest.kind !== 'fn' || rest.args.length !== 1 || t.gammas.length > 0 || t.r.key !== '1') {
    return null;
  }
  const K = sym(k);
  const l = linearParts(rest.args[0], k);
  if (l === null || l.a.key !== '1') return null;
  if (rest.name === 'log' && t.R.key === '1') return mul(t.c, fn('loggamma', add(K, l.b)));
  if (rest.name === 'harmonicNumber' && t.R.key === '1' && isZeroNode(l.b)) {
    // sum of H_k is k H_k - k, with H_k = H_(k-1) + 1/k.
    return mul(t.c, sub(mul(K, fn('harmonicNumber', K)), K));
  }
  return null;
}

/** `sum of k^p trig(b k)` terms without complex numbers, by derivatives in `b`. */
function waveSum(term: Kx, k: string, a: Kx, top: Kx): Kx | null {
  const waves = readSequenceTerms(term, k, false);
  const out: Kx[] = [];
  for (const t of waves) {
    if (t.rest.kind !== 'fn' || (t.rest.name !== 'sin' && t.rest.name !== 'cos')) return null;
    if (t.gammas.length > 0 || t.r.key !== '1' || t.lo || t.hi || t.point) return null;
    const l = linearParts(t.rest.args[0], k);
    const form = partialFractionsOf(t.R, k);
    if (l === null || form === null || form.parts.length > 0) return null;
    // sum of cos(b k + f) = sin(b N/2)/sin(b/2) cos(b (a + top)/2 + f), with N terms.
    const b = '__b';
    const B = sym(b);
    const half = mul(HALF, B);
    const count = add(sub(top, a), ONE);
    const ratio = div(fn('sin', mul(half, count)), fn('sin', half));
    const angle = add(mul(half, add(a, top)), l.b);
    let current: { sin: Kx; cos: Kx } = {
      sin: mul(ratio, fn('sin', angle)),
      cos: mul(ratio, fn('cos', angle)),
    };
    form.polynomial.forEach((c, p) => {
      if (p > 0) {
        // d/db sin(b k + f) = k cos(b k + f).
        current = {
          cos: kxDerivative(current.sin, b),
          sin: neg(kxDerivative(current.cos, b)),
        };
      }
      const value = current[(t.rest as Extract<Kx, { kind: 'fn' }>).name as 'sin' | 'cos'];
      out.push(mul(t.c, c, kxSubstitute(value, b, l.a)));
    });
  }
  return add(...out);
}

/** Write `digamma(n + 1)` of an integer symbol as `harmonicNumber(n) - eulerGamma`. */
export function useHarmonic(x: Kx): Kx {
  if (x.kind === 'num' || x.kind === 'sym') return x;
  const y = mapChildren(x, useHarmonic);
  if (y.kind !== 'fn' || y.name !== 'digamma') return y;
  const n = sub(y.args[0], ONE);
  if (n.kind === 'num' || !isIntegerNode(n)) return y;
  return sub(fn('harmonicNumber', n), EULER_GAMMA);
}

/** The first and last index of a term inside `[a, b]`; null when the window is empty. */
function clip(t: SequenceTerm, a: Kx, b: Kx): { lo: Kx; hi: Kx } | null {
  const order = (x: Kx, y: Kx): number => {
    if (y.key === 'Infinity') return -1;
    const s = decideSign(sub(x, y));
    if (s === null)
      throw new NoClosedFormError(`the order of ${toText(x)} and ${toText(y)} is unknown`);
    return s;
  };
  const lo = t.lo !== null && order(a, t.lo) < 0 ? t.lo : a;
  const hi = t.hi !== null && order(t.hi, b) < 0 ? t.hi : b;
  const gap = hi.key === 'Infinity' ? null : decideSign(sub(hi, lo));
  return gap === -1 ? null : { lo, hi };
}

/** True when the reciprocal gamma functions end the sum at `b` by themselves. */
function endsAt(t: SequenceTerm, b: Kx): boolean {
  return t.gammas.some(
    (g) => g.power < 0 && intValue(g.a) === -1 && isZeroNode(kxExpand(sub(sub(g.b, ONE), b)))
  );
}

/**
 * `sum of 1/(k! gamma(k + c) gamma(p - k) gamma(q - k))`, a product of two binomials, by the
 * theorem of Chu and Vandermonde. Null for a term of another form.
 */
function vandermondeSum(t: SequenceTerm): Kx | null {
  if (t.R.key !== '1' || t.r.key !== '1' || t.rest.key !== '1') return null;
  const up: Kx[] = [];
  const down: Kx[] = [];
  for (const { a, b, power } of t.gammas) {
    const step = intValue(a);
    if (power >= 0 || power < -2 || (step !== 1 && step !== -1)) return null;
    for (let j = 0; j < -power; j++) (step === 1 ? up : down).push(b);
  }
  const unit = up.findIndex((b) => b.key === '1');
  if (up.length !== 2 || down.length !== 2 || unit === -1) return null;
  const c = up[1 - unit];
  const [p, q] = down;
  const lower = [p, q, add(c, p, num(-1)), add(c, q, num(-1))].map((u) => fn('gamma', u));
  return mul(t.c, fn('gamma', add(c, p, q, num(-2))), powi(mul(...lower), -1));
}

/** `sum for k = a to b of f(k)` in closed form. `b` can be infinite. */
export function sumCore(f: Kx, k: string, a: Kx, b: Kx): Kx {
  if (isZeroNode(f)) return ZERO;
  const [first, last] = [intValue(a), intValue(b)];
  if (first !== null && last !== null) {
    // An empty range is 0, as in MATLAB for b = a - 1.
    if (last < first) return ZERO;
    if (last - first < DIRECT_LIMIT) return directSum(f, k, first, last);
  }
  if (b.key === 'Infinity') {
    if (a.key !== '(* -1 Infinity)') return infiniteSum(f, k, a);
    // A sum over all integers converges when its two halves do.
    const K = sym(k);
    const size = fn('abs', K).key;
    const right = infiniteSum(replaceNode(f, size, K), k, ZERO);
    const left = infiniteSum(kxSubstitute(replaceNode(f, size, neg(K)), k, neg(K)), k, ONE);
    if ([left, right].some((half) => containsSym(half, 'Infinity')) && left.key !== right.key) {
      throw new NoClosedFormError('the two halves of the sum do not both converge');
    }
    return left.key === 'Infinity' ? left : shortestForm(useHarmonic(add(left, right)));
  }
  if (a.key === '(* -1 Infinity)') return infiniteSum(kxSubstitute(f, k, neg(sym(k))), k, neg(b));
  const wave = waveSum(f, k, a, b);
  if (wave !== null) return shortestForm(wave);
  const out: Kx[] = [];
  for (const t of readSequenceTerms(f, k, true)) {
    if (t.point !== null) {
      const inside = decideSign(sub(t.point, a)) !== -1 && decideSign(sub(b, t.point)) !== -1;
      if (inside) out.push(termAt(t, k, t.point));
      continue;
    }
    const range = clip(t, a, b);
    if (range === null) continue;
    const bare = { ...t, lo: null, hi: null };
    if (isZeroNode(range.lo) && endsAt(t, range.hi)) {
      out.push(vandermondeSum(bare) ?? powerSeriesCore(termNode(bare, k), k, ONE));
      continue;
    }
    const F = termAntidifference(bare, k);
    out.push(definiteDifference(F, k, range.lo, add(range.hi, ONE)));
  }
  return shortestForm(useHarmonic(add(...out)));
}

function directSum(f: Kx, k: string, first: number, last: number): Kx {
  const terms: Kx[] = [];
  for (let j = first; j <= last; j++) {
    const value = kxSubstitute(f, k, num(j));
    if (containsSym(value, 'Infinity')) throw new RangeError(`the term at ${j} is not finite`);
    terms.push(value);
  }
  return shortestForm(add(...terms));
}

/** The antidifference `F` with `F(k + 1) - F(k) = f(k)`. */
export function antidifferenceCore(f: Kx, k: string): Kx {
  const out = readSequenceTerms(f, k, true).map((t) => {
    if (t.lo !== null || t.hi !== null || t.point !== null) {
      throw new NoClosedFormError('no antidifference for a step or an impulse');
    }
    return termAntidifference(t, k);
  });
  return shortestForm(add(...out));
}

/** The modulus of the base of a term against 1; a base with a parameter counts as below 1. */
function baseSize(r: Kx): number {
  const v = numericValue(r);
  return v === null ? NaN : Math.hypot(v.re, v.im);
}

/** `sum for k = a to infinity of f(k)`. */
function infiniteSum(f: Kx, k: string, a: Kx): Kx {
  const K = sym(k);
  const terms = readSequenceTerms(kxSubstitute(f, k, add(K, a)), k, true);
  const finite: Kx[] = [];
  const plain: SequenceTerm[] = [];
  const signs = new Set<number | null>();
  for (const t of terms) {
    if (t.point !== null || t.hi !== null) {
      finite.push(powerSeriesCore(windowed(t, k), k, ONE));
      continue;
    }
    if (t.rest.key !== '1') {
      throw new NoClosedFormError(`no rule for the sum of ${toText(termNode(t, k))}`);
    }
    if (t.gammas.length > 0) {
      const size = factorialGrowth(t);
      if (size > 0) signs.add(decideSign(t.c));
      else finite.push(gammaSum(t, k));
      continue;
    }
    const size = baseSize(t.r);
    const form = partialFractionsOf(t.R, k);
    if (form === null)
      throw new NoClosedFormError(`no rule for the sum of ${toText(termNode(t, k))}`);
    const near = Math.abs(size - 1) < 1e-14;
    if (size > 1 && !near) {
      signs.add(
        isZeroNode(sub(t.r, ONE)) || decideSign(t.r) === 1 ? leadSign(t, form.polynomial) : null
      );
      continue;
    }
    if (!near) {
      finite.push(powerSeriesCore(windowed(t, k), k, ONE));
      continue;
    }
    if (form.polynomial.length > 0 && !isZeroKx(t.R)) {
      signs.add(t.r.key === '1' ? leadSign(t, form.polynomial) : null);
      continue;
    }
    if (t.r.key === '1') plain.push(t);
    else finite.push(waveReciprocal(t, k, form.parts));
  }
  if (plain.length > 0) {
    const value = reciprocalSum(add(...plain.map((t) => mul(windowed(t, k), ONE))), k);
    if (typeof value === 'number' || value === null) signs.add(value);
    else finite.push(value);
  }
  if (signs.size > 0) {
    const [only] = signs;
    if (signs.size === 1 && only === 1) return INF;
    if (signs.size === 1 && only === -1) return MINUS_INF;
    throw new NoClosedFormError('the sum does not converge');
  }
  return shortestForm(add(...finite));
}

function windowed(t: SequenceTerm, k: string): Kx {
  const K = sym(k);
  if (t.point !== null) return mul(termNode(t, k), fn('kroneckerDelta', K, t.point));
  const lo = t.lo === null ? ONE : fn('unitStep', sub(K, t.lo));
  const hi = t.hi === null ? ONE : fn('unitStep', sub(t.hi, K));
  return mul(termNode(t, k), lo, hi);
}

function leadSign(t: SequenceTerm, polynomial: readonly Kx[]): number | null {
  const lead = polynomial.length > 0 ? polynomial[polynomial.length - 1] : ONE;
  return decideSign(mul(t.c, lead));
}

/** The power `m` of the growth `k!^m` of the gamma factors. */
function factorialGrowth(t: SequenceTerm): number {
  return t.gammas.reduce((s, g) => s + g.power * (numericValue(g.a)?.re ?? 0), 0);
}

/** An infinite sum with gamma factors: a series with a known sum, or Gosper's telescoping. */
function gammaSum(t: SequenceTerm, k: string): Kx {
  try {
    return powerSeriesCore(windowed(t, k), k, ONE);
  } catch (error) {
    if (!(error instanceof NoClosedFormError) || factorialGrowth(t) >= 0) throw error;
    const T = gosperAntidifference({ ...t, lo: null }, k);
    if (T === null) throw error;
    // The terms fall faster than any geometric sequence, and so does T.
    return neg(kxSubstitute(T, k, t.lo ?? ZERO));
  }
}

/** `sum for k >= 0 of R(k)` for a rational `R`; a number is the sign of a divergent sum. */
function reciprocalSum(R: Kx, k: string): Kx | number | null {
  const [t, ...more] = readSequenceTerms(R, k, true);
  if (t === undefined) return ZERO;
  if (more.length > 0) {
    return add(
      ...[t, ...more].map((s) => {
        const value = reciprocalSum(windowed(s, k), k);
        if (typeof value === 'number' || value === null) {
          throw new NoClosedFormError('the sum does not converge');
        }
        return value;
      })
    );
  }
  const shifted = t.lo === null ? t.R : kxSubstitute(t.R, k, add(sym(k), t.lo));
  const form = partialFractionsOf(shifted, k);
  if (form === null) throw new NoClosedFormError(`no rule for the sum of ${toText(R)}`);
  const total = kxSimplify(add(...form.parts.map((p) => p.coefficients[0])));
  if (!isZeroNode(total)) return decideSign(mul(t.c, total));
  const out: Kx[] = [];
  for (const { pole, coefficients } of form.parts) {
    const a = neg(poleNode(pole));
    const at = intValue(a);
    if (at !== null && at <= 0) throw new RangeError(`the term at index ${-at} is not finite`);
    coefficients.forEach((c, i) => {
      if (isZeroNode(c)) return;
      // sum of 1/(k + a)^m = (-1)^m polygamma(m - 1, a)/(m - 1)!.
      const scale = num(i % 2 === 0 ? -1n : 1n, factorialBig(i));
      out.push(mul(c, scale, fn('polygamma', num(i), a)));
    });
  }
  return mul(t.c, reflectDigamma(add(...out)));
}

/** `f(z + n) - f(z)` for `f(z + 1) - f(z) = 1/z`. */
function reciprocalHead(z: Kx, n: number): Kx {
  const head = Array.from({ length: Math.abs(n) }, (_, s) =>
    powi(add(z, num(n > 0 ? s : -s - 1)), -1)
  );
  return n > 0 ? add(...head) : neg(add(...head));
}

/**
 * Join the terms `c digamma(z)`. Arguments that differ by an integer become one term, and
 * `digamma(1 - z) - digamma(z) = pi cot(pi z)` removes the pairs of a sum over `k^2 + a`.
 */
function reflectDigamma(x: Kx): Kx {
  const waves: Array<{ c: Kx; z: Kx }> = [];
  const out: Kx[] = [];
  for (const t of x.kind === 'add' ? x.args : [x]) {
    const factors = t.kind === 'mul' ? t.args : [t];
    const f = factors.find((y) => y.kind === 'fn' && y.name === 'digamma');
    if (f === undefined || f.kind !== 'fn') {
      out.push(t);
      continue;
    }
    const c = mul(...factors.filter((y) => y !== f));
    const z = f.args[0];
    const same = waves.findIndex((w) => intValue(kxSimplify(sub(z, w.z))) !== null);
    if (same < 0) {
      waves.push({ c, z });
      continue;
    }
    const n = intValue(kxSimplify(sub(z, waves[same].z)))!;
    out.push(mul(c, reciprocalHead(waves[same].z, n)));
    waves[same].c = add(waves[same].c, c);
  }
  for (let i = 0; i < waves.length; i++) {
    for (let j = i + 1; j < waves.length; j++) {
      const [p, q] = [waves[i], waves[j]];
      const n = intValue(kxSimplify(add(p.z, q.z)));
      if (n === null || Math.abs(n) > 60 || isZeroKx(p.c)) continue;
      // digamma(n - z) = digamma(z) + pi cot(pi z) + the head from 1 - z to n - z.
      const move = add(
        mul(sym('pi'), cotangent(mul(sym('pi'), p.z))),
        reciprocalHead(sub(ONE, p.z), n - 1)
      );
      out.push(mul(q.c, move));
      p.c = add(p.c, q.c);
      waves.splice(j, 1);
      j--;
    }
  }
  for (const { c, z } of waves) if (!isZeroKx(c)) out.push(mul(c, fn('digamma', z)));
  return add(...out);
}

/** `cot(u)`, with `cot(i v) = -i coth(v)`. */
export function cotangent(u: Kx): Kx {
  const over = kxExpand(div(u, sym('i')));
  if (containsSym(u, 'i') && !containsSym(over, 'i')) return neg(mul(sym('i'), fn('coth', over)));
  const shift = kxExpand(u);
  if (shift.kind === 'add' && containsSym(shift, 'i')) {
    const real = shift.args.filter((x) => !containsSym(x, 'i'));
    const halfTurns = intValue(kxExpand(div(mul(num(2), add(...real)), sym('pi'))));
    const rest = sub(shift, add(...real));
    if (halfTurns !== null && halfTurns % 2 === 0) return cotangent(rest);
    // cot(pi/2 + i v) = -tan(i v) = -i tanh(v).
    if (halfTurns !== null) return neg(mul(sym('i'), fn('tanh', kxExpand(div(rest, sym('i'))))));
  }
  return div(fn('cos', u), fn('sin', u));
}

/** `sum of r^k c/(k + a)^m` for `|r| = 1`, `r != 1`. */
function waveReciprocal(
  t: SequenceTerm,
  k: string,
  parts: ReadonlyArray<{ pole: Parameters<typeof poleNode>[0]; coefficients: readonly Kx[] }>
): Kx {
  if (t.r.key !== '-1' || t.lo !== null) return powerSeriesCore(windowed(t, k), k, ONE);
  const out: Kx[] = [];
  for (const { pole, coefficients } of parts) {
    const a = neg(poleNode(pole));
    const at = intValue(a);
    if (at !== null && at <= 0) throw new RangeError(`the term at index ${-at} is not finite`);
    coefficients.forEach((c, i) => {
      if (isZeroNode(c)) return;
      // The even and the odd terms: 2^(-m) (S_m(a/2) - S_m((a + 1)/2)).
      const S = (z: Kx): Kx => fn('polygamma', num(i), z);
      const scale = num(i % 2 === 0 ? -1n : 1n, factorialBig(i) * 2n ** BigInt(i + 1));
      out.push(mul(c, scale, sub(S(mul(HALF, a)), S(mul(HALF, add(a, ONE))))));
    });
  }
  return mul(t.c, reflectDigamma(add(...out)));
}
