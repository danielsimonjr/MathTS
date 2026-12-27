/**
 * Definite integrals in closed form (#1619): the antiderivative at the ends as one-sided limits,
 * with a split at the interior points where the integrand or the antiderivative has a pole or a
 * jump, and rules for integrals over `(0, Infinity)` that have a value without an elementary
 * antiderivative. Adaptive quadrature checks each closed form.
 *
 * @packageDocumentation
 */
import { quadValue } from '../../../../functions/src/numeric/quadrature/adaptive-quad.js';
import {
  exCancel,
  exCompile,
  exExpand,
  exIsZero,
  exLinear,
  exNumDen,
  exPolyCoeffs,
  exSign,
  exSimplify,
  exSubst,
  exTransform,
  exValue,
} from '../calculus-kernel/ex-calculus.js';
import {
  EX_INFINITY,
  EX_NEG_INFINITY,
  LimitUnknownError,
  exInfinitySign,
  exLimitSide,
} from '../calculus-kernel/ex-limits.js';
import {
  EX_HALF,
  EX_NEG_ONE,
  EX_ONE,
  EX_PI,
  EX_TWO,
  EX_ZERO,
  exAdd,
  exAssumingPositive,
  exBaseExp,
  exDiv,
  exExp,
  exFactors,
  exFn,
  exHas,
  exInt,
  exIs,
  exLog,
  exMul,
  exNeg,
  exPow,
  exRat,
  exSize,
  exSqrt,
  exSub,
  exSym,
  exSymbols,
  exWalk,
  type Ex,
} from '../calculus-kernel/ex.js';
import { antiderivative } from './antiderivative-search.js';
import { mulPolyEx, partialFractionsEx, scalePolyEx } from './poly-field.js';
import { denominatorFactors } from './rational-rule.js';

/** The result of {@link exactDefiniteIntegral}. */
export type DefiniteResult =
  /** A closed form, or a signed infinity for a divergent integral with a sign. */
  | { readonly kind: 'exact'; readonly value: Ex }
  /** No closed form: the value of the quadrature. */
  | { readonly kind: 'numeric'; readonly value: number }
  /** The integral diverges without a sign, or oscillates. */
  | { readonly kind: 'divergent' }
  /** No closed form, and parameters or the quadrature leave no number. */
  | { readonly kind: 'unknown' };

/** Two sets of parameter values for the check of a closed form with parameters. */
const PARAMETER_SETS = [
  [1.3711, 0.7319, 2.1713, 0.4177, 1.8391, 0.9133],
  [0.6123, 1.9457, 0.8319, 1.4173, 0.5881, 2.2391],
];

/** More interior break points than this are not split exactly. */
const MAX_BREAKS = 64;

/** The definite integral of `f` for `x` from `a` to `b`. */
export function exactDefiniteIntegral(f: Ex, x: string, a: Ex, b: Ex): DefiniteResult {
  if (exIs(f, 0) || a.key === b.key) return { kind: 'exact', value: EX_ZERO };
  const names = exSymbols(exAdd(f, a, b)).filter((s) => s !== x && s !== 'Infinity');
  if (names.length > 0 && exInfinitySign(b) !== 0) {
    // The rules for a half line are cheap and need parameters with a sign.
    const quick = exAssumingPositive(names, () => {
      const again = (e: Ex): Ex => exTransform(e, (n) => n);
      return specialValue(again(f), x, again(a), again(b), names);
    });
    if (quick !== null) return { kind: 'exact', value: quick };
  }
  const plain = attempt(f, x, a, b, names);
  if (plain.kind === 'exact' || names.length === 0) return plain;
  // Undecided parameters count as positive, as for `exp(-a*x)` over (0, Infinity).
  const positive = exAssumingPositive(names, () => {
    const again = (e: Ex): Ex => exTransform(e, (n) => n);
    return attempt(again(f), x, again(a), again(b), names);
  });
  return positive.kind === 'unknown' ? plain : positive;
}

