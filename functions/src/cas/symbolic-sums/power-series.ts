/**
 * Closed forms of `sum for n >= 0 of f(n) x^n` (#1622). The Z-transform, the generating functions
 * and the infinite sums are this series at different `x`.
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import { factorialBig } from '../symbolic-kernel/bigint-helpers.js';
import {
  type Kx,
  SX_HALF as HALF,
  SX_ONE as ONE,
  SX_TWO as TWO,
  SX_ZERO as ZERO,
  containsSym,
  intValue,
  isZeroNode,
  ratValue,
  signOf,
  splitCoeff,
  kxAdd as add,
  kxDiv as div,
  kxExp as exp,
  kxFn as fn,
  kxMul as mul,
  kxNeg as neg,
  kxNum as num,
  kxPow as pow,
  kxPowi as powi,
  kxSqrt as sqrt,
  kxSub as sub,
  kxSym as sym,
} from '../symbolic-kernel/nodes.js';
import {
  fromPolynomial as polynomialNode,
  kxSubstitute,
  kxDerivative,
  kxExpand,
} from '../symbolic-kernel/ops.js';
import { decideSign, partialFractionsOf, poleNode } from '../symbolic-kernel/partial-fractions.js';
import { kxSimplify } from '../symbolic-kernel/ratio.js';
import { toText } from '../symbolic-kernel/text.js';
import { type SequenceTerm, readSequenceTerms, termAt, termNode } from './sequence-terms.js';

/** The image of an unknown sequence `y(n)`, by its name. */
export type UnknownImage = (y: string) => Kx;

/** The most terms that are written out in front of a shifted series. */
const HEAD_LIMIT = 200;

/** Stirling numbers of the second kind `S(p, 0..p)`. */
export function stirlingSecond(p: number): bigint[] {
  let row = [1n];
  for (let m = 1; m <= p; m++) {
    row = Array.from({ length: m + 1 }, (_, k) => {
      return (row[k] ?? 0n) * BigInt(k) + (k > 0 ? row[k - 1] : 0n);
    });
  }
  return row;
}

/** `sum for n >= 0 of n^p y^n`. */
export function geometricMoment(p: number, y: Kx): Kx {
  const u = sub(ONE, y);
  if (p === 0) return powi(u, -1);
  return add(
    ...stirlingSecond(p).map((s, k) => mul(num(s * factorialBig(k)), powi(y, k), powi(u, -(k + 1))))
  );
}

const DUMMY = '__y';

/** A base series `F(y)` and the operator `(y d/dy)^p`, which puts `n^p` in the sum. */
function withPowers(F: Kx, coefficients: readonly Kx[], y: Kx): Kx {
  const at = sym(DUMMY);
  let current = F;
  const out: Kx[] = [];
  coefficients.forEach((c, p) => {
    if (p > 0) current = kxSimplify(mul(at, kxDerivative(current, DUMMY)));
    out.push(mul(c, current));
  });
  return kxSimplify(kxSubstitute(add(...out), DUMMY, y));
}

/** True when the leading coefficient of a node is negative. */
const looksNegative = (x: Kx): boolean => signOf(x) === -1 || splitCoeff(x).q.n < 0n;

