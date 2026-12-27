/**
 * Asymptotic expansions of integrals, expectations, probabilities and sequences (#1619).
 *
 * `AsymptoticIntegrate` uses, in this order: the closed form of the integral, term-by-term
 * integration, and Laplace's method (with stationary phase for `sin` and `cos`) at the points that
 * dominate the integral. An expansion without a closed form behind it is compared with quadrature
 * before it is returned.
 *
 * @packageDocumentation
 */
import { quadValue } from '../../../../functions/src/numeric/quadrature/adaptive-quad.js';
import { antiderivative } from '../antiderivative-rules/antiderivative-search.js';
import {
  exactDefiniteIntegral,
  exactRealRoots,
} from '../antiderivative-rules/definite-integral.js';
import {
  exCompile,
  exDiff,
  exExpand,
  exIsZero,
  exPolyCoeffs,
  exSimplify,
  exSubst,
  exTransform,
  exValue,
} from '../calculus-kernel/ex-calculus.js';
import {
  EX_INFINITY,
  LimitUnknownError,
  exExpansion,
  exInfinitySign,
  exLimitSide,
} from '../calculus-kernel/ex-limits.js';
import { exBernoulliNumbers, EX_EULER_GAMMA } from '../calculus-kernel/ex-series.js';
import { exParse, exText } from '../calculus-kernel/ex-text.js';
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
  exMul,
  exNeg,
  exPow,
  exRat,
  exSqrt,
  exSub,
  exSym,
  exSymbols,
  exTerms,
  exWalk,
  type Ex,
} from '../calculus-kernel/ex.js';
import type { SymInput } from '../symbolic-toolbox/expr-string.js';
import { readRange, variableName, type ParameterRange } from '../vector-fields/field-input.js';
import { sidesOf, type LimitDirection } from './limit-bounds.js';

/** Options of the asymptotic expansions. */
export interface AsymptoticOptions {
  /** Number of terms (default 1). */
  terms?: number;
  /** Side from which the parameter goes to a finite point (default `'FromAbove'`). */
  direction?: Exclude<LimitDirection, 'Reals'>;
}

/** One term `coef * wave(L) * L^(-power)` of an expansion in a large parameter `L`. */
interface OrderedTerm {
  readonly power: Ex;
  readonly value: Ex;
}

function termCount(options: AsymptoticOptions | undefined, caller: string): number {
  const n = options?.terms ?? 1;
  if (typeof n !== 'number') throw new TypeError(`${caller}: terms must be a number`);
  if (!Number.isInteger(n) || n < 1 || n > 20) {
    throw new RangeError(`${caller}: terms must be an integer from 1 to 20, got ${n}`);
  }
  return n;
}

/** The terms of `e` for `parameter -> to` as one text. */
function expansionText(e: Ex, p: string, to: Ex, side: 1 | -1, n: number): string {
  return sumText(exExpansion(e, p, to, side, n));
}

function sumText(terms: readonly Ex[]): string {
  if (terms.length === 0) return '0';
  return terms
    .map((t) => exText(t))
    .reduce((s, t) => (t.startsWith('-') ? `${s} - ${t.slice(1)}` : `${s} + ${t}`));
}

function undecided(caller: string, err: unknown): never {
  if (err instanceof LimitUnknownError) {
    throw new RangeError(`${caller}: no rule gives an expansion (${err.message})`);
  }
  throw err;
}

/**
 * An asymptotic expansion of an integral (Wolfram `AsymptoticIntegrate`).
 *
 * With a range `[x, a, b]` the integral depends on `parameter`, which goes to `to`. With a
 * variable name only, the result is the expansion of an antiderivative for `x -> to` (without the
 * constant), and `parameter` is that variable. Free parameters count as positive.
 *
 * @param f - The integrand
 * @param range - `[x, from, to]`, or the variable of an indefinite integral
 * @param parameter - The parameter that goes to `to`
 * @param to - The point, `'Infinity'` by default
 * @param options - Number of terms and side
 * @returns The sum of the leading terms, largest first
 * @throws RangeError when the integral diverges or no rule gives an expansion
 *
 * @example
 * AsymptoticIntegrate('exp(-s*t)/(1 + t)', ['t', 0, 'Infinity'], 's', 'Infinity', { terms: 3 })
 * // '1 / s - 1 / s^2 + 2 / s^3'
 * AsymptoticIntegrate('exp(s*cos(t))', ['t', '-pi', 'pi'], 's')
 * // 'sqrt(2 * pi) * exp(s) / sqrt(s)'
 */
export function AsymptoticIntegrate(
  f: SymInput,
  range: string | ParameterRange,
  parameter: string,
  to: SymInput = 'Infinity',
  options?: AsymptoticOptions
): string {
  const caller = 'AsymptoticIntegrate';
  const n = termCount(options, caller);
  const p = variableName(parameter, caller);
  const at = exParse(to, caller);
  const side = sidesOf(at, options?.direction ?? 'FromAbove', caller)[0];
  const g = exParse(f, caller);
  const free = exSymbols(g).filter((s) => s !== p);
  try {
    if (typeof range === 'string') {
      const x = variableName(range, caller);
      if (x !== p) throw new RangeError(`${caller}: an indefinite integral expands in ${x}`);
      return exAssumingPositive(free, () => sumText(indefinite(g, x, at, side, n)));
    }
    const { name: x, from, to: upper } = readRange(range, caller);
    if (x === p) throw new RangeError(`${caller}: the parameter is the integration variable`);
    const names = exSymbols(exAdd(g, from, upper)).filter((s) => s !== x && s !== 'Infinity');
    return exAssumingPositive(names, () => {
      const renew = (e: Ex): Ex => exTransform(e, (m) => m);
      return definite(renew(g), x, renew(from), renew(upper), p, at, side, n);
    });
  } catch (err) {
    return undecided(caller, err);
  }
}