function attempt(f: Ex, x: string, a: Ex, b: Ex, names: readonly string[]): DefiniteResult {
  const pieces = signPieces(f, x, a, b);
  if (pieces !== null) {
    const parts = pieces.map((p) => attempt(p.f, x, p.a, p.b, names));
    const values = parts.flatMap((p) =>
      p.kind === 'exact' && exInfinitySign(p.value) === 0 ? [p.value] : []
    );
    if (values.length === parts.length)
      return { kind: 'exact', value: exSimplify(exAdd(...values)) };
  }
  const special = specialValue(f, x, a, b, names);
  if (special !== null) return { kind: 'exact', value: special };
  const F = antiderivative(f, x);
  if (F !== null) {
    for (const breaks of [[], breakPoints(f, F, x, a, b)]) {
      if (breaks === null) continue;
      const r = fromAntiderivative(F, x, a, b, breaks);
      if (r === 'unknown') continue;
      if (r === 'divergent') {
        if (breaks.length === 0 && breakPoints(f, F, x, a, b)?.length !== 0) continue;
        return { kind: 'divergent' };
      }
      const ok = agrees(r, f, x, a, b, names);
      if (ok === true) return { kind: 'exact', value: r };
      // Without a number to compare with, the value stands when no interior point can break it.
      if (ok === null && breakPoints(f, F, x, a, b)?.length === breaks.length) {
        return { kind: 'exact', value: r };
      }
    }
  }
  if (names.length > 0) return { kind: 'unknown' };
  const v = numericIntegral(f, x, a, b, []);
  return v === null ? { kind: 'unknown' } : { kind: 'numeric', value: v };
}

/** The value from the rules that need no antiderivative, when quadrature does not refute it. */
function specialValue(f: Ex, x: string, a: Ex, b: Ex, names: readonly string[]): Ex | null {
  // exp(s*log(x) - x) = x^s * exp(-x)
  const split = exTransform(f, (n) =>
    n.k === 'fn' && n.name === 'exp' ? exExp(exExpand(n.args[0])) : n
  );
  const value =
    halfLineRule(split, x, a, b) ??
    periodRule(split, x, a, b) ??
    gaussianWave(split, x, a, b) ??
    fourierRule(split, x, a, b);
  return value !== null && agrees(value, f, x, a, b, names) !== false ? value : null;
}

/** `Σ F(end-) - F(start+)` over the segments. */
function fromAntiderivative(
  F: Ex,
  x: string,
  a: Ex,
  b: Ex,
  breaks: readonly Ex[]
): Ex | 'divergent' | 'unknown' {
  const flip = (numberOf(a) ?? -Infinity) > (numberOf(b) ?? Infinity);
  const [lo, hi] = flip ? [b, a] : [a, b];
  const points = [lo, ...breaks, hi];
  const parts: Ex[] = [];
  let infinite = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    for (const [at, side, sign] of [
      [points[i + 1], -1, 1],
      [points[i], 1, -1],
    ] as const) {
      let v: Ex | null;
      try {
        v = exLimitSide(F, x, at, side);
      } catch (err) {
        if (err instanceof LimitUnknownError) return 'unknown';
        throw err;
      }
      if (v === null) return 'divergent';
      const s = exInfinitySign(v) * sign;
      if (s !== 0) {
        if (infinite !== 0 && infinite !== s) return 'divergent';
        infinite = s;
      } else parts.push(sign > 0 ? v : exNeg(v));
    }
  }
  if (infinite !== 0) return infinite * (flip ? -1 : 1) > 0 ? EX_INFINITY : EX_NEG_INFINITY;
  const sum = exAdd(...parts);
  // 0^p for an undecided p
  let open = false;
  exWalk(sum, (n) => {
    if (n.k === 'pow' && exIs(n.base, 0)) open = true;
  });
  if (open) return 'unknown';
  const value = exSize(sum) < 300 ? exSimplify(sum) : sum;
  return flip ? exNeg(value) : value;
}

/** The number of a bound, ±Infinity for an infinite one, null with parameters. */
function numberOf(e: Ex): number | null {
  const s = exInfinitySign(e);
  return s !== 0 ? s * Infinity : exValue(e);
}

/** Convergent integrals need some thousands of evaluations; a divergent one has no end. */
const MAX_EVALUATIONS = 50000;