/** `sum of y^n / (n + a)^k` for `n >= first`, with an integer or half-integer `a`. */
function reciprocalSeries(a: Kx, k: number, y: Kx, first: number): Kx {
  const shift = intValue(a);
  if (shift !== null) {
    const start = first + shift;
    if (start < 1) throw new NoClosedFormError(`a term of the series is singular at n = ${-shift}`);
    const head = Array.from({ length: Math.min(start - 1, HEAD_LIMIT) }, (_, j) =>
      mul(powi(y, j + 1), num(1n, BigInt(j + 1) ** BigInt(k)))
    );
    const whole = k === 1 ? neg(fn('log', sub(ONE, y))) : fn('polylog', num(k), y);
    return mul(powi(y, -shift), sub(whole, add(...head)));
  }
  const twice = intValue(mul(TWO, a));
  if (twice === null || k !== 1) {
    throw new NoClosedFormError(`no rule for the terms y^n/(n + ${toText(a)})^${k}`);
  }
  // sum of y^n/(n + 1/2) is 2 atanh(sqrt(y))/sqrt(y).
  const half = (twice - 1) / 2;
  const negative = looksNegative(y);
  const root = sqrt(negative ? neg(y) : y);
  const whole = mul(TWO, fn(negative ? 'atan' : 'atanh', root), powi(root, -1));
  const start = first + half;
  const head: Kx[] = [];
  if (start >= 0) {
    for (let j = 0; j < start; j++) head.push(mul(powi(y, j), powi(add(num(j), HALF), -1)));
  } else {
    for (let j = start; j < 0; j++) head.push(neg(mul(powi(y, j), powi(add(num(j), HALF), -1))));
  }
  return mul(powi(y, -half), sub(whole, add(...head)));
}

/** Known series `sum for n >= 0 of (gamma factors) y^n` as a function of the dummy variable. */
function gammaSeries(term: SequenceTerm, y: Kx): { F: Kx; at: Kx } | null {
  const v = sym(DUMMY);
  const negative = looksNegative(y);
  const at = negative ? neg(y) : y;
  const sign = negative ? num(-1n) : ONE;
  const real = mul(sign, v);
  const root = sqrt(v);
  const g = [...term.gammas].sort((p, q) => p.power - q.power || (p.a.key < q.a.key ? -1 : 1));
  const is = (i: number, a: string, b: string | null, power: number): boolean =>
    g[i] !== undefined &&
    g[i].a.key === a &&
    (b === null || g[i].b.key === b) &&
    g[i].power === power;
  if (g.length === 1) {
    if (is(0, '1', '1', -1)) return { F: exp(real), at };
    if (is(0, '1', '1/2', -1)) {
      // sum of y^n/gamma(n + 1/2) = 1/sqrt(pi) + sqrt(y) exp(y) erf(sqrt(y)).
      const tail = negative
        ? neg(mul(root, exp(real), fn('erfi', root)))
        : mul(root, exp(real), fn('erf', root));
      return { F: add(powi(fn('gamma', HALF), -1), tail), at };
    }
    if (is(0, '1', '1', -2))
      return { F: fn(negative ? 'besselJ' : 'besselI', ZERO, mul(TWO, root)), at };
    if (is(0, '2', '1', -1)) return { F: fn(negative ? 'cos' : 'cosh', root), at };
    return null;
  }
  if (g.length === 2) {
    // gamma(n + a)/gamma(n + 1): the binomial series.
    if (is(0, '1', '1', -1) && g[1].a.key === '1' && g[1].power === 1) {
      const a = g[1].b;
      return { F: mul(fn('gamma', a), pow(sub(ONE, real), neg(a))), at };
    }
    // 1/(n! gamma(m - n + 1)): (1 + y)^m/gamma(m + 1).
    const down = g.find((q) => q.a.key === '1' && q.b.key === '1' && q.power === -1);
    const back = g.find((q) => q.a.key === '-1' && q.power === -1);
    if (down && back) {
      // The canonical argument is -n + b, with b = m + 1 up to the shift that R holds.
      const m = sub(back.b, ONE);
      return { F: mul(pow(add(ONE, real), m), powi(fn('gamma', back.b), -1)), at };
    }
    // (2n)!/(n!)^2: (1 - 4y)^(-1/2).
    if (is(0, '1', '1', -2) && is(1, '2', '1', 1)) {
      return { F: pow(sub(ONE, mul(num(4), real)), num(-1, 2)), at };
    }
  }
  return null;
}