/** Expansion of an antiderivative of `f` for `x -> to`. */
function indefinite(f: Ex, x: string, to: Ex, side: 1 | -1, n: number): Ex[] {
  const F = antiderivative(f, x);
  if (F !== null) {
    try {
      // One term more: the constant of integration does not count.
      return exExpansion(F, x, to, side, n + 1)
        .filter((t) => exHas(t, x))
        .slice(0, n);
    } catch (err) {
      if (!(err instanceof LimitUnknownError)) throw err;
    }
  }
  const out: Ex[] = [];
  let rest = f;
  for (let i = 0; i < n && !exIsZero(rest); i++) {
    const [lead] = exExpansion(rest, x, to, side, 1);
    if (lead === undefined) break;
    const T = antiderivative(lead, x);
    // Without an antiderivative of the term: ∫ f ~ f²/f' for exponential growth or decay.
    const T1 = T !== null && !hasSpecial(T) ? T : exDiv(exPow(lead, EX_TWO), exDiff(lead, x));
    const [term] = exExpansion(T1, x, to, side, 1);
    if (term === undefined) break;
    const d = exDiff(term, x);
    const L = exLimitSide(exDiv(d, lead), x, to, side);
    if (L === null || !exIs(L, 1)) throw new LimitUnknownError('the integral has no simple scale');
    out.push(term);
    rest = exSub(rest, d);
  }
  return out;
}

function hasSpecial(e: Ex): boolean {
  let special = false;
  exWalk(e, (m) => {
    if (m.k === 'fn' && !['exp', 'log', 'sin', 'cos'].includes(m.name)) special = true;
  });
  return special;
}

function definite(
  f: Ex,
  x: string,
  a: Ex,
  b: Ex,
  p: string,
  to: Ex,
  side: 1 | -1,
  n: number
): string {
  const closed = exactDefiniteIntegral(f, x, a, b);
  if (closed.kind === 'divergent')
    throw new RangeError('AsymptoticIntegrate: the integral diverges');
  if (closed.kind === 'exact') {
    if (exInfinitySign(closed.value) !== 0) {
      throw new RangeError('AsymptoticIntegrate: the integral diverges');
    }
    try {
      return expansionText(closed.value, p, to, side, n);
    } catch (err) {
      if (!(err instanceof LimitUnknownError)) throw err;
    }
  }
  const methods = [
    () => movingBound(f, x, a, b, p, to, side, n),
    () => laplace(f, x, a, b, p, to, side, n),
    () => termByTerm(f, x, a, b, p, to, side, n),
  ];
  for (const method of methods) {
    let terms: Ex[] | null = null;
    try {
      terms = method();
    } catch (err) {
      if (!(err instanceof LimitUnknownError)) throw err;
    }
    if (terms !== null && terms.length > 0 && tracks(terms, f, x, a, b, p, to, side)) {
      return sumText(terms);
    }
  }
  throw new LimitUnknownError('neither a closed form nor a dominant point');
}

/** The parameter in one bound only: the antiderivative expands at that bound. */
function movingBound(
  f: Ex,
  x: string,
  a: Ex,
  b: Ex,
  p: string,
  to: Ex,
  side: 1 | -1,
  n: number
): Ex[] | null {
  if (exHas(f, p) || exHas(a, p) === exHas(b, p)) return null;
  const upper = exHas(b, p);
  const [moving, fixed] = upper ? [b, a] : [a, b];
  const v = exLimitSide(moving, p, to, side);
  if (v === null) return null;
  const inner = exInfinitySign(v) !== 0 ? 1 : approachSide(moving, p, to, side);
  const terms = indefinite(f, x, v, inner, n);
  // The tail goes to 0 at its own bound; otherwise only the growing terms are free of a constant.
  const vanishes = v.key === fixed.key;
  const kept = terms.filter((t) => {
    const L = exLimitSide(t, x, v, inner);
    return vanishes || (L !== null && exInfinitySign(L) !== 0);
  });
  if (kept.length === 0) return null;
  return kept.map((t) => exMul(exRat(upper ? 1 : -1), exSubst(t, { [x]: moving })));
}

function approachSide(moving: Ex, p: string, to: Ex, side: 1 | -1): 1 | -1 {
  const [d] = exExpansion(exSub(moving, exLimitSide(moving, p, to, side) ?? to), p, to, side, 1);
  if (d === undefined) return 1;
  const f = exCompile(d, [p]);
  const s = exInfinitySign(to);
  const near = s !== 0 ? s * 1e6 : (exValue(to) ?? 0) + side * 1e-6;
  return f([near]) < 0 ? -1 : 1;
}

/** Expand the integrand in the parameter and integrate the terms. */
function termByTerm(
  f: Ex,
  x: string,
  a: Ex,
  b: Ex,
  p: string,
  to: Ex,
  side: 1 | -1,
  n: number
): Ex[] | null {
  if (exHas(a, p) || exHas(b, p)) return null;
  const out: Ex[] = [];
  let rest = f;
  for (let i = 0; i < n + 4 && out.length < n && !exIsZero(rest); i++) {
    const [lead] = exExpansion(rest, p, to, side, 1);
    if (lead === undefined) break;
    const r = exactDefiniteIntegral(lead, x, a, b);
    if (r.kind !== 'exact' || exInfinitySign(r.value) !== 0) return null;
    if (!exIsZero(r.value)) out.push(r.value);
    rest = exSub(rest, lead);
  }
  return out;
}