/** The integral by quadrature for parameter values `values`, or null. */
function numericIntegral(
  f: Ex,
  x: string,
  a: Ex,
  b: Ex,
  values: readonly (readonly [string, number])[]
): number | null {
  const names = values.map(([n]) => n);
  const at = values.map(([, v]) => v);
  try {
    const bound = (e: Ex): number => {
      const s = exInfinitySign(e);
      return s !== 0 ? s * Infinity : exCompile(e, names)(at);
    };
    const g = exCompile(f, [x, ...names]);
    let count = 0;
    const counted = (t: number): number => {
      if (++count > MAX_EVALUATIONS) throw new RangeError('the quadrature does not converge');
      return g([t, ...at]);
    };
    return quadValue('symbolicIntegral', counted, bound(a), bound(b), { maxDepth: 60 });
  } catch {
    // The quadrature does not converge, or a function has no numeric form.
    return null;
  }
}

/** Compare a closed form with the quadrature: true, false, or null without a numeric value. */
function agrees(
  value: Ex,
  f: Ex,
  x: string,
  a: Ex,
  b: Ex,
  names: readonly string[]
): boolean | null {
  let seen = false;
  // The quadrature of a slowly decaying oscillation keeps about 6 digits: enough to see a jump
  // of the antiderivative, which is what this check is for.
  const tol = exHas(exAdd(a, b), 'Infinity') ? 1e-5 : 1e-7;
  for (const set of names.length === 0 ? [[]] : PARAMETER_SETS) {
    const params = names.map((n, i): [string, number] => [n, set[i % set.length]]);
    const q = numericIntegral(f, x, a, b, params);
    if (exInfinitySign(value) !== 0) {
      if (q !== null) return false;
      continue;
    }
    if (q === null) continue;
    const v = exCompile(value, names)(params.map(([, p]) => p));
    if (!Number.isFinite(v)) return false;
    if (Math.abs(v - q) > tol * Math.max(Math.abs(q), Math.abs(v)) + 1e-9) return false;
    seen = true;
  }
  return seen ? true : null;
}

/**
 * The interior points where `f` or `F` can have a pole or a jump, ascending, or null when an
 * expression has roots that are not solved exactly.
 */
function breakPoints(f: Ex, F: Ex, x: string, a: Ex, b: Ex): Ex[] | null {
  const [p, q] = [numberOf(a), numberOf(b)];
  if (p === null || q === null) return [];
  const [lo, hi] = [Math.min(p, q), Math.max(p, q)];
  const out = new Map<string, { at: Ex; v: number }>();
  let exact = true;
  const add = (e: Ex): void => {
    if (!exHas(e, x)) return;
    const roots = exactRealRoots(e, x, lo, hi);
    if (roots === null) {
      exact = false;
      return;
    }
    for (const at of roots) {
      const v = exValue(at);
      if (v !== null && v > lo && v < hi) out.set(at.key, { at, v });
    }
  };
  for (const e of [f, F]) {
    exWalk(e, (n) => {
      if (n.k === 'pow' && exSign(n.exp) !== 1) add(n.base);
      else if (n.k === 'fn') {
        const u = n.args[n.args.length - 1];
        if (n.name === 'tan') add(exFn('cos', u));
        else if (BREAK_AT_ZERO.has(n.name)) add(u);
      }
    });
  }
  const sorted = [...out.values()].sort((s, t) => s.v - t.v);
  if (!exact || sorted.length > MAX_BREAKS) return null;
  return sorted.filter((s, i) => i === 0 || s.v - sorted[i - 1].v > 1e-12).map((s) => s.at);
}

/** Functions with a pole or a kink at 0. */
const BREAK_AT_ZERO = new Set([
  'log',
  'abs',
  'sign',
  'expIntegralEi',
  'cosIntegral',
  'logIntegral',
  'gamma',
]);