/** Closed series of functions with a name. */
function namedSeries(rest: Kx, n: string, y: Kx): Kx | null {
  if (rest.kind !== 'fn' || rest.args.length !== 1 || rest.args[0].key !== n) return null;
  switch (rest.name) {
    case 'harmonicNumber':
      return neg(div(fn('log', sub(ONE, y)), sub(ONE, y)));
    case 'fibonacci':
      return div(y, sub(sub(ONE, y), powi(y, 2)));
    default:
      return null;
  }
}

/** `sum for n >= 0 of term(n) x^n`. */
function termSeries(term: SequenceTerm, n: string, x: Kx, unknown: UnknownImage | null): Kx {
  if (term.point !== null) {
    const k = intValue(term.point);
    if (k !== null && k < 0) return ZERO;
    const outside =
      (term.lo !== null && decideSign(sub(term.point, term.lo)) === -1) ||
      (term.hi !== null && decideSign(sub(term.hi, term.point)) === -1);
    if (outside) return ZERO;
    return mul(termAt(term, n, term.point), pow(x, term.point));
  }
  if (term.hi !== null) {
    const top = add(term.hi, ONE);
    const k = intValue(top);
    if (k !== null && k <= 0) return ZERO;
    return sub(
      termSeries({ ...term, hi: null }, n, x, unknown),
      termSeries({ ...term, hi: null, lo: top }, n, x, unknown)
    );
  }
  const first = term.lo === null ? 0 : intValue(term.lo);
  if (first === null || first > 0) {
    // Shift the window to 0, so that the head terms never appear.
    const start = term.lo!;
    if (first === null && decideSign(start) === null) {
      throw new NoClosedFormError(`the sign of ${toText(start)} is unknown`);
    }
    if (term.gammas.length === 0 && term.rest.key === '1') {
      const moved = readSequenceTerms(
        kxSubstitute(termNode(term, n), n, add(sym(n), start)),
        n,
        true
      );
      return mul(pow(x, start), add(...moved.map((t) => termSeries(t, n, x, unknown))));
    }
    if (first === null || first > HEAD_LIMIT)
      throw new NoClosedFormError('no rule for this window');
    const head = Array.from({ length: first }, (_, k) => mul(termAt(term, n, num(k)), powi(x, k)));
    return sub(termSeries({ ...term, lo: null }, n, x, unknown), add(...head));
  }
  const y = mul(term.r, x);
  if (term.rest.key !== '1') {
    const unknownPart = unknown === null ? null : unknownSeries(term, n, x, unknown);
    if (unknownPart !== null) return unknownPart;
    if (term.gammas.length > 0 && term.rest.key === `(fibonacci ${n})`) {
      // Binet's formula, with the golden ratio and its conjugate.
      const root = sqrt(num(5));
      const wave = (s: Kx): Kx => pow(mul(HALF, add(ONE, s)), sym(n));
      const bare = termNode({ ...term, rest: ONE }, n);
      const f = mul(bare, sub(wave(root), wave(neg(root))), powi(root, -1));
      return add(...readSequenceTerms(f, n, true).map((t) => termSeries(t, n, x, unknown)));
    }
    const named = namedSeries(term.rest, n, sym(DUMMY));
    if (named === null || term.gammas.length > 0) throw noRule(term, n);
    const p = partialFractionsOf(term.R, n);
    if (p === null || p.parts.length > 0) throw noRule(term, n);
    return mul(term.c, withPowers(named, p.polynomial, y));
  }
  const form = partialFractionsOf(term.R, n);
  if (form === null) throw noRule(term, n);
  if (term.gammas.length === 0) {
    const out = form.polynomial.map((c, p) => mul(c, geometricMoment(p, y)));
    for (const { pole, coefficients } of form.parts) {
      if (!isZeroNode(pole.im)) throw noRule(term, n);
      coefficients.forEach((c, k) => {
        if (!isZeroNode(c)) out.push(mul(c, reciprocalSeries(neg(poleNode(pole)), k + 1, y, 0)));
      });
    }
    return mul(term.c, add(...out));
  }
  if (form.parts.length > 0) {
    const absorbed = absorbPoles(term, n, x, unknown);
    if (absorbed !== null) return absorbed;
    throw noRule(term, n);
  }
  const known = gammaSeries(term, y);
  if (known === null) throw noRule(term, n);
  return mul(term.c, withPowers(known.F, form.polynomial, known.at));
}