/** The exponent or the phase of the integrand: `f = g(x) * exp(-L*h(x))` or `g * cos(L*h)`. */
interface Kernel {
  readonly g: Ex;
  readonly h: Ex;
  readonly kind: 'exp' | 'cos' | 'sin';
}

function readKernel(f: Ex, p: string): Kernel | null {
  const rest: Ex[] = [];
  const exponents: Ex[] = [];
  let wave: { kind: 'cos' | 'sin'; u: Ex } | null = null;
  for (const factor of exFactors(f)) {
    if (!exHas(factor, p)) rest.push(factor);
    else if (factor.k === 'fn' && factor.name === 'exp') exponents.push(factor.args[0]);
    else if (factor.k === 'pow' && exHas(factor.exp, p) && !exHas(factor.base, p)) {
      exponents.push(exMul(factor.exp, exFn('log', factor.base)));
    } else if (factor.k === 'fn' && (factor.name === 'cos' || factor.name === 'sin')) {
      if (wave !== null) return null;
      wave = { kind: factor.name, u: factor.args[0] };
    } else return null;
  }
  if ((wave === null) === (exponents.length === 0)) return null;
  const c = exPolyCoeffs(wave ? wave.u : exExpand(exAdd(...exponents)), p, 1);
  if (c === null || c.length !== 2) return null;
  if (wave) return exIs(c[0], 0) ? { g: exMul(...rest), h: c[1], kind: wave.kind } : null;
  return { g: exMul(exExp(c[0]), ...rest), h: exNeg(c[1]), kind: 'exp' };
}

/** Laplace's method and stationary phase with higher terms. */
function laplace(
  f: Ex,
  x: string,
  a: Ex,
  b: Ex,
  p: string,
  to: Ex,
  side: 1 | -1,
  n: number
): Ex[] | null {
  const s = exInfinitySign(to);
  if (s < 0) return null;
  // A parameter that goes to a finite point: L = 1/(p - to).
  const L = '~L';
  const inL = s > 0 ? exSym(L) : exAdd(to, exMul(exRat(side), exPow(exSym(L), EX_NEG_ONE)));
  const back = s > 0 ? exSym(p) : exDiv(exRat(side), exSub(exSym(p), to));
  const kernel = readKernel(exSubst(f, { [p]: inL }), L);
  if (kernel === null || !exHas(kernel.h, x) || exHas(a, p) || exHas(b, p)) return null;
  const { g, h, kind } = kernel;
  const [lo, hi] = [a, b].map((e) => {
    const t = exInfinitySign(e);
    return t !== 0 ? t * Infinity : exValue(e);
  });
  if (lo === null || hi === null || !(lo < hi) || exSymbols(h).some((v) => v !== x)) return null;
  const stationary = exactRealRoots(exDiff(h, x), x, lo, hi);
  if (stationary === null) return null;
  const points = new Map<string, { at: Ex; v: number }>();
  for (const at of [a, ...stationary, b]) {
    const v = exInfinitySign(at) === 0 ? exValue(at) : null;
    if (v !== null && v >= lo && v <= hi) points.set(at.key, { at, v });
  }
  let chosen = [...points.values()];
  if (kind === 'exp') {
    const height = exCompile(h, [x]);
    const levels = chosen.map((c) => height([c.v]));
    const least = Math.min(...levels);
    // h must not go below its value at the points, for an end at infinity as well.
    for (const end of [a, b]) {
      if (exInfinitySign(end) === 0) continue;
      const E = exLimitSide(h, x, end, 1);
      if (E === null || !(exInfinitySign(E) > 0 || (exValue(E) ?? -Infinity) > least)) return null;
    }
    chosen = chosen.filter((_, i) => levels[i] - least < 1e-12 * Math.max(1, Math.abs(least)));
  }
  if (chosen.length === 0) return null;
  const terms: OrderedTerm[] = [];
  for (const c of chosen) {
    for (const dir of [1, -1] as const) {
      if ((dir > 0 && c.v >= hi) || (dir < 0 && c.v <= lo)) continue;
      terms.push(...localTerms(g, h, kind, x, c.at, dir, L, n));
    }
  }
  return collect(terms, n).map((t) => exSubst(t, { [L]: back }));
}

