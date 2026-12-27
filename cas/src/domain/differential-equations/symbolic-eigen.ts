/**
 * Wolfram `DEigensystem` and `DEigenvalues` (#1619): eigenvalues of linear differential operators
 * in closed form.
 *
 * @packageDocumentation
 */
import { exactDefiniteIntegral } from '../antiderivative-rules/definite-integral.js';
import { evenRoot } from '../antiderivative-rules/rational-rule.js';
import {
  exCancel,
  exExpand,
  exFromCoeffs,
  exIsZero,
  exPolyCoeffs,
  exSign,
  exSimplify,
  exSubst,
  exValue,
} from '../calculus-kernel/ex-calculus.js';
import { exInfinitySign } from '../calculus-kernel/ex-limits.js';
import { exText } from '../calculus-kernel/ex-text.js';
import {
  EX_HALF,
  EX_NEG_ONE,
  EX_ONE,
  EX_PI,
  EX_TWO,
  EX_ZERO,
  exAdd,
  exAssumingPositive,
  exDiv,
  exExp,
  exFn,
  exHas,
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
  type Ex,
} from '../calculus-kernel/ex.js';
import type { ParameterRange, Range } from '../vector-fields/field-input.js';
import {
  readModeCount,
  readOperatorProblem,
  type OperatorProblem,
  type PointCondition,
} from './operator-input.js';

/** Eigenvalues and eigenfunctions as expressions, in the same order. */
export interface SymbolicEigensystem {
  /** The eigenvalues. */
  readonly eigenvalues: string[];
  /** The eigenfunctions; each is fixed up to a factor. */
  readonly eigenfunctions: string[];
}

/** Options of {@link DEigensystem}. */
export interface EigensystemOptions {
  /** Divide each eigenfunction by its L2 norm on the region (default `false`). */
  normalize?: boolean;
}

/** One eigenpair. */
interface Mode {
  readonly value: Ex;
  readonly fn: Ex;
}

/** The modes of one variable in their natural order. */
type Spectrum = (k: number) => Mode;

/** `alpha*u + beta*u' = 0` at one end. */
type EndCondition = readonly [alpha: Ex, beta: Ex];

/** `p u'' + q u' + r u` on a range. */
interface Operator1D {
  readonly p: Ex;
  readonly q: Ex;
  readonly r: Ex;
  readonly x: string;
  readonly range: Range;
  /** The condition at each end; `null` when none was given. */
  readonly ends: readonly [EndCondition | null, EndCondition | null];
  readonly periodic: boolean;
}

/**
 * The first eigenvalues and eigenfunctions of a linear differential operator in closed form
 * (Wolfram `DEigensystem`).
 *
 * It handles constant coefficients on an interval with Dirichlet, Neumann, mixed, equal Robin or
 * periodic conditions; the harmonic oscillator on the line and the half line; operators with
 * polynomial eigenfunctions on their natural interval (Legendre, Chebyshev, Jacobi, Hermite,
 * Laguerre); and sums of such operators in several variables on a box.
 *
 * @param operator - The operator applied to `u`, or `[operator, ...conditions]`. Conditions are
 *   homogeneous: `'u(0) = 0'`, `"u'(1) = 0"`, `'u(0, y) = 0'`, or `'u = 0'` for the whole boundary.
 *   An end without a condition has a zero derivative; at a singular or infinite end the function
 *   stays bounded
 * @param unknown - The function with its variables, such as `'u(x)'`
 * @param region - `['x', a, b]`, or a list of ranges
 * @param count - How many eigenvalues, smallest absolute value first. Symbols count as positive
 * @returns The eigenvalues and eigenfunctions
 * @throws RangeError when the spectrum has no closed form here, or the order depends on parameters
 *
 * @example
 * DEigensystem(["-u''(x)", 'u = 0'], 'u(x)', ['x', 0, 'L'], 2)
 * // { eigenvalues: ['pi^2 / L^2', '4 * pi^2 / L^2'],
 * //   eigenfunctions: ['sin(pi * x / L)', 'sin(2 * pi * x / L)'] }
 */