const noRule = (term: SequenceTerm, n: string): NoClosedFormError =>
  new NoClosedFormError(`no rule for the series of ${toText(termNode(term, n))}`);

/**
 * A reciprocal factor next to a gamma function, such as `1/((n + 1) n!) = 1/(n + 1)!`. The sum over
 * `m = a*n + b` with a higher gamma function is known, and the head terms are subtracted.
 */
function absorbPoles(
  term: SequenceTerm,
  n: string,
  x: Kx,
  unknown: UnknownImage | null
): Kx | null {
  // 1/((2n + 1) (2n)!) = 1/(2n + 1)!: the odd series.
  const [g] = term.gammas;
  const N = sym(n);
  if (term.gammas.length === 1 && g.a.key === '2' && g.b.key === '1' && g.power === -1) {
    const R = kxSimplify(mul(term.R, add(mul(TWO, N), ONE)));
    const form = partialFractionsOf(R, n);
    if (form !== null && form.parts.length === 0) {
      const y = mul(term.r, x);
      const negative = looksNegative(y);
      const root = sqrt(sym(DUMMY));
      const F = div(fn(negative ? 'sin' : 'sinh', root), root);
      return mul(term.c, withPowers(F, form.polynomial, negative ? neg(y) : y));
    }
  }
  // 1/(n + 1) times the central binomial: (1 - sqrt(1 - 4y))/(2y).
  const [down, top] = [...term.gammas].sort((p, q) => p.power - q.power);
  if (
    term.gammas.length === 2 &&
    [down.a.key, down.b.key, down.power, top.a.key, top.b.key, top.power].join() === '1,1,-2,2,1,1'
  ) {
    const form = partialFractionsOf(term.R, n);
    const [part] = form?.parts ?? [];
    if (form && form.parts.length === 1 && part.coefficients.length === 1) {
      if (intValue(part.pole.re) !== -1 || !isZeroNode(part.pole.im)) return null;
      const y = mul(term.r, x);
      const root = sqrt(sub(ONE, mul(num(4), y)));
      const smooth = termSeries(
        { ...term, c: ONE, R: polynomialNode(form.polynomial, N) },
        n,
        x,
        null
      );
      const pole = mul(part.coefficients[0], sub(ONE, root), powi(mul(TWO, y), -1));
      return mul(term.c, add(form.polynomial.length > 0 ? smooth : ZERO, pole));
    }
  }
  const raised = absorbBinomialPoles(term, n, x);
  if (raised !== null) return raised;
  // Shift the index by j when 1/(n + 1)...(n + j) completes the factorial.
  const factorial = term.gammas.find((q) => q.a.key === '1' && q.b.key === '1' && q.power < 0);
  if (factorial === undefined) return null;
  const others = term.gammas.filter((q) => q !== factorial);
  for (let j = 1; j <= 12; j++) {
    // With m = n + j the term is a term in m without the poles.
    const moved = readSequenceTerms(kxSubstitute(termNode(term, n), n, sub(N, num(j))), n, true);
    if (moved.length !== 1) return null;
    const form = partialFractionsOf(moved[0].R, n);
    if (form === null) return null;
    if (form.parts.length > 0) continue;
    const head = Array.from({ length: j }, (_, k) => mul(termAt(moved[0], n, num(k)), powi(x, k)));
    if (head.some((h) => containsSym(h, 'Infinity'))) return null;
    if (others.length > 1) return null;
    const whole = termSeries(moved[0], n, x, unknown);
    return mul(powi(x, -j), sub(whole, add(...head)));
  }
  return null;
}