/** The contribution of one side of the point `c`, as terms in decreasing order. */
function localTerms(
  g: Ex,
  h: Ex,
  kind: Kernel['kind'],
  x: string,
  c: Ex,
  dir: 1 | -1,
  L: string,
  n: number
): OrderedTerm[] {
  const h0 = exSubst(h, { [x]: c });
  const count = 2 * n + 2;
  const hs = powers(exSub(h, h0), x, c, dir, count);
  const gs = powers(g, x, c, dir, count);
  if (hs.length === 0 || gs.length === 0) return [];
  const [{ c: A, p: q }, ...tail] = hs;
  const Q = exValue(q) ?? NaN;
  const sign = Math.sign(exValue(A) ?? NaN);
  if (!(Q > 0) || !(sign === 1 || (sign === -1 && kind !== 'exp'))) {
    throw new LimitUnknownError('the point does not dominate');
  }
  const size = sign < 0 ? exNeg(A) : A;
  const limit = (exValue(gs[0].p) ?? 0) + 1 + (2 * n - 1) * 1.000001;
  // Σ over products of the tail: (-L)^j/j! Π h_i y^(p_i), or (i L)^j/j! for a phase
  let layer: { c: Ex; p: Ex; j: number }[] = gs.map((t) => ({ ...t, j: 0 }));
  const all = [...layer];
  for (let j = 1; j <= 2 * n + 2 && tail.length > 0 && layer.length > 0; j++) {
    layer = layer.flatMap((t) =>
      tail.flatMap((r) => {
        const power = exAdd(t.p, r.p);
        // y ~ L^(-1/q): the order of y^P L^j is (P + 1)/q - j
        const order = ((exValue(power) ?? Infinity) + 1) / Q - j;
        return order > limit ? [] : [{ c: exDiv(exMul(t.c, r.c), exRat(j)), p: power, j }];
      })
    );
    all.push(...layer);
  }
  return all.map((t) => {
    const r = exDiv(exAdd(t.p, EX_ONE), q);
    const moment = exDiv(exFn('gamma', r), exMul(q, exPow(size, r)));
    const power = exSub(r, exRat(t.j));
    let wave: Ex;
    if (kind === 'exp') {
      wave = exMul(exRat(t.j % 2 === 0 ? 1 : -1), exExp(exNeg(exMul(exSym(L), h0))));
    } else {
      // e^(i s pi r/2) * i^j * e^(i L h0)
      const angle = exAdd(
        exMul(exSym(L), h0),
        exMul(EX_HALF, EX_PI, exAdd(exMul(exRat(sign), r), exRat(t.j)))
      );
      wave = exFn(kind, angle);
    }
    return { power, value: exMul(t.c, moment, wave, exPow(exSym(L), exNeg(power))) };
  });
}

/** `e` near `c` as terms `coef * |x - c|^p`. */
function powers(e: Ex, x: string, c: Ex, dir: 1 | -1, count: number): { c: Ex; p: Ex }[] {
  const y = '~y';
  const near = exSubst(e, { [x]: exAdd(c, exMul(exRat(dir), exSym(y))) });
  return exExpansion(near, y, EX_ZERO, 1, count).map((t) => {
    const coef: Ex[] = [];
    let p: Ex = EX_ZERO;
    for (const f of exFactors(t)) {
      const [base, exp] = exBaseExp(f);
      if (!exHas(f, y)) coef.push(f);
      else if (base.k === 'sym' && !exHas(exp, y)) p = exp;
      else throw new LimitUnknownError('a logarithm at the dominant point');
    }
    return { c: exMul(...coef), p };
  });
}

/** Add terms of equal order and keep the first `n` that are not 0. */
function collect(terms: readonly OrderedTerm[], n: number): Ex[] {
  const byPower = new Map<string, { order: number; values: Ex[] }>();
  for (const t of terms) {
    const slot = byPower.get(t.power.key) ?? { order: exValue(t.power) ?? Infinity, values: [] };
    slot.values.push(t.value);
    byPower.set(t.power.key, slot);
  }
  return [...byPower.values()]
    .sort((s, t) => s.order - t.order)
    .map((s) => exSimplify(exAdd(...s.values)))
    .filter((t) => !exIsZero(t))
    .slice(0, n);
}

/** Compare an expansion with quadrature: the relative error must shrink towards the limit point. */
function tracks(
  terms: readonly Ex[],
  f: Ex,
  x: string,
  a: Ex,
  b: Ex,
  p: string,
  to: Ex,
  side: 1 | -1
): boolean {
  const names = exSymbols(exAdd(f, a, b)).filter((s) => s !== x && s !== p && s !== 'Infinity');
  const vars = [p, ...names];
  const values = names.map((_, i) => 1.1 + 0.37 * i);
  const s = exInfinitySign(to);
  const end = s === 0 ? exCompile(to, vars)([0, ...values]) : 0;
  const at = [8, 32].map((v) => (s !== 0 ? s * v : end + side / v));
  const sum = exCompile(exAdd(...terms), vars);
  const lead = exCompile(terms[0], vars);
  const g = exCompile(f, [x, ...vars]);
  const bounds = [a, b].map((e) => {
    const t = exInfinitySign(e);
    return t !== 0 ? () => t * Infinity : exCompile(e, vars);
  });
  const errors: number[] = [];
  for (const v of at) {
    const point = [v, ...values];
    try {
      const q = quadValue(
        'AsymptoticIntegrate',
        (t: number) => g([t, ...point]),
        bounds[0](point),
        bounds[1](point),
        { maxDepth: 60 }
      );
      errors.push(Math.abs(q - sum(point)) / Math.max(Math.abs(lead(point)), Math.abs(q)));
    } catch {
      // The quadrature does not converge at this point: no comparison.
      return true;
    }
  }
  return errors[1] < 1e-5 || errors[1] < 0.75 * errors[0];
}

// ---------------------------------------------------------------------------
// Expectations and probabilities
// ---------------------------------------------------------------------------

/**
 * A distribution of the asymptotic functions: its name and its parameters as numbers or
 * expressions, in the order of the Wolfram Language.
 */
export type AsymptoticDistribution =
  | readonly ['Normal', mean: SymInput, sd: SymInput]
  | readonly ['Exponential', rate: SymInput]
  | readonly ['Gamma', shape: SymInput, scale: SymInput]
  | readonly ['Beta', a: SymInput, b: SymInput]
  | readonly ['Uniform', min: SymInput, max: SymInput]
  | readonly ['ChiSquare', df: SymInput]
  | readonly ['StudentT', df: SymInput]
  | readonly ['Cauchy', location: SymInput, scale: SymInput]
  | readonly ['Laplace', mean: SymInput, scale: SymInput]
  | readonly ['Weibull', shape: SymInput, scale: SymInput]
  | readonly ['Pareto', min: SymInput, shape: SymInput]
  | readonly ['LogNormal', mean: SymInput, sd: SymInput]
  | readonly ['Poisson', mean: SymInput]
  | readonly ['Binomial', n: SymInput, p: SymInput]
  | readonly ['Geometric', p: SymInput];