export function DEigensystem(
  operator: string | readonly string[],
  unknown: string,
  region: ParameterRange | readonly ParameterRange[],
  count: number,
  options: EigensystemOptions = {}
): SymbolicEigensystem {
  const { modes, problem } = eigenModes(operator, unknown, region, count, 'DEigensystem');
  const names = parameters(problem);
  return {
    eigenvalues: modes.map((m) => exText(m.value)),
    eigenfunctions: modes.map((m) =>
      exText(options.normalize ? exAssumingPositive(names, () => normalized(m.fn, problem)) : m.fn)
    ),
  };
}

/**
 * The first eigenvalues of a linear differential operator in closed form (Wolfram `DEigenvalues`).
 * The arguments and the supported operators are those of {@link DEigensystem}.
 *
 * @param operator - The operator, or `[operator, ...conditions]`
 * @param unknown - The function with its variables, such as `'u(x)'`
 * @param region - `['x', a, b]`, or a list of ranges
 * @param count - How many eigenvalues
 * @returns The eigenvalues, smallest absolute value first
 *
 * @example
 * DEigenvalues("-u''(x) + x^2*u(x)", 'u(x)', ['x', '-Infinity', 'Infinity'], 3) // ['1', '3', '5']
 */
export function DEigenvalues(
  operator: string | readonly string[],
  unknown: string,
  region: ParameterRange | readonly ParameterRange[],
  count: number
): string[] {
  const { modes } = eigenModes(operator, unknown, region, count, 'DEigenvalues');
  return modes.map((m) => exText(m.value));
}

function parameters(p: OperatorProblem): string[] {
  const all = [...p.terms.map((t) => t.coef), ...p.ranges.flatMap((r) => [r.from, r.to])];
  return [...new Set(all.flatMap(exSymbols))].filter(
    (s) => !p.u.vars.includes(s) && s !== 'pi' && s !== 'Infinity'
  );
}

function eigenModes(
  operator: string | readonly string[],
  unknown: string,
  region: ParameterRange | readonly ParameterRange[],
  count: number,
  caller: string
): { modes: Mode[]; problem: OperatorProblem } {
  const problem = readOperatorProblem(operator, unknown, region, caller);
  const n = readModeCount(count, caller);
  const modes = exAssumingPositive(parameters(problem), () => {
    const spectra = separate(problem, caller).map((op) => spectrumOf(op, caller));
    return firstModes(spectra, n, caller);
  });
  return { modes, problem };
}

/** One operator for each variable. */
function separate(problem: OperatorProblem, caller: string): Operator1D[] {
  const { u, terms, ranges } = problem;
  const parts = u.vars.map(() => [[], [], []] as [Ex[], Ex[], Ex[]]);
  for (const { d, coef } of terms) {
    const active = d.flatMap((k, i) => (k > 0 ? [i] : []));
    if (active.length > 1 || d.some((k) => k > 2)) {
      throw new RangeError(
        `${caller}: only derivatives of order 1 and 2 in one variable are known`
      );
    }
    for (const t of active.length === 0 ? exTerms(exExpand(coef)) : [coef]) {
      const uses = u.vars.flatMap((v, i) => (exHas(t, v) ? [i] : []));
      const owner = active[0] ?? uses[0] ?? 0;
      if (uses.some((i) => i !== owner)) {
        throw new RangeError(`${caller}: the variables of the operator do not separate`);
      }
      parts[owner][d[owner]].push(t);
    }
  }
  return u.vars.map((x, i) => {
    const [r, q, p] = parts[i].map((t) => exSimplify(exAdd(...t)));
    if (exIs(p, 0)) throw new RangeError(`${caller}: no second derivative in ${x}`);
    const { ends, periodic } = endConditions(problem, i, caller);
    return { p, q, r, x, range: ranges[i], ends, periodic };
  });
}

const DIRICHLET: EndCondition = [EX_ONE, EX_ZERO];