/** The real roots of `e` in `(lo, hi)`, or null when there can be others than the known ones. */
export function exactRealRoots(e: Ex, x: string, lo: number, hi: number): Ex[] | null {
  if (!exHas(e, x)) return [];
  if (e.k === 'mul') {
    const parts = e.args.map((g) => exactRealRoots(g, x, lo, hi));
    return parts.includes(null) ? null : parts.flatMap((r) => r ?? []);
  }
  if (e.k === 'pow') return exactRealRoots(e.base, x, lo, hi);
  if (e.k === 'fn') {
    if (e.name === 'exp' || e.name === 'cosh') return [];
    if (e.name === 'abs' || e.name === 'sinh' || e.name === 'tanh' || e.name === 'atan') {
      return exactRealRoots(e.args[0], x, lo, hi);
    }
    if (e.name === 'log') return exactRealRoots(exSub(e.args[0], EX_ONE), x, lo, hi);
    if (e.name === 'sin' || e.name === 'cos' || e.name === 'tan') {
      return angleRoots(e.args[0], e.name === 'cos', x, lo, hi);
    }
    return null;
  }
  const c = exPolyCoeffs(e, x);
  if (c === null) {
    // A sign change or a small value on a grid means a root that has no exact form here.
    return hasNoRootOnGrid(e, x, lo, hi) ? [] : null;
  }
  if (c.length === 2) return [exNeg(exDiv(c[0], c[1]))];
  if (c.length === 3) {
    const disc = exSub(exPow(c[1], EX_TWO), exMul(exRat(4), c[0], c[2]));
    const s = exSign(disc);
    if (s === null) return null;
    if (s < 0) return [];
    const r = exSqrt(disc);
    return [r, exNeg(r)].map((v) => exSimplify(exDiv(exSub(v, c[1]), exMul(EX_TWO, c[2]))));
  }
  return hasNoRootOnGrid(e, x, lo, hi) ? [] : null;
}

function hasNoRootOnGrid(e: Ex, x: string, lo: number, hi: number): boolean {
  let g: (v: readonly number[]) => number;
  try {
    g = exCompile(e, [x]);
  } catch {
    return false;
  }
  let sign = 0;
  for (let i = 1; i < 400; i++) {
    const u = i / 400;
    let t: number;
    if (Number.isFinite(lo) && Number.isFinite(hi)) t = lo + u * (hi - lo);
    else if (Number.isFinite(lo)) t = lo + u / (1 - u);
    else if (Number.isFinite(hi)) t = hi - u / (1 - u);
    else t = (2 * u - 1) / (u * (1 - u));
    const v = g([t]);
    if (Number.isNaN(v)) continue;
    if (Math.abs(v) < 1e-9 || (sign !== 0 && Math.sign(v) !== sign)) return false;
    sign = Math.sign(v);
  }
  return sign !== 0;
}

/** The zeros of `sin(u)` or `cos(u)` for a linear `u`. */
function angleRoots(u: Ex, cosine: boolean, x: string, lo: number, hi: number): Ex[] | null {
  const line = exLinear(u, x);
  if (line === null || !Number.isFinite(lo) || !Number.isFinite(hi)) return null;
  const [m, c] = [exValue(line[0]), exValue(line[1])];
  if (m === null || c === null) return null;
  const shift = cosine ? 0.5 : 0;
  const k = [(m * lo + c) / Math.PI - shift, (m * hi + c) / Math.PI - shift].sort((p, q) => p - q);
  if (k[1] - k[0] > MAX_BREAKS) return null;
  const out: Ex[] = [];
  for (let n = Math.ceil(k[0] - 1e-9); n <= k[1] + 1e-9; n++) {
    const angle = exMul(exAdd(exRat(n), cosine ? EX_HALF : EX_ZERO), EX_PI);
    out.push(exDiv(exSub(angle, line[1]), line[0]));
  }
  return out;
}

/** False when the sign of `e` is known and not positive: such an integral diverges. */
function canBePositive(e: Ex): boolean {
  const s = exSign(e);
  return s === null || s > 0;
}

/**
 * Integrals over `(0, Infinity)`, and over the whole line for an even integrand, with the gamma,
 * beta and zeta functions. A condition on parameters, such as `p > -1` for `x^p`, is taken to
 * hold: the integral does not exist otherwise.
 */