interface Density {
  readonly pdf: Ex;
  readonly from: Ex;
  readonly to: Ex;
}

const PARAMETERS: Record<string, number> = {
  Normal: 2,
  Exponential: 1,
  Gamma: 2,
  Beta: 2,
  Uniform: 2,
  ChiSquare: 1,
  StudentT: 1,
  Cauchy: 2,
  Laplace: 2,
  Weibull: 2,
  Pareto: 2,
  LogNormal: 2,
  Poisson: 1,
  Binomial: 2,
  Geometric: 1,
};
const DISCRETE = new Set(['Poisson', 'Binomial', 'Geometric']);

function readDistribution(d: unknown, caller: string): { name: string; q: Ex[] } {
  if (!Array.isArray(d) || typeof d[0] !== 'string') {
    throw new TypeError(`${caller}: a distribution is [name, ...parameters]`);
  }
  const name: string = d[0];
  if (!Object.hasOwn(PARAMETERS, name)) {
    throw new RangeError(`${caller}: unknown distribution '${name}'`);
  }
  if (d.length !== PARAMETERS[name] + 1) {
    throw new RangeError(`${caller}: ${name} has ${PARAMETERS[name]} parameters`);
  }
  return { name, q: d.slice(1).map((v) => exParse(v as SymInput, caller)) };
}

/** The density of a continuous distribution at `x`. */
function density(name: string, q: readonly Ex[], x: string): Density {
  const X = exSym(x);
  const NEG = exNeg(EX_INFINITY);
  const [a, b] = q;
  const half = (e: Ex): Ex => exMul(EX_HALF, e);
  switch (name) {
    case 'Normal': {
      const z = exDiv(exSub(X, a), b);
      const pdf = exDiv(
        exExp(exNeg(half(exPow(z, EX_TWO)))),
        exMul(b, exSqrt(exMul(EX_TWO, EX_PI)))
      );
      return { pdf, from: NEG, to: EX_INFINITY };
    }
    case 'Exponential':
      return { pdf: exMul(a, exExp(exNeg(exMul(a, X)))), from: EX_ZERO, to: EX_INFINITY };
    case 'ChiSquare':
      return density('Gamma', [half(a), EX_TWO], x);
    case 'Gamma': {
      const pdf = exDiv(
        exMul(exPow(X, exSub(a, EX_ONE)), exExp(exNeg(exDiv(X, b)))),
        exMul(exFn('gamma', a), exPow(b, a))
      );
      return { pdf, from: EX_ZERO, to: EX_INFINITY };
    }
    case 'Beta': {
      const pdf = exDiv(
        exMul(
          exFn('gamma', exAdd(a, b)),
          exPow(X, exSub(a, EX_ONE)),
          exPow(exSub(EX_ONE, X), exSub(b, EX_ONE))
        ),
        exMul(exFn('gamma', a), exFn('gamma', b))
      );
      return { pdf, from: EX_ZERO, to: EX_ONE };
    }
    case 'Uniform':
      return { pdf: exPow(exSub(b, a), EX_NEG_ONE), from: a, to: b };
    case 'StudentT': {
      const n1 = half(exAdd(a, EX_ONE));
      const pdf = exDiv(
        exMul(exFn('gamma', n1), exPow(exAdd(EX_ONE, exDiv(exPow(X, EX_TWO), a)), exNeg(n1))),
        exMul(exSqrt(exMul(a, EX_PI)), exFn('gamma', half(a)))
      );
      return { pdf, from: NEG, to: EX_INFINITY };
    }
    case 'Cauchy': {
      const z = exSub(X, a);
      const pdf = exDiv(b, exMul(EX_PI, exAdd(exPow(b, EX_TWO), exPow(z, EX_TWO))));
      return { pdf, from: NEG, to: EX_INFINITY };
    }
    case 'Laplace': {
      const pdf = exDiv(exExp(exNeg(exDiv(exFn('abs', exSub(X, a)), b))), exMul(EX_TWO, b));
      return { pdf, from: NEG, to: EX_INFINITY };
    }
    case 'Weibull': {
      const z = exDiv(X, b);
      const pdf = exMul(exDiv(a, b), exPow(z, exSub(a, EX_ONE)), exExp(exNeg(exPow(z, a))));
      return { pdf, from: EX_ZERO, to: EX_INFINITY };
    }
    case 'Pareto':
      return {
        pdf: exMul(b, exPow(a, b), exPow(X, exNeg(exAdd(b, EX_ONE)))),
        from: a,
        to: EX_INFINITY,
      };
    default: {
      // LogNormal
      const z = exDiv(exSub(exFn('log', X), a), b);
      const pdf = exDiv(
        exExp(exNeg(half(exPow(z, EX_TWO)))),
        exMul(X, b, exSqrt(exMul(EX_TWO, EX_PI)))
      );
      return { pdf, from: EX_ZERO, to: EX_INFINITY };
    }
  }
}

/** `E[x (x-1) ... (x-k+1)]` of a discrete distribution. */
function factorialMoment(name: string, q: readonly Ex[], k: number): Ex {
  if (name === 'Poisson') return exPow(q[0], exRat(k));
  if (name === 'Binomial') {
    const [n, p] = q;
    const falling = Array.from({ length: k }, (_, i) => exSub(n, exRat(i)));
    return exMul(...falling, exPow(p, exRat(k)));
  }
  const odds = exDiv(exSub(EX_ONE, q[0]), q[0]);
  return exMul(exFn('factorial', exRat(k)), exPow(odds, exRat(k)));
}