/**
 * `R(n) gamma(n + b)/n!` with simple poles of `R` at -1, ..., -s. With `m = n + s` the term is a
 * polynomial in `m` times `gamma(m + b - s)/m!`, a binomial series again.
 */
function absorbBinomialPoles(term: SequenceTerm, n: string, x: Kx): Kx | null {
  const [down, up] = [...term.gammas].sort((p, q) => p.power - q.power);
  if (term.gammas.length !== 2 || down.power !== -1 || up.power !== 1) return null;
  if (down.a.key !== '1' || down.b.key !== '1' || up.a.key !== '1') return null;
  if (ratValue(up.b) === null || intValue(up.b) !== null) return null;
  const form = partialFractionsOf(term.R, n);
  if (form === null) return null;
  let s = 0;
  for (const { pole, coefficients } of form.parts) {
    const at = isZeroNode(pole.im) ? intValue(pole.re) : null;
    if (at === null || at >= 0 || coefficients.length > 1) return null;
    s = Math.max(s, -at);
  }
  const M = sym(n);
  const falling = Array.from({ length: s }, (_, j) => sub(M, num(j)));
  const P = partialFractionsOf(
    kxSimplify(mul(kxSubstitute(term.R, n, sub(M, num(s))), ...falling)),
    n
  );
  if (P === null || P.parts.length > 0) return null;
  const b = sub(up.b, num(s));
  const y = mul(term.r, x);
  const F = mul(fn('gamma', b), pow(sub(ONE, sym(DUMMY)), neg(b)));
  const head = Array.from({ length: s }, (_, m) =>
    mul(
      polynomialNode(P.polynomial, num(m)),
      fn('gamma', add(num(m), b)),
      powi(y, m),
      num(1n, factorialBig(m))
    )
  );
  return mul(term.c, powi(y, -s), sub(withPowers(F, P.polynomial, y), add(...head)));
}

/** The series of `c y(n + k)` for an unknown sequence `y`. */
function unknownSeries(term: SequenceTerm, n: string, x: Kx, unknown: UnknownImage): Kx | null {
  const { rest } = term;
  if (rest.kind !== 'fn' || rest.args.length !== 1 || term.gammas.length > 0) return null;
  if (KNOWN_SEQUENCES.has(rest.name) || term.R.key !== '1' || term.r.key !== '1') return null;
  const k = intValue(kxExpand(sub(rest.args[0], sym(n))));
  if (k === null) return null;
  const y = (j: number): Kx => fn(rest.name, num(j));
  const terms: Kx[] = [];
  // sum of y(n + k) x^n = x^(-k) (Y - head) and the values before 0 for k < 0.
  for (let j = 0; j < k; j++) terms.push(neg(mul(y(j), powi(x, j - k))));
  for (let j = k; j < 0; j++) terms.push(mul(y(j), powi(x, j - k)));
  return mul(term.c, add(mul(powi(x, -k), unknown(rest.name)), ...terms));
}

const KNOWN_SEQUENCES = /* @__PURE__ */ new Set([
  ...['log', 'harmonicNumber', 'fibonacci', 'bernoulli', 'zeta', 'digamma', 'floor', 'ceil', 'mod'],
  ...['sin', 'cos', 'tan', 'exp', 'abs', 'sign', 'atan', 'erf', 'erfc', 'gamma', 'tanh', 'gcd'],
  ...['asin', 'acos', 'isPrime', 'eulerPhi', 'moebius', 'round', 'fix', 'sqrt', 'unitStep'],
]);

/** `sum for n >= 0 of f(n) x^n` in closed form, without a simplification of the result. */
export function powerSeriesCore(f: Kx, n: string, x: Kx, unknown: UnknownImage | null = null): Kx {
  return add(...readSequenceTerms(f, n, true).map((t) => termSeries(t, n, x, unknown)));
}