function endConditions(
  problem: OperatorProblem,
  i: number,
  caller: string
): Pick<Operator1D, 'ends' | 'periodic'> {
  const { from, to } = problem.ranges[i];
  if (problem.dirichlet) return { ends: [DIRICHLET, DIRICHLET], periodic: false };
  const ends: [EndCondition | null, EndCondition | null] = [null, null];
  for (const [v, side] of problem.sides) if (v === i) ends[side] = DIRICHLET;
  let matches = 0;
  for (const c of problem.points) {
    const at = new Set(c.map((t) => exSimplify(t.at).key));
    if (c.some((t) => t.order > 1) || [...at].some((k) => k !== from.key && k !== to.key)) {
      throw new RangeError(`${caller}: a condition must hold u and u' at an end of the range`);
    }
    if (at.size === 2) {
      if (!isPeriodic(c, matches)) throw new RangeError(`${caller}: unknown coupled condition`);
      matches++;
      continue;
    }
    const side = at.has(from.key) ? 0 : 1;
    if (ends[side] !== null) throw new RangeError(`${caller}: two conditions at one end`);
    const coef = (k: number): Ex => exAdd(...c.filter((t) => t.order === k).map((t) => t.coef));
    ends[side] = [coef(0), coef(1)];
  }
  if (matches !== 0 && (matches !== 2 || problem.points.length !== 2)) {
    throw new RangeError(`${caller}: periodic conditions need u(a) = u(b) and u'(a) = u'(b)`);
  }
  return { ends, periodic: matches === 2 };
}

/** `u^(order)(a) = u^(order)(b)`. */
function isPeriodic(c: PointCondition, order: number): boolean {
  return (
    c.length === 2 && c.every((t) => t.order === order) && exIsZero(exAdd(c[0].coef, c[1].coef))
  );
}

function spectrumOf(op: Operator1D, caller: string): Spectrum {
  const { p, q, r, x, range } = op;
  const [a, b] = [exInfinitySign(range.from), exInfinitySign(range.to)];
  const found =
    [p, q, r].every((c) => !exHas(c, x)) && a === 0 && b === 0
      ? constantCoefficients(op)
      : (oscillator(op) ?? polynomialFamily(op));
  if (found === null) {
    throw new RangeError(
      `${caller}: no closed form of the spectrum in ${x}; use NDEigensystem for a numerical one`
    );
  }
  return found;
}

function constantCoefficients(op: Operator1D): Spectrum | null {
  const { p, q, r, x, range } = op;
  const y = exSub(exSym(x), range.from);
  const L = exSub(range.to, range.from);
  // u = exp(m x) v removes the first derivative
  const m = exSimplify(exNeg(exDiv(q, exMul(EX_TWO, p))));
  const base = exSimplify(exSub(r, exDiv(exPow(q, EX_TWO), exMul(exRat(4), p))));
  const mode = (k: Ex, v: Ex): Mode => ({
    value: exSimplify(exExpand(exSub(base, exMul(p, exPow(k, EX_TWO))))),
    fn: exMul(exExp(exMul(m, exSym(x))), v),
  });
  const wave = (n: number, d: number): Ex => exSimplify(exDiv(exMul(exRat(n, d), EX_PI), L));
  const [cos, sin] = ['cos', 'sin'].map(
    (f) =>
      (k: Ex): Ex =>
        exFn(f, exSimplify(exMul(k, y)))
  );
  if (op.periodic) {
    if (!exIs(q, 0)) return null;
    return (i) => {
      const k = wave(2 * Math.ceil(i / 2), 1);
      return mode(k, i === 0 ? EX_ONE : (i % 2 === 1 ? cos : sin)(k));
    };
  }
  // alpha v + beta v' = 0
  const ends = op.ends.map((e) => {
    const [alpha, beta] = e ?? [EX_ZERO, EX_ONE];
    return [exSimplify(exAdd(alpha, exMul(beta, m))), beta] as const;
  });
  const fixed = ends.map((e) => exIs(e[1], 0));
  const free = ends.map((e) => exIsZero(e[0]));
  if (fixed[0] && fixed[1]) return (i) => mode(wave(i + 1, 1), sin(wave(i + 1, 1)));
  if (fixed[0] && free[1]) return (i) => mode(wave(2 * i + 1, 2), sin(wave(2 * i + 1, 2)));
  if (free[0] && fixed[1]) return (i) => mode(wave(2 * i + 1, 2), cos(wave(2 * i + 1, 2)));
  if (fixed[0] || fixed[1]) return null;
  const [h, h2] = ends.map((e) => exSimplify(exDiv(e[0], e[1])));
  if (!exIsZero(exSub(h, h2))) return null;
  return (i) => {
    if (i === 0) {
      // v = exp(-h y)
      const value = exSimplify(exExpand(exAdd(base, exMul(p, exPow(h, EX_TWO)))));
      return { value, fn: exExp(exSimplify(exExpand(exSub(exMul(m, exSym(x)), exMul(h, y))))) };
    }
    const k = wave(i, 1);
    if (exIsZero(h)) return mode(k, cos(k));
    return mode(k, exSub(exMul(k, cos(k)), exMul(h, sin(k))));
  };
}