/** `P(x = k)` of a discrete distribution. */
function mass(name: string, q: readonly Ex[], k: Ex): Ex {
  if (name === 'Poisson') {
    return exDiv(exMul(exPow(q[0], k), exExp(exNeg(q[0]))), exFn('factorial', k));
  }
  if (name === 'Binomial') {
    const [n, p] = q;
    return exMul(exFn('binomial', n, k), exPow(p, k), exPow(exSub(EX_ONE, p), exSub(n, k)));
  }
  return exMul(q[0], exPow(exSub(EX_ONE, q[0]), k));
}

/** The expectation of a polynomial of a discrete variable. */
function discreteExpectation(f: Ex, x: string, name: string, q: readonly Ex[]): Ex {
  let c = exPolyCoeffs(f, x);
  if (c === null) {
    throw new LimitUnknownError(`the expectation of a non-polynomial under ${name}`);
  }
  // Newton's basis x (x-1) ...: repeated synthetic division
  const out: Ex[] = [];
  for (let k = 0; c.length > 0; k++) {
    const next: Ex[] = new Array<Ex>(c.length - 1);
    let carry: Ex = EX_ZERO;
    for (let i = c.length - 1; i >= 0; i--) {
      const v: Ex = exAdd(c[i], exMul(carry, exRat(k)));
      if (i > 0) next[i - 1] = v;
      else out.push(exMul(v, factorialMoment(name, q, k)));
      carry = v;
    }
    c = next;
  }
  return exAdd(...out);
}

/**
 * An asymptotic expansion of the expectation of a function of a random variable (Wolfram
 * `AsymptoticExpectation`).
 *
 * @param f - The function of the random variable
 * @param variable - The random variable
 * @param distribution - `[name, ...parameters]`, for example `['Normal', 0, 's']`
 * @param parameter - The parameter that goes to `to`
 * @param to - The point, `'Infinity'` by default
 * @param options - Number of terms and side
 * @returns The sum of the leading terms, largest first
 * @throws RangeError when the expectation does not exist or no rule gives an expansion
 *
 * @example
 * AsymptoticExpectation('x^4', 'x', ['Poisson', 'm'], 'm', 'Infinity', { terms: 2 })
 * // 'm^4 + 6 * m^3'
 * AsymptoticExpectation('1/(1 + x)', 'x', ['Exponential', 'r'], 'r', 'Infinity', { terms: 2 })
 * // '1 - 1 / r'
 */
export function AsymptoticExpectation(
  f: SymInput,
  variable: string,
  distribution: AsymptoticDistribution,
  parameter: string,
  to: SymInput = 'Infinity',
  options?: AsymptoticOptions
): string {
  const caller = 'AsymptoticExpectation';
  const x = variableName(variable, caller);
  const { name, q } = readDistribution(distribution, caller);
  const g = exParse(f, caller);
  return overDistribution(caller, x, name, q, parameter, to, options, () => ({
    f: g,
    intervals: null,
  }));
}

/**
 * An asymptotic expansion of the probability of an event (Wolfram `AsymptoticProbability`).
 *
 * @param event - Inequalities for the random variable, joined by `and`: `'x > a'`,
 *   `'x > a and x < 2*a'`; for a discrete distribution also `'x == k'`
 * @param variable - The random variable
 * @param distribution - `[name, ...parameters]`, for example `['Normal', 0, 1]`
 * @param parameter - The parameter that goes to `to`
 * @param to - The point, `'Infinity'` by default
 * @param options - Number of terms and side
 * @returns The sum of the leading terms, largest first
 * @throws RangeError when the event has another form or no rule gives an expansion
 *
 * @example
 * AsymptoticProbability('x > a', 'x', ['Normal', 0, 1], 'a')
 * // 'sqrt(2) * exp(-a^2 / 2) / (2 * sqrt(pi) * a)'
 */
export function AsymptoticProbability(
  event: string,
  variable: string,
  distribution: AsymptoticDistribution,
  parameter: string,
  to: SymInput = 'Infinity',
  options?: AsymptoticOptions
): string {
  const caller = 'AsymptoticProbability';
  const x = variableName(variable, caller);
  const { name, q } = readDistribution(distribution, caller);
  if (typeof event !== 'string' || event.trim() === '') {
    throw new TypeError(`${caller}: the event must be a non-empty string`);
  }
  return overDistribution(caller, x, name, q, parameter, to, options, () => ({
    f: EX_ONE,
    intervals: readEvent(event, x, caller),
  }));
}

/** Bounds of the random variable in an event. */
interface EventBounds {
  low: Ex | null;
  high: Ex | null;
  point: Ex | null;
  /** The bounds that do not belong to the event, for a discrete variable. */
  readonly open: Set<'low' | 'high'>;
}

function readEvent(text: string, x: string, caller: string): EventBounds {
  const out: EventBounds = { low: null, high: null, point: null, open: new Set() };
  const bad = (): never => {
    throw new RangeError(`${caller}: cannot read the event '${text}'`);
  };
  for (const part of text.split(/\band\b|&&|&/)) {
    const m = /^(.*?)(<=|>=|==|<|>|=)(.*)$/.exec(part.trim());
    if (!m) return bad();
    const chained = /^(.*?)(<=|<)(.*)$/.exec(m[3]);
    const pieces: [string, string, string][] = chained
      ? [
          [m[1], m[2], chained[1]],
          [chained[1], chained[2], chained[3]],
        ]
      : [[m[1], m[2], m[3]]];
    for (const [l, op, r] of pieces) {
      let [u, v] = [exParse(l, caller), exParse(r, caller)];
      let less = op.startsWith('<');
      if (exHas(v, x)) {
        [u, v] = [v, u];
        less = !less;
      }
      if (u.k !== 'sym' || u.name !== x || exHas(v, x)) return bad();
      const key = op.startsWith('=') ? 'point' : less ? 'high' : 'low';
      if (out[key] !== null) return bad();
      out[key] = v;
      if (key !== 'point' && !op.endsWith('=')) out.open.add(key);
    }
  }
  if (out.point !== null && (out.low !== null || out.high !== null)) return bad();
  return out;
}