function halfLineRule(f: Ex, x: string, a: Ex, b: Ex): Ex | null {
  if (exInfinitySign(b) !== 1) return null;
  if (exInfinitySign(a) === -1) {
    if (!exIsZero(exSub(f, exSubst(f, { [x]: exNeg(exSym(x)) })))) return null;
    // An even power of |x|: x stands for a positive number on the half line.
    const half = halfLineRule(f, x, EX_ZERO, b);
    return half && exMul(EX_TWO, half);
  }
  if (!exIs(a, 0)) return null;
  const constants: Ex[] = [];
  let p: Ex = EX_ZERO;
  let decay: Ex | null = null;
  let sum: { base: Ex; exp: Ex } | null = null;
  let log = false;
  for (const g of exFactors(f)) {
    const [base, exp] = exBaseExp(g);
    if (!exHas(g, x)) constants.push(g);
    else if (base.k === 'sym' && !exHas(exp, x)) p = exp;
    else if (g.k === 'fn' && g.name === 'exp' && decay === null) decay = exNeg(g.args[0]);
    else if (g.k === 'fn' && g.name === 'log' && g.args[0].k === 'sym' && !log) log = true;
    else if (base.k === 'add' && !exHas(exp, x) && sum === null) sum = { base, exp };
    else return null;
  }
  const s = exAdd(p, EX_ONE);
  if (!canBePositive(s) && sum === null) return null;
  if (decay !== null && sum === null) {
    // ∫ x^p exp(-a x^q) dx = gamma((p + 1)/q) / (q * a^((p + 1)/q))
    const m = monomial(decay, x);
    if (m === null || exSign(m.q) !== 1 || exSign(m.c) !== 1) return null;
    const r = exDiv(s, m.q);
    const main = exDiv(exMul(...constants, exFn('gamma', r)), exMul(m.q, exPow(m.c, r)));
    if (!log) return main;
    // d/dp of the formula
    return exMul(main, exDiv(exSub(exFn('digamma', r), exLog(m.c)), m.q));
  }
  if (sum === null || log || decay !== null || sum.base.k !== 'add') return null;
  if (sum.base.args.length !== 2) return null;
  const constant = sum.base.args.find((t) => !exHas(t, x));
  const moving = sum.base.args.find((t) => exHas(t, x));
  if (!constant || !moving) return null;
  if (moving.k === 'fn' && moving.name === 'exp') {
    return exIs(sum.exp, -1) ? boseFermi(moving.args[0], constant, s, constants, x) : null;
  }
  // ∫ x^p (A + B x^q)^(-r) dx = A^(u - r) B^(-u) gamma(u) gamma(r - u) / (q gamma(r)), u = (p+1)/q
  const m = monomial(moving, x);
  if (m === null || exSign(m.q) !== 1 || exSign(m.c) !== 1 || exSign(constant) !== 1) return null;
  const r = exNeg(sum.exp);
  if (r.k === 'num' && p.k === 'num' && r.d === 1n && p.d === 1n) return null;
  const u = exDiv(s, m.q);
  if (!canBePositive(u) || !canBePositive(exSub(r, u))) return null;
  return exMul(
    ...constants,
    exPow(constant, exSub(u, r)),
    exPow(m.c, exNeg(u)),
    exFn('gamma', u),
    exFn('gamma', exExpand(exSub(r, u))),
    exPow(exMul(m.q, exFn('gamma', r)), EX_NEG_ONE)
  );
}

/** Read `c * x^q`. */
function monomial(e: Ex, x: string): { c: Ex; q: Ex } | null {
  const inside = exFactors(e).filter((g) => exHas(g, x));
  if (inside.length !== 1) return null;
  const [base, q] = exBaseExp(inside[0]);
  if (base.k !== 'sym' || exHas(q, x)) return null;
  return { c: exMul(...exFactors(e).filter((g) => !exHas(g, x))), q };
}

/** `∫ x^(s-1)/(exp(a x) - 1) dx = gamma(s) zeta(s)/a^s`; with `+ 1` times `1 - 2^(1 - s)`. */
function boseFermi(u: Ex, one: Ex, s: Ex, constants: readonly Ex[], x: string): Ex | null {
  if (!exIs(one, 1) && !exIs(one, -1)) return null;
  const line = exLinear(u, x);
  const minus = exIs(one, -1);
  if (!line || !exIs(line[1], 0) || exSign(line[0]) !== 1) return null;
  if (!canBePositive(minus ? exSub(s, EX_ONE) : s) || exIs(s, 1)) return null;
  const main = exDiv(exMul(...constants, exFn('gamma', s), exFn('zeta', s)), exPow(line[0], s));
  return minus ? main : exMul(main, exSub(EX_ONE, exPow(EX_TWO, exSub(EX_ONE, s))));
}