/** `p u'' + (c2 x^2 + c1 x + c0) u` on the line, or on a half line from its centre. */
function oscillator(op: Operator1D): Spectrum | null {
  const { p, q, r, x, range } = op;
  const c = exPolyCoeffs(r, x, 2);
  if (!exIs(q, 0) || exHas(p, x) || c === null || c.length !== 3) return null;
  const w2 = exCancel(exNeg(exDiv(c[2], p)));
  if (exSign(w2) !== 1) return null;
  const centre = exSimplify(exNeg(exDiv(c[1], exMul(EX_TWO, c[2]))));
  const w = evenRoot(w2);
  const [a, b] = [exInfinitySign(range.from), exInfinitySign(range.to)];
  let step = 1;
  let first = 0;
  if (a === -1 && b === 1) {
    if (op.ends[0] || op.ends[1]) return null;
  } else {
    if (a !== -1 && b !== 1) return null;
    const side = b === 1 ? 0 : 1;
    const end = side === 0 ? range.from : range.to;
    if (!exIsZero(exSub(end, centre))) return null;
    const e = op.ends[side];
    step = 2;
    if (e !== null && exIs(e[1], 0)) first = 1;
    else if (e !== null && !exIs(e[0], 0)) return null;
  }
  const y = exSub(exSym(x), centre);
  const base = exSub(c[0], exDiv(exPow(c[1], EX_TWO), exMul(exRat(4), c[2])));
  return (i) => {
    const n = first + step * i;
    // Hermite polynomial H_n(sqrt(w) y)
    let [h0, h1]: [Ex, Ex] = [EX_ONE, exMul(EX_TWO, exSym('~z'))];
    for (let k = 1; k <= n; k++) {
      const next = exSub(exMul(EX_TWO, exSym('~z'), h1), exMul(exRat(2 * k), h0));
      [h0, h1] = [h1, exExpand(next)];
    }
    const z = exMul(exSqrt(w), y);
    return {
      value: exSimplify(exExpand(exSub(base, exMul(exRat(2 * n + 1), p, w)))),
      fn: exMul(
        exExp(exNeg(exMul(EX_HALF, w, exPow(y, EX_TWO)))),
        exSimplify(exSubst(h0, { ['~z']: z }))
      ),
    };
  };
}

/** Operators that map polynomials of degree n to such polynomials, on their natural interval. */
function polynomialFamily(op: Operator1D): Spectrum | null {
  const { x, range } = op;
  const p = exPolyCoeffs(exExpand(op.p), x, 2);
  const q = exPolyCoeffs(exExpand(op.q), x, 1);
  const r = exHas(op.r, x) ? null : op.r;
  if (p === null || q === null || r === null || op.ends[0] || op.ends[1]) return null;
  if (!naturalEnd(op, range.from, 1) || !naturalEnd(op, range.to, -1)) return null;
  const at = (c: readonly Ex[], k: number): Ex => c[k] ?? EX_ZERO;
  const valueOf = (n: number): Ex =>
    exAdd(exMul(exRat(n * (n - 1)), at(p, 2)), exMul(exRat(n), at(q, 1)), r);
  return (n) => {
    const value = valueOf(n);
    const c: Ex[] = new Array<Ex>(n + 1).fill(EX_ZERO);
    c[n] = EX_ONE;
    for (let k = n - 1; k >= 0; k--) {
      // (value - value_k) c_k = (k+1)(k p1 + q0) c_(k+1) + (k+2)(k+1) p0 c_(k+2)
      const up = exMul(exRat(k + 1), exAdd(exMul(exRat(k), at(p, 1)), at(q, 0)), c[k + 1]);
      const up2 = k + 2 <= n ? exMul(exRat((k + 2) * (k + 1)), at(p, 0), c[k + 2]) : EX_ZERO;
      c[k] = exCancel(exDiv(exAdd(up, up2), exSub(value, valueOf(k))));
    }
    return { value: exSimplify(exExpand(value)), fn: exSimplify(exFromCoeffs(c, x)) };
  };
}

/**
 * True when polynomials have a finite norm at the end with the weight `exp(∫ q/p)/p`, and the end
 * needs no condition. `inward` is the direction into the interval.
 */