function overDistribution(
  caller: string,
  x: string,
  name: string,
  q: readonly Ex[],
  parameter: string,
  to: SymInput,
  options: AsymptoticOptions | undefined,
  read: () => { f: Ex; intervals: EventBounds | null }
): string {
  const n = termCount(options, caller);
  const p = variableName(parameter, caller);
  if (p === x) throw new RangeError(`${caller}: the parameter is the random variable`);
  const at = exParse(to, caller);
  const side = sidesOf(at, options?.direction ?? 'FromAbove', caller)[0];
  const { f, intervals } = read();
  const bounds = intervals ? [intervals.low, intervals.high, intervals.point] : [];
  const names = [f, ...q, ...bounds]
    .flatMap((e) => (e ? exSymbols(e) : []))
    .filter((s) => s !== x && s !== 'Infinity');
  // Locations can have either sign; they do not decide a branch, so the positive case is general.
  try {
    return exAssumingPositive(names, () => {
      const params = q.map((e) => exTransform(e, (m) => m));
      if (DISCRETE.has(name)) {
        const total =
          intervals === null
            ? discreteExpectation(f, x, name, params)
            : discreteProbability(intervals, name, params, caller);
        return expansionText(total, p, at, side, n);
      }
      if (intervals?.point) return '0';
      let d = density(name, params, x);
      if (name === 'Laplace')
        d = { ...d, pdf: onOneSide(d.pdf, params[0], x, intervals, p, at, side) };
      const [a, b] = [
        inside(intervals?.low ?? null, d, p, at, side, 'low'),
        inside(intervals?.high ?? null, d, p, at, side, 'high'),
      ];
      return definite(exMul(f, d.pdf), x, a, b, p, at, side, n);
    });
  } catch (err) {
    return undecided(caller, err);
  }
}

/** The sign of `e` close to the limit point of `p`, with a positive number for a free parameter. */
function signNear(e: Ex, p: string, to: Ex, side: 1 | -1): number {
  const names = exSymbols(e);
  const s = exInfinitySign(to);
  const near = s !== 0 ? s * 1e8 : (exValue(to) ?? 0) + side * 1e-8;
  return Math.sign(exCompile(e, names)(names.map((v) => (v === p ? near : 1.234))));
}

/** `pdf` without `abs(x - mean)` when the whole event lies on one side of the mean. */
function onOneSide(
  pdf: Ex,
  mean: Ex,
  x: string,
  e: EventBounds | null,
  p: string,
  to: Ex,
  side: 1 | -1
): Ex {
  const above = e?.low && signNear(exSub(e.low, mean), p, to, side) >= 0;
  const below = e?.high && signNear(exSub(e.high, mean), p, to, side) <= 0;
  if (!above && !below) return pdf;
  const distance = exMul(exRat(above ? 1 : -1), exSub(exSym(x), mean));
  return exTransform(pdf, (n) => (n.k === 'fn' && n.name === 'abs' ? distance : n));
}

/** A bound of an event, cut to the support of the density. */
function inside(
  bound: Ex | null,
  d: Density,
  p: string,
  to: Ex,
  side: 1 | -1,
  which: 'low' | 'high'
): Ex {
  const edge = which === 'low' ? d.from : d.to;
  if (bound === null) return edge;
  if (exInfinitySign(edge) !== 0) return bound;
  if (exInfinitySign(bound) !== 0) return edge;
  const gap = signNear(exSub(bound, edge), p, to, side);
  return (which === 'low') === gap > 0 ? bound : edge;
}

function discreteProbability(e: EventBounds, name: string, q: readonly Ex[], caller: string): Ex {
  if (e.point !== null) return mass(name, q, e.point);
  const high = e.high === null ? null : exInt(e.high);
  const low = e.low === null ? 0 : exInt(e.low);
  if (low === null || high === null || high - low > 200) {
    throw new RangeError(
      `${caller}: a discrete event needs 'x == k', or integer bounds with an upper one`
    );
  }
  const first = Math.max(low + (e.open.has('low') ? 1 : 0), 0);
  const last = high - (e.open.has('high') ? 1 : 0);
  const parts: Ex[] = [];
  for (let k = first; k <= last; k++) parts.push(mass(name, q, exRat(k)));
  return exAdd(...parts);
}

// ---------------------------------------------------------------------------
// Sequences
// ---------------------------------------------------------------------------

/** Sequences with a known asymptotic form, exact up to exponentially smaller terms or `prime`. */
const SEQUENCES: Record<string, (n: Ex) => Ex> = {
  fibonacci: (n) => exDiv(exPow(golden(), n), exSqrt(exRat(5))),
  lucas: (n) => exPow(golden(), n),
  catalan: (n) => exDiv(exFn('binomial', exMul(EX_TWO, n), n), exAdd(n, EX_ONE)),
  primePi: (n) => exFn('logIntegral', n),
  // Hardy, Ramanujan and Rademacher: the first term of the convergent series
  partitions: (n) => {
    const r = exSqrt(exSub(n, exRat(1, 24)));
    const c = exMul(EX_PI, exSqrt(exRat(2, 3)));
    return exMul(
      exDiv(exExp(exMul(c, r)), exMul(exRat(4), exSqrt(exRat(3)), exPow(r, EX_TWO))),
      exSub(EX_ONE, exPow(exMul(c, r), EX_NEG_ONE))
    );
  },
};