/** `∫ exp(-a x^2 + b x) cos(c x)` or `sin(c x)` over the real line, or the half line when even. */
function gaussianWave(f: Ex, x: string, a: Ex, b: Ex): Ex | null {
  const whole = exInfinitySign(a) === -1 && exInfinitySign(b) === 1;
  if (!whole && !(exIs(a, 0) && exInfinitySign(b) === 1)) return null;
  const constants: Ex[] = [];
  const exponents: Ex[] = [];
  let wave: { name: string; u: Ex } | null = null;
  for (const g of exFactors(f)) {
    if (!exHas(g, x)) constants.push(g);
    else if (g.k === 'fn' && g.name === 'exp') exponents.push(g.args[0]);
    else if (g.k === 'fn' && (g.name === 'cos' || g.name === 'sin') && wave === null) {
      wave = { name: g.name, u: g.args[0] };
    } else return null;
  }
  if (wave === null) return null;
  const q = exPolyCoeffs(exAdd(...exponents), x, 2);
  const r = exPolyCoeffs(wave.u, x, 1);
  if (q === null || q.length !== 3 || r === null || r.length !== 2) return null;
  const A = exNeg(q[2]);
  if (exSign(A) !== 1 || (!whole && !(exIs(q[1], 0) && exIs(r[0], 0) && wave.name === 'cos'))) {
    return null;
  }
  const over = exPow(exMul(exRat(4), A), EX_NEG_ONE);
  const [B, C] = [q[1], r[1]];
  const size = exExp(exAdd(q[0], exMul(exSub(exPow(B, EX_TWO), exPow(C, EX_TWO)), over)));
  const phase = exAdd(r[0], exMul(EX_TWO, B, C, over));
  return exMul(
    ...constants,
    whole ? EX_ONE : EX_HALF,
    exSqrt(exDiv(EX_PI, A)),
    size,
    exFn(wave.name, phase)
  );
}

/** `∫ sin(u)^m cos(u)^n` over a quarter period, with symbolic or fractional powers. */
function periodRule(f: Ex, x: string, a: Ex, b: Ex): Ex | null {
  if (!exIs(a, 0) || b.key !== exMul(EX_HALF, EX_PI).key) return null;
  let [m, n]: [Ex, Ex] = [EX_ZERO, EX_ZERO];
  const constants: Ex[] = [];
  for (const g of exFactors(f)) {
    const [base, exp] = exBaseExp(g);
    if (!exHas(g, x)) constants.push(g);
    else if (base.k !== 'fn' || base.args[0].k !== 'sym' || exHas(exp, x)) return null;
    else if (base.name === 'sin') m = exp;
    else if (base.name === 'cos') n = exp;
    else return null;
  }
  // Integer powers have an elementary antiderivative.
  if (exInt(m) !== null && exInt(n) !== null) return null;
  const [p, q] = [m, n].map((e) => exMul(EX_HALF, exAdd(e, EX_ONE)));
  if (exSign(p) !== 1 || exSign(q) !== 1) return null;
  return exMul(
    ...constants,
    EX_HALF,
    exFn('gamma', p),
    exFn('gamma', q),
    exPow(exFn('gamma', exAdd(p, q)), EX_NEG_ONE)
  );
}