function naturalEnd(op: Operator1D, end: Ex, inward: 1 | -1): boolean {
  const { p, q, x } = op;
  const c = exPolyCoeffs(exExpand(p), x, 2) ?? [];
  if (exInfinitySign(end) !== 0) {
    if (c.length > 2) return false;
    const slope = exPolyCoeffs(exExpand(q), x, 1)?.[1] ?? EX_ZERO;
    const s = exSign(exDiv(slope, c[c.length - 1]));
    // p constant: exp(q1 x^2/(2 p)); p linear: exp(q1 x/p1)
    return s !== null && (c.length === 1 ? s < 0 : s * -inward < 0);
  }
  const at = { [x]: end };
  if (c.length < 2 || !exIsZero(exSubst(p, at))) return false;
  const slope = exSubst(exAdd(c[1], exMul(EX_TWO, c[2] ?? EX_ZERO, exSym(x))), at);
  if (exIsZero(slope)) return false;
  return exSign(exSimplify(exDiv(exSubst(q, at), slope))) === 1;
}

/** The `n` modes with the smallest absolute value; products over the variables. */
function firstModes(spectra: readonly Spectrum[], n: number, caller: string): Mode[] {
  const size = spectra.length === 1 ? n + 8 : n + 2;
  const lists = spectra.map((s) => Array.from({ length: size }, (_, k) => s(k)));
  let all: Mode[] = lists[0];
  for (const next of lists.slice(1)) {
    all = all.flatMap((m) =>
      next.map((t) => ({
        value: exSimplify(exAdd(m.value, t.value)),
        fn: exMul(m.fn, t.fn),
      }))
    );
  }
  // Doubles for the order: the values, or their ratios to one of them
  const scale = all.find((m) => !exIsZero(m.value))?.value ?? EX_ONE;
  const known = all.every((m) => exValue(m.value) !== null);
  const v = all.map((m) => exValue(known ? m.value : exSimplify(exCancel(exDiv(m.value, scale)))));
  if (v.some((s) => s === null)) {
    if (spectra.length > 1) {
      throw new RangeError(`${caller}: the order of the eigenvalues depends on the parameters`);
    }
    return all.slice(0, n);
  }
  if (spectra.length === 1) {
    // A shift can put a later mode first: go on until the absolute values only grow
    for (let k = size; k < 5000; k++) {
      const [s, t] = [v[k - 2] ?? 0, v[k - 1] ?? 0];
      const nth = v.map((w) => Math.abs(w ?? 0)).sort((i, j) => i - j)[n - 1];
      if (Math.abs(t) >= Math.abs(s) && Math.abs(t) > nth) break;
      const next = spectra[0](k);
      all.push(next);
      v.push(exValue(known ? next.value : exSimplify(exCancel(exDiv(next.value, scale)))) ?? 0);
    }
  } else if (lists.some((l) => l.some((m, i) => i > 0 && !grows(l[i - 1], m, scale, known)))) {
    throw new RangeError(`${caller}: the eigenvalues of one variable do not grow`);
  }
  return all
    .map((m, i) => ({ m, w: Math.abs(v[i] ?? 0), i }))
    .sort((s, t) => (Math.abs(s.w - t.w) <= 1e-12 * Math.max(s.w, t.w) ? s.i - t.i : s.w - t.w))
    .slice(0, n)
    .map((s) => s.m);
}

function grows(a: Mode, b: Mode, scale: Ex, known: boolean): boolean {
  const d = exSub(b.value, a.value);
  const v = exValue(known ? d : exSimplify(exCancel(exDiv(d, scale))));
  const start = exValue(known ? a.value : exSimplify(exCancel(exDiv(a.value, scale))));
  return v !== null && start !== null && v * (start < 0 ? -1 : 1) >= -1e-12;
}

/** `u / sqrt(∫ u^2)` on the region. */
function normalized(u: Ex, problem: OperatorProblem): Ex {
  let square: Ex = exExpand(exPow(u, EX_TWO));
  for (const { name, from, to } of problem.ranges) {
    const r = exactDefiniteIntegral(square, name, from, to);
    if (r.kind !== 'exact') {
      throw new RangeError('DEigensystem: no closed form of the norm of an eigenfunction');
    }
    square = r.value;
  }
  return exSimplify(exMul(u, exPow(exSimplify(square), exMul(EX_HALF, EX_NEG_ONE))));
}