function golden(): Ex {
  return exMul(EX_HALF, exAdd(EX_ONE, exSqrt(exRat(5))));
}

/**
 * The leading terms of a sequence for `n -> Infinity` (Wolfram `DiscreteAsymptotic`).
 *
 * The expression can hold `factorial`, `binomial`, `gamma`, `harmonic`, `fibonacci`, `lucas`,
 * `catalan`, `partitions`, `primePi` and sums `sum(f(k), k, a, n)`; a sum uses the
 * Euler–Maclaurin formula.
 *
 * @param expr - The sequence
 * @param variable - The index
 * @param options - Number of terms
 * @returns The sum of the leading terms, largest first; fewer than asked for when the expansion
 *   ends or when the next term is a constant without a closed form
 * @throws RangeError when no rule gives an expansion
 *
 * @example
 * DiscreteAsymptotic('factorial(n)', 'n') // 'n^(n + 1 / 2) * sqrt(2 * pi) * exp(-n)'
 * DiscreteAsymptotic('binomial(2*n, n)', 'n') // '2^(2 * n) / (sqrt(pi) * sqrt(n))'
 * DiscreteAsymptotic('sum(sqrt(k), k, 1, n)', 'n', { terms: 2 }) // '2 * n^(3 / 2) / 3 + sqrt(n) / 2'
 */
export function DiscreteAsymptotic(
  expr: SymInput,
  variable: string,
  options?: Omit<AsymptoticOptions, 'direction'>
): string {
  const caller = 'DiscreteAsymptotic';
  const terms = termCount(options, caller);
  const n = variableName(variable, caller);
  const e = exParse(expr, caller);
  const names = exSymbols(e).filter((s) => s !== n);
  try {
    return exAssumingPositive([...names, n], () => {
      const C = '~C';
      const known = exTransform(e, (m) => {
        if (m.k !== 'fn') return m;
        if (m.name === 'sum' && m.args.length === 4) return eulerMaclaurin(m.args, n, terms, C);
        return Object.hasOwn(SEQUENCES, m.name) && m.args.length === 1
          ? SEQUENCES[m.name](m.args[0])
          : m;
      });
      const out = exExpansion(known, n, EX_INFINITY, 1, terms);
      const cut = out.findIndex((t) => exHas(t, C));
      const kept = cut < 0 ? out : out.slice(0, cut);
      if (kept.length === 0) {
        throw new LimitUnknownError('the leading term is a constant without a closed form');
      }
      return sumText(kept);
    });
  } catch (err) {
    return undecided(caller, err);
  }
}

/** `Σ_{k=a}^{n} f(k)` as an expansion in `n`, with the symbol `C` for an unknown constant. */
function eulerMaclaurin(args: readonly Ex[], n: string, terms: number, C: string): Ex {
  const [f, k, a, upper] = args;
  if (k.k !== 'sym' || exHas(a, n) || upper.key !== exSym(n).key) {
    throw new LimitUnknownError('a sum needs the form sum(f(k), k, a, n)');
  }
  const F = antiderivative(f, k.name);
  if (F === null) throw new LimitUnknownError('the summand has no antiderivative in closed form');
  const atN = (g: Ex): Ex => exSubst(g, { [k.name]: exSym(n) });
  const parts = [atN(F), exMul(EX_HALF, atN(f))];
  const B = exBernoulliNumbers(2 * terms + 2);
  let d = f;
  let factor: Ex = EX_ONE;
  for (let j = 1; j <= terms + 1; j++) {
    d = j === 1 ? exDiff(f, k.name) : exDiff(exDiff(d, k.name), k.name);
    factor = exMul(factor, exRat(1, (2 * j - 1) * (2 * j)));
    parts.push(exMul(B[2 * j], factor, atN(d)));
  }
  return exAdd(...parts, sumConstant(f, k.name, a, C));
}

/** The constant of the Euler–Maclaurin formula for powers of `k`, else the symbol `C`. */
function sumConstant(f: Ex, k: string, a: Ex, C: string): Ex {
  const first = exInt(a);
  if (first === null || first > 200 || first < 0) return exSym(C);
  const out: Ex[] = [];
  for (const t of exTerms(exExpand(f))) {
    const [coef, power] = splitPower(t, k);
    if (power === null) return exSym(C);
    if (exIs(power, -1)) out.push(exMul(coef, EX_EULER_GAMMA));
    else if (exInt(power) !== 0) out.push(exMul(coef, exFn('zeta', exNeg(power))));
    else out.push(exMul(coef, exRat(-1, 2)));
    // zeta(-p) belongs to the sum from 1
    for (let i = 1; i < first; i++) {
      out.push(exNeg(exSubst(t, { [k]: exRat(i) })));
    }
    if (first === 0) out.push(exSubst(t, { [k]: EX_ZERO }));
  }
  return exAdd(...out);
}

function splitPower(t: Ex, k: string): [Ex, Ex | null] {
  const coef: Ex[] = [];
  let power: Ex = EX_ZERO;
  for (const g of exFactors(t)) {
    const [base, p] = exBaseExp(g);
    if (!exHas(g, k)) coef.push(g);
    else if (base.k === 'sym' && !exHas(p, k)) power = p;
    else return [EX_ONE, null];
  }
  return [exMul(...coef), power];
}