/** Split an integral at the roots of the arguments of `abs` and `sign`, and resolve the signs. */
function signPieces(f: Ex, x: string, a: Ex, b: Ex): { f: Ex; a: Ex; b: Ex }[] | null {
  const [lo, hi] = [numberOf(a), numberOf(b)];
  if (lo === null || hi === null || lo >= hi) return null;
  const calls = new Map<string, Ex>();
  exWalk(f, (n) => {
    if (n.k === 'fn' && (n.name === 'abs' || n.name === 'sign') && exHas(n, x)) {
      calls.set(n.args[0].key, n.args[0]);
    }
  });
  if (calls.size === 0) return null;
  const at = new Map<number, Ex>();
  for (const u of calls.values()) {
    const roots = exactRealRoots(u, x, lo, hi);
    if (roots === null || exSymbols(u).length > 1) return null;
    for (const r of roots) {
      const v = exValue(r);
      if (v !== null && v > lo && v < hi) at.set(v, r);
    }
  }
  const inner = [...at.keys()].sort((p, q) => p - q);
  const ends = [a, ...inner.map((v) => at.get(v) ?? EX_ZERO), b];
  const marks = [lo, ...inner, hi];
  return marks.slice(1).map((_, i) => {
    const mid = middle(marks[i], marks[i + 1]);
    const g = exTransform(f, (n) => {
      if (n.k !== 'fn' || (n.name !== 'abs' && n.name !== 'sign') || !exHas(n, x)) return n;
      const s = exCompile(n.args[0], [x])([mid]) < 0 ? EX_NEG_ONE : EX_ONE;
      return n.name === 'sign' ? s : exMul(s, n.args[0]);
    });
    return { f: g, a: ends[i], b: ends[i + 1] };
  });
}

function middle(p: number, q: number): number {
  if (Number.isFinite(p) && Number.isFinite(q)) return p + 0.4142 * (q - p);
  if (Number.isFinite(p)) return p + 1;
  return Number.isFinite(q) ? q - 1 : 0.4142;
}

/** `∫ R(x) cos(k x)` or `sin(k x)` over the real line for a rational `R` with simple complex poles. */
function fourierRule(f: Ex, x: string, a: Ex, b: Ex): Ex | null {
  const whole = exInfinitySign(a) === -1 && exInfinitySign(b) === 1;
  const half = exIs(a, 0) && exInfinitySign(b) === 1;
  if (!whole && !half) return null;
  const trig = exFactors(f).find((g) => g.k === 'fn' && (g.name === 'cos' || g.name === 'sin'));
  if (!trig || trig.k !== 'fn') return null;
  if (half && !exIsZero(exSub(f, exSubst(f, { [x]: exNeg(exSym(x)) })))) return null;
  const line = exLinear(trig.args[0], x);
  if (line === null || !exIs(line[1], 0) || exSign(line[0]) !== 1) return null;
  const k = line[0];
  const [n, d] = exNumDen(exMul(...exFactors(f).filter((g) => g !== trig)));
  const top = exPolyCoeffs(n, x);
  const bottom = exPolyCoeffs(d, x);
  if (top === null || bottom === null || bottom.length <= top.length) return null;
  const factors = denominatorFactors(d, x);
  if (factors === null || factors.some((g) => g.power !== 1 || g.factor.length !== 3)) return null;
  let den: Ex[] = [EX_ONE];
  for (const g of factors) den = mulPolyEx(den, g.factor);
  const scale = exDiv(den[den.length - 1], bottom[bottom.length - 1]);
  const parts: Ex[] = [];
  for (const t of partialFractionsEx(scalePolyEx(top, scale), factors)) {
    const [c0, c1, c2] = t.factor;
    // (B x + C)/(c2 ((x - p)^2 + q^2))
    const p = exNeg(exDiv(c1, exMul(EX_TWO, c2)));
    const q2 = exCancel(exSub(exDiv(c0, c2), exPow(p, EX_TWO)));
    if (exSign(q2) !== 1) return null;
    const q = exSqrt(q2);
    const B = exDiv(t.numer[1] ?? EX_ZERO, c2);
    const C = exAdd(exDiv(t.numer[0] ?? EX_ZERO, c2), exMul(B, p));
    // ∫ (B u + C) e^(i k u)/(u^2 + q^2) du = pi e^(-k q) (C/q + i B)
    const [re, im] = [exDiv(C, q), B];
    const [cp, sp] = [exFn('cos', exMul(k, p)), exFn('sin', exMul(k, p))];
    const wave =
      trig.name === 'cos'
        ? exSub(exMul(re, cp), exMul(im, sp))
        : exAdd(exMul(re, sp), exMul(im, cp));
    parts.push(exMul(EX_PI, exExp(exNeg(exMul(k, q))), wave));
  }
  return exMul(half ? EX_HALF : EX_ONE, exAdd(...parts));
}
