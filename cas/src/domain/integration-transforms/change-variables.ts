/**
 * Substitution in integrals and integration by parts (#1619).
 *
 * @packageDocumentation
 */
import { antiderivative } from '../antiderivative-rules/antiderivative-search.js';
import {
  exCancel,
  exCompile,
  exDiff,
  exEqual,
  exExpand,
  exIsZero,
  exLinear,
  exReplace,
  exSimplify,
  exSubst,
  exTransform,
  exValue,
} from '../calculus-kernel/ex-calculus.js';
import { exSolve } from '../calculus-kernel/ex-invert.js';
import {
  EX_INFINITY,
  EX_NEG_INFINITY,
  LimitUnknownError,
  exInfinitySign,
  exLimitSide,
} from '../calculus-kernel/ex-limits.js';
import { exParse } from '../calculus-kernel/ex-text.js';
import { trigSimplify } from '../calculus-kernel/ex-trig.js';
import {
  EX_ONE,
  EX_PI,
  EX_TWO,
  EX_ZERO,
  exAdd,
  exDiv,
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
  type Ex,
} from '../calculus-kernel/ex.js';
import type { SymInput } from '../symbolic-toolbox/expr-string.js';
import { shortest, simpleText, variableNames } from '../vector-fields/field-input.js';
import {
  mapIntegrals,
  markerOf,
  readMarker,
  usesName,
  type IntegralRange,
  type MarkedIntegral,
} from './marked-integral.js';

/** Numbers for free parameters while a branch is chosen. */
const SAMPLE = [1.37, 0.73, 2.19, 1.61, 0.58, 1.13];

/** The limit of `g` at one end of an interval of `x`; `inside` is 1 at the lower end. */
function endValue(g: Ex, x: string, at: Ex, inside: 1 | -1, caller: string): Ex {
  let v: Ex | null;
  try {
    v = exLimitSide(g, x, at, inside);
  } catch (err) {
    if (!(err instanceof LimitUnknownError)) throw err;
    v = null;
  }
  if (v === null) throw new RangeError(`${caller}: the substitution has no limit at a bound`);
  return v;
}

/** -1 when the interval is known to run downwards. */
function orientation(r: IntegralRange): 1 | -1 {
  if (!r.from || !r.to) return 1;
  const [a, b] = [r.from, r.to].map((e) => {
    const s = exInfinitySign(e);
    return s !== 0 ? s * Infinity : exValue(e);
  });
  return a !== null && b !== null && a > b ? -1 : 1;
}

/** A substitution `old(x) = next(u)` in one integral. */
interface Substitution {
  readonly old: Ex;
  readonly next: Ex;
  /** The new variable. */
  readonly u: string;
}

/** Points inside a range, with numbers for the parameters. */
function insidePoints(r: IntegralRange, names: readonly string[]): number[] {
  const at = names.map((_, i) => SAMPLE[i % SAMPLE.length]);
  const number = (e: Ex | null, open: number): number => {
    if (e === null) return open;
    const s = exInfinitySign(e);
    return s !== 0 ? s * Infinity : exCompile(e, names)(at);
  };
  let [a, b] = [number(r.from, 0), number(r.to, 1)];
  if (a > b) [a, b] = [b, a];
  if (Number.isFinite(a) && Number.isFinite(b))
    return [0.21, 0.5, 0.83].map((t) => a + t * (b - a));
  if (Number.isFinite(a)) return [0.3, 1.1, 4.2].map((t) => a + t);
  if (Number.isFinite(b)) return [0.3, 1.1, 4.2].map((t) => b - t);
  return [-2.3, 0.4, 3.1];
}

function substitute(
  f: Ex,
  r: IntegralRange,
  s: Substitution,
  caller: string
): { f: Ex; range: IntegralRange } {
  const x = r.name;
  const { old, next, u } = s;
  const W = '~W';
  const slope = exDiff(old, x);
  if (exIsZero(slope)) throw new RangeError(`${caller}: the old expression does not contain ${x}`);
  // f dx = f/old'(x) dW: first try to write it with old(x) alone.
  const h = shortest(exDiv(f, slope));
  let g: Ex | null = null;
  for (const form of [h, exCancel(h), exExpand(h)]) {
    const t = insertSymbol(form, old, x, W);
    if (!exHas(t, x)) {
      g = t;
      break;
    }
  }
  g ??= throughInverse(h, r, old, W, caller);
  const inU = trigSimplify(shortest(exMul(exSubst(g, { [W]: next }), exDiff(next, u))));
  if (!r.from || !r.to) return { f: inU, range: { name: u, from: null, to: null } };
  const o = orientation(r);
  const from = endValue(old, x, r.from, o, caller);
  const to = endValue(old, x, r.to, o === 1 ? -1 : 1, caller);
  const [a, b] = newBounds(next, u, from, to, caller);
  return { f: inU, range: { name: u, from: a, to: b } };
}

/** `h` with `old(x)` as the symbol `W`, also for `x^(k*n)` next to `x^n`. */
function insertSymbol(h: Ex, old: Ex, x: string, W: string): Ex {
  const direct = exReplace(h, new Map([[old.key, exSym(W)]]));
  if (!exHas(direct, x)) return direct;
  const line = exLinear(old, x);
  if (line !== null) {
    return shortest(exSubst(h, { [x]: exDiv(exSub(exSym(W), line[1]), line[0]) }));
  }
  if (old.k === 'pow' && old.base.k === 'sym') {
    const p = old.exp;
    return exTransform(h, (n) => {
      if (n.k !== 'pow' || n.base.k !== 'sym' || n.base.name !== x) return n;
      const q = exDiv(n.exp, p);
      return q.k === 'num' && q.d === 1n ? exPow(exSym(W), q) : n;
    });
  }
  if (old.k === 'fn' && old.name === 'exp') {
    return exTransform(h, (n) => {
      if (n.k !== 'fn' || n.name !== 'exp') return n;
      const q = exDiv(n.args[0], old.args[0]);
      return q.k === 'num' ? exPow(exSym(W), q) : n;
    });
  }
  if (old.k === 'fn' && (old.name === 'sin' || old.name === 'cos')) {
    const other = exFn(old.name === 'sin' ? 'cos' : 'sin', old.args[0]);
    return exTransform(direct, (n) =>
      n.k === 'pow' && n.base.key === other.key && n.exp.k === 'num' && n.exp.n % 2n === 0n
        ? exPow(exSub(EX_ONE, exPow(exSym(W), EX_TWO)), exDiv(n.exp, EX_TWO))
        : n
    );
  }
  return direct;
}

/** `h(x)` with `x = X(W)`, the inverse of `old` on the range. */
function throughInverse(h: Ex, r: IntegralRange, old: Ex, W: string, caller: string): Ex {
  const x = r.name;
  const names = exSymbols(exAdd(old, r.from ?? EX_ZERO, r.to ?? EX_ZERO)).filter(
    (n) => n !== x && n !== 'Infinity'
  );
  const values = names.map((_, i) => SAMPLE[i % SAMPLE.length]);
  let points: number[];
  let w: number[];
  try {
    points = insidePoints(r, names);
    const f = exCompile(old, [x, ...names]);
    w = points.map((t) => f([t, ...values]));
  } catch {
    throw new RangeError(`${caller}: the substitution has no closed inverse`);
  }
  for (const X of exSolve(old, x, exSym(W))) {
    const back = exCompile(X, [W, ...names]);
    const fits = points.every((t, i) => {
      const v = back([w[i], ...values]);
      return Math.abs(v - t) <= 1e-9 * Math.max(1, Math.abs(t));
    });
    if (fits) return exSimplify(exSubst(h, { [x]: X }));
  }
  throw new RangeError(
    `${caller}: the substitution is not one-to-one on the range, or its inverse has no closed form`
  );
}

/** The bounds of `u` with `next(u) = from` and `next(u) = to` on one monotone branch. */
function newBounds(next: Ex, u: string, from: Ex, to: Ex, caller: string): [Ex, Ex] {
  if (next.k === 'sym') return [from, to];
  const V = '~V';
  for (const inverse of exSolve(next, u, exSym(V))) {
    const ends: Ex[] = [];
    for (const [at, other] of [
      [from, to],
      [to, from],
    ]) {
      const p = exInfinitySign(at) !== 0 ? exInfinitySign(at) * Infinity : exValue(at);
      const q = exInfinitySign(other) !== 0 ? exInfinitySign(other) * Infinity : exValue(other);
      const inside = p !== null && q !== null && p > q ? -1 : 1;
      let v: Ex | null = null;
      try {
        v = exLimitSide(inverse, V, at, inside);
      } catch (err) {
        if (!(err instanceof LimitUnknownError)) throw err;
      }
      if (v !== null) ends.push(exSimplify(v));
    }
    if (ends.length === 2) return [ends[0], ends[1]];
  }
  throw new RangeError(`${caller}: the new bounds have no closed form`);
}

/**
 * Integration by substitution in an integral that is not evaluated (MATLAB
 * `changeIntegrationVariable`).
 *
 * @param F - Expression with `integral(f, x)` or `integral(f, x, a, b)` (also `int(...)`)
 * @param old - Expression of the old integration variable
 * @param next - Expression of the new integration variable that `old` becomes
 * @returns `F` with `old = next` substituted in its integrals
 * @throws RangeError when `F` has no such integral, or the substitution has no closed inverse on
 *   the range
 *
 * @example
 * changeIntegrationVariable('integral(f(x + c), x, a, b)', 'x + c', 'x')
 * // 'integral(f(x), x, a + c, b + c)'
 * changeIntegrationVariable('integral(cos(log(x)), x)', 'log(x)', 't')
 * // 'integral(cos(t) * exp(t), t)'
 */
export function changeIntegrationVariable(F: SymInput, old: SymInput, next: SymInput): string {
  const caller = 'changeIntegrationVariable';
  const from = exParse(old, caller);
  const to = exParse(next, caller);
  let changed = 0;
  const out = mapIntegrals(exParse(F, caller), caller, (m) => {
    const i = m.ranges.findIndex((r) => exHas(from, r.name));
    if (i < 0) return markerOf(m);
    const r = m.ranges[i];
    const others = new Set([
      ...exSymbols(exAdd(m.f, r.from ?? EX_ZERO, r.to ?? EX_ZERO)).filter((s) => s !== r.name),
      ...exSymbols(from).filter((s) => s !== r.name),
    ]);
    const fresh = exSymbols(to).filter((s) => !others.has(s));
    if (fresh.length !== 1) {
      throw new RangeError(`${caller}: the new expression must contain one new variable`);
    }
    const s = substitute(m.f, r, { old: from, next: to, u: fresh[0] }, caller);
    changed++;
    return markerOf({ f: s.f, ranges: m.ranges.map((q, j) => (j === i ? s.range : q)) });
  });
  if (changed === 0) {
    throw new RangeError(`${caller}: no integration variable occurs in the old expression`);
  }
  return simpleText(out);
}

/**
 * Integration by parts in an integral that is not evaluated (MATLAB `integrateByParts`):
 * `∫ u' v dx = u v - ∫ u v' dx` with `u' = du`.
 *
 * @param F - Expression with `integral(f, x)` or `integral(f, x, a, b)` (also `int(...)`)
 * @param du - The factor of the integrand that is integrated
 * @returns `F` after one step; the new integral stays unevaluated
 * @throws RangeError when `du` has no closed antiderivative or the boundary term is not finite
 *
 * @example
 * integrateByParts('integral(x^2*exp(x), x)', 'exp(x)')
 * // 'x^2 * exp(x) - integral(2 * x * exp(x), x)'
 * integrateByParts('integral(x*sin(x), x, 0, pi)', 'sin(x)') // 'pi - integral(-cos(x), x, 0, pi)'
 */
export function integrateByParts(F: SymInput, du: SymInput): string {
  const caller = 'integrateByParts';
  const d = exParse(du, caller);
  if (exIsZero(d)) throw new RangeError(`${caller}: du is 0`);
  const out = mapIntegrals(exParse(F, caller), caller, (m) => {
    if (m.ranges.length !== 1) {
      throw new RangeError(`${caller}: a multiple integral needs one step per variable`);
    }
    const [r] = m.ranges;
    const x = r.name;
    const u = integratedFactor(d, x);
    if (u === null) throw new RangeError(`${caller}: du has no antiderivative in closed form`);
    const v = shortest(exDiv(m.f, d));
    const rest = shortest(exMul(u, exDiff(v, x)));
    const uv = shortest(exMul(u, v));
    const next = exIsZero(rest) ? EX_ZERO : markerOf({ f: rest, ranges: [r] });
    if (!r.from || !r.to) return exSub(uv, next);
    const o = orientation(r);
    const edge = exSub(
      endValue(uv, x, r.to, o === 1 ? -1 : 1, caller),
      endValue(uv, x, r.from, o, caller)
    );
    if (exHas(edge, 'Infinity')) {
      throw new RangeError(`${caller}: the boundary term is not finite for this du`);
    }
    return exSub(edge, next);
  });
  return simpleText(out);
}

/** The antiderivative of `du`, also for the derivative of an unknown function. */
function integratedFactor(du: Ex, x: string): Ex | null {
  if (du.k === 'fn' && du.name === 'diff' && du.args.length === 3) {
    const [call, v, n] = du.args;
    if (v.k === 'sym' && v.name === x) {
      return exIs(n, 1) ? call : exFn('diff', call, v, exSub(n, EX_ONE));
    }
  }
  return exHas(du, x) ? antiderivative(du, x) : exMul(du, exSym(x));
}

// ---------------------------------------------------------------------------
// Several variables
// ---------------------------------------------------------------------------

/** Split `'u == x^2'` (or `=`) into its sides. */
function readEquation(text: unknown, caller: string): [Ex, Ex] {
  if (typeof text !== 'string') {
    throw new TypeError(`${caller}: a transformation is an equation string such as 'u == x^2'`);
  }
  const sides = text.split(/==?/);
  if (sides.length !== 2) throw new RangeError(`${caller}: '${text}' is not an equation`);
  return [exParse(sides[0], caller), exParse(sides[1], caller)];
}

/**
 * Change the variables of an integral that is not evaluated (Wolfram `IntegrateChangeVariables`).
 *
 * One variable: any transformation with a closed inverse on the range. Several variables: the
 * transformation must give the old variables (`'x == r*cos(t)'`) or be linear in both. The new
 * ranges are found for maps that act on each variable alone, for linear maps of the plane, and
 * for polar and spherical coordinates over the plane, the space, a disc, a ball, or their parts.
 *
 * @param integral - `integral(f, x, a, b)`, or `integral(f, x, a, b, y, c, d)` with `x` outermost
 *   and bounds of `y` that can depend on `x`; without bounds `integral(f, x, y)`
 * @param variables - The new variable or variables, outermost first
 * @param transformations - Equations between old and new variables
 * @returns The integral in the new variables, not evaluated
 * @throws RangeError when the transformation is singular or the new region is not of these kinds
 *
 * @example
 * IntegrateChangeVariables('integral(x*exp(x^2), x, 0, 2)', 'u', 'u == x^2')
 * // 'integral(exp(u) / 2, u, 0, 4)'
 */
export function IntegrateChangeVariables(
  integral: SymInput,
  variables: string | readonly string[],
  transformations: string | readonly string[]
): string {
  const caller = 'IntegrateChangeVariables';
  const next = variableNames(typeof variables === 'string' ? [variables] : variables, caller);
  const list = typeof transformations === 'string' ? [transformations] : transformations;
  if (!Array.isArray(list)) throw new TypeError(`${caller}: expected equations as strings`);
  const equations = list.map((t: unknown) => readEquation(t, caller));
  if (equations.length !== next.length) {
    throw new RangeError(`${caller}: ${next.length} variables need ${next.length} equations`);
  }
  const m = readMarker(exParse(integral, caller), caller);
  if (m === null)
    throw new RangeError(`${caller}: expected integral(f, x) or integral(f, x, a, b)`);
  if (m.ranges.length !== next.length) {
    throw new RangeError(`${caller}: ${m.ranges.length} integration variables, ${next.length} new`);
  }
  if (next.some((v) => usesName(m, v) || exHas(m.f, v))) {
    throw new RangeError(`${caller}: a new variable already occurs in the integral`);
  }
  if (next.length === 1) {
    const x = m.ranges[0].name;
    let [l, r] = equations[0];
    if (exHas(r, x)) [l, r] = [r, l];
    if (exHas(r, x) || exHas(l, next[0]) || !exHas(l, x) || !exHas(r, next[0])) {
      throw new RangeError(`${caller}: write the equation with ${x} and ${next[0]} on two sides`);
    }
    const s = substitute(m.f, m.ranges[0], { old: l, next: r, u: next[0] }, caller);
    return simpleText(markerOf({ f: s.f, ranges: [s.range] }));
  }
  return simpleText(exAdd(...changeSeveral(m, next, equations, caller).map(markerOf)));
}

function changeSeveral(
  m: MarkedIntegral,
  next: readonly string[],
  equations: readonly (readonly [Ex, Ex])[],
  caller: string
): MarkedIntegral[] {
  const old = m.ranges.map((r) => r.name);
  const X = oldInNew(old, equations, caller);
  const J = exSimplify(determinant(X.map((e) => next.map((v) => exDiff(e, v)))));
  if (exIsZero(J)) throw new RangeError(`${caller}: the Jacobian determinant is 0`);
  const inside = Object.fromEntries(old.map((v, i) => [v, X[i]]));
  const bounded = m.ranges.every((r) => r.from && r.to);
  const region = bounded ? newRegion(m, next, X, caller) : null;
  // In the ranges of polar and spherical coordinates the determinant is not negative.
  const size = region?.positive ?? positiveSize(J);
  const g = shortest(exMul(trigSimplify(exSubst(m.f, inside)), size));
  const pieces = region?.pieces ?? [next.map((name) => ({ name, from: null, to: null }))];
  return pieces.map((ranges) => ({ f: g, ranges }));
}

/** Each old variable as an expression of the new ones. */
function oldInNew(
  old: readonly string[],
  equations: readonly (readonly [Ex, Ex])[],
  caller: string
): Ex[] {
  const direct = old.map((v) => {
    for (const [l, r] of equations) {
      if (l.k === 'sym' && l.name === v && !old.some((o) => exHas(r, o))) return r;
      if (r.k === 'sym' && r.name === v && !old.some((o) => exHas(l, o))) return l;
    }
    return null;
  });
  if (direct.every((e) => e !== null)) return direct;
  // Linear in the old variables: Cramer's rule
  const rows: Ex[][] = [];
  const right: Ex[] = [];
  for (const [l, r] of equations) {
    const e = exExpand(exSub(l, r));
    const row = old.map((v) => exDiff(e, v));
    if (row.some((c) => old.some((v) => exHas(c, v)))) {
      throw new RangeError(`${caller}: give the old variables as functions of the new ones`);
    }
    rows.push(row);
    right.push(exNeg(exSubst(e, Object.fromEntries(old.map((v) => [v, EX_ZERO])))));
  }
  const D = determinant(rows);
  if (exIsZero(D)) throw new RangeError(`${caller}: the transformation is singular`);
  return old.map((_, j) =>
    exSimplify(exDiv(determinant(rows.map((r, i) => r.map((c, k) => (k === j ? right[i] : c)))), D))
  );
}

function determinant(a: readonly (readonly Ex[])[]): Ex {
  if (a.length === 1) return a[0][0];
  return exAdd(
    ...a[0].map((c, j) => {
      const minor = a.slice(1).map((r) => r.filter((_, k) => k !== j));
      return exMul(exRat(j % 2 === 0 ? 1 : -1), c, determinant(minor));
    })
  );
}

function positiveSize(J: Ex): Ex {
  const v = exValue(J);
  if (v !== null) return v < 0 ? exNeg(J) : J;
  return exFn('abs', J);
}

/** The new region: the ranges of its pieces, and the size of the determinant when its sign is known. */
interface NewRegion {
  readonly pieces: IntegralRange[][];
  readonly positive?: Ex;
}

function newRegion(
  m: MarkedIntegral,
  next: readonly string[],
  X: readonly Ex[],
  caller: string
): NewRegion {
  const region =
    separateRanges(m, next, X, caller) ??
    polarRanges(m, next, X) ??
    sphericalRanges(m, next, X) ??
    linearRanges(m, next, X);
  if (region === null) {
    throw new RangeError(
      `${caller}: no rule gives the new region; drop the bounds to change the integrand alone`
    );
  }
  return region;
}

/** Each old variable depends on one new variable. */
function separateRanges(
  m: MarkedIntegral,
  next: readonly string[],
  X: readonly Ex[],
  caller: string
): NewRegion | null {
  const of = X.map((e) => next.filter((v) => exHas(e, v)));
  if (of.some((v) => v.length !== 1) || new Set(of.flat()).size !== next.length) return null;
  const old = m.ranges.map((r) => r.name);
  if (m.ranges.some((r) => old.some((v) => exHas(exAdd(r.from ?? EX_ZERO, r.to ?? EX_ZERO), v)))) {
    return null;
  }
  const ranges = m.ranges.map((r, i): IntegralRange => {
    const [a, b] = newBounds(X[i], of[i][0], r.from ?? EX_ZERO, r.to ?? EX_ZERO, caller);
    const [p, q] = [a, b].map((e) => {
      const s = exInfinitySign(e);
      return s !== 0 ? s * Infinity : exValue(e);
    });
    if (p === null || q === null) {
      const slope = exValue(exDiff(X[i], of[i][0]));
      if (slope === null)
        throw new RangeError(`${caller}: the order of the new bounds is not known`);
      return slope < 0 ? { name: of[i][0], from: b, to: a } : { name: of[i][0], from: a, to: b };
    }
    return p > q ? { name: of[i][0], from: b, to: a } : { name: of[i][0], from: a, to: b };
  });
  // The order that the caller gave
  return { pieces: [next.map((v) => ranges.find((r) => r.name === v) ?? ranges[0])] };
}

/** Which half lines of a variable a range covers, with its radius. */
function halves(r: IntegralRange): { below: boolean; above: boolean; radius: Ex } | null {
  if (!r.from || !r.to) return null;
  const { from, to } = r;
  if (exIs(from, 0)) return { below: false, above: true, radius: to };
  if (exIs(to, 0)) return { below: true, above: false, radius: exNeg(from) };
  const mirrored =
    exInfinitySign(from) !== 0
      ? from.key === EX_NEG_INFINITY.key && to.key === EX_INFINITY.key
      : exEqual(from, exNeg(to));
  return mirrored ? { below: true, above: true, radius: to } : null;
}

/** The common radius of a ball in `m`, `Infinity` for the whole space, or null. */
function ballRadius(ranges: readonly IntegralRange[]): Ex | null {
  const parts = ranges.map(halves);
  const first = parts[0];
  if (!first || parts.some((p) => p === null)) return null;
  const R = first.radius;
  for (let i = 1; i < ranges.length; i++) {
    const radius = parts[i]?.radius ?? EX_ZERO;
    const expected =
      exInfinitySign(R) !== 0
        ? R
        : exSqrt(
            exSub(
              exPow(R, EX_TWO),
              exAdd(...ranges.slice(0, i).map((r) => exPow(exSym(r.name), EX_TWO)))
            )
          );
    if (radius.key !== expected.key && !exEqual(exPow(radius, EX_TWO), exPow(expected, EX_TWO))) {
      return null;
    }
  }
  return R;
}

/** The angle interval of the quadrants, or null when they are not one interval. */
function angleInterval(x: IntegralRange, y: IntegralRange): [Ex, Ex] | null {
  const [p, q] = [halves(x), halves(y)];
  if (!p || !q) return null;
  const at = (n: number, d: number): Ex => exMul(exRat(n, d), EX_PI);
  if (p.above && p.below) {
    if (q.above && q.below) return [EX_ZERO, at(2, 1)];
    return q.above ? [EX_ZERO, at(1, 1)] : [at(1, 1), at(2, 1)];
  }
  if (q.above && q.below) return p.above ? [at(-1, 2), at(1, 2)] : [at(1, 2), at(3, 2)];
  if (p.above) return q.above ? [EX_ZERO, at(1, 2)] : [at(3, 2), at(2, 1)];
  return q.above ? [at(1, 2), at(1, 1)] : [at(1, 1), at(3, 2)];
}

/** `x = r cos(t)`, `y = r sin(t)`, with other variables unchanged. */
function polarRanges(
  m: MarkedIntegral,
  next: readonly string[],
  X: readonly Ex[]
): NewRegion | null {
  for (const r of next) {
    for (const t of next) {
      if (r === t) continue;
      const [R, T] = [exSym(r), exSym(t)];
      const i = X.findIndex((e) => e.key === exMul(R, exFn('cos', T)).key);
      const j = X.findIndex((e) => e.key === exMul(R, exFn('sin', T)).key);
      if (i < 0 || j < 0) continue;
      const others = m.ranges.map((_, k) => k).filter((k) => k !== i && k !== j);
      if (others.some((k) => X[k].k !== 'sym')) return null;
      const names = [m.ranges[i].name, m.ranges[j].name];
      const pair = [m.ranges[i], m.ranges[j]].sort(
        (p, q) => m.ranges.indexOf(p) - m.ranges.indexOf(q)
      );
      const radius = ballRadius(pair);
      const angle = angleInterval(m.ranges[i], m.ranges[j]);
      if (radius === null || angle === null) return null;
      const all: IntegralRange[] = [
        { name: r, from: EX_ZERO, to: radius },
        { name: t, from: angle[0], to: angle[1] },
      ];
      for (const k of others) {
        const { from, to } = m.ranges[k];
        if ([from, to].some((e) => e && names.some((v) => exHas(e, v)))) return null;
        all.push({ name: (X[k] as Extract<Ex, { k: 'sym' }>).name, from, to });
      }
      return {
        pieces: [next.map((v) => all.find((q) => q.name === v) ?? all[0])],
        positive: R,
      };
    }
  }
  return null;
}

/** `x = r sin(p) cos(t)`, `y = r sin(p) sin(t)`, `z = r cos(p)` over a ball or the space. */
function sphericalRanges(
  m: MarkedIntegral,
  next: readonly string[],
  X: readonly Ex[]
): NewRegion | null {
  if (next.length !== 3) return null;
  for (const r of next) {
    for (const p of next.filter((v) => v !== r)) {
      const t = next.find((v) => v !== r && v !== p) ?? '';
      const [R, P, T] = [r, p, t].map(exSym);
      const find = (e: Ex): number => X.findIndex((q) => q.key === e.key);
      const i = find(exMul(R, exFn('sin', P), exFn('cos', T)));
      const j = find(exMul(R, exFn('sin', P), exFn('sin', T)));
      const k = find(exMul(R, exFn('cos', P)));
      if (i < 0 || j < 0 || k < 0) continue;
      const radius = ballRadius(m.ranges);
      const angle = angleInterval(m.ranges[i], m.ranges[j]);
      const height = halves(m.ranges[k]);
      if (radius === null || angle === null || height === null) return null;
      const half = exMul(exRat(1, 2), EX_PI);
      const all: IntegralRange[] = [
        { name: r, from: EX_ZERO, to: radius },
        { name: p, from: height.above ? EX_ZERO : half, to: height.below ? EX_PI : half },
        { name: t, from: angle[0], to: angle[1] },
      ];
      return {
        pieces: [next.map((v) => all.find((q) => q.name === v) ?? all[0])],
        positive: exMul(exPow(R, EX_TWO), exFn('sin', P)),
      };
    }
  }
  return null;
}

/**
 * A linear map of a plane region between two lines. The image is a convex polygon; it has one piece
 * for each interval of the first new variable between two of its corners.
 */
function linearRanges(
  m: MarkedIntegral,
  next: readonly string[],
  X: readonly Ex[]
): NewRegion | null {
  if (next.length !== 2 || m.ranges.some((r) => !r.from || !r.to)) return null;
  const [outer, inner] = m.ranges;
  const slopes = X.map((e) => next.map((v) => exValue(exDiff(e, v))));
  if (slopes.flat().some((s) => s === null)) return null;
  const [a, b] = [outer.from ?? EX_ZERO, outer.to ?? EX_ZERO];
  const [c, d] = [inner.from ?? EX_ZERO, inner.to ?? EX_ZERO];
  const x = outer.name;
  const at = (e: Ex, v: Ex): Ex => exSubst(e, { [x]: v });
  const corners: [Ex, Ex][] = [
    [a, at(c, a)],
    [b, at(c, b)],
    [b, at(d, b)],
    [a, at(d, a)],
  ];
  const straight = [c, d].every((e) => !exHas(e, x) || exLinear(e, x) !== null);
  if (!straight || corners.flat().some((e) => exHas(e, 'Infinity') || exValue(e) === null))
    return null;
  // The new variables as functions of the old ones
  const D = determinant(X.map((e) => next.map((v) => exDiff(e, v))));
  const zero = Object.fromEntries(next.map((v) => [v, EX_ZERO]));
  const [h, k] = X.map((e) => exSubst(e, zero));
  const [[p, q], [r, s]] = X.map((e) => next.map((v) => exDiff(e, v)));
  const image = corners.map(([X0, Y0]): [Ex, Ex] => {
    const [dx, dy] = [exSub(X0, h), exSub(Y0, k)];
    return [
      exSimplify(exDiv(exSub(exMul(s, dx), exMul(q, dy)), D)),
      exSimplify(exDiv(exSub(exMul(p, dy), exMul(r, dx)), D)),
    ];
  });
  // Drop repeated corners (a triangle)
  const points = image.filter((c1, i) => {
    const prev = image[(i + image.length - 1) % image.length];
    return !(exEqual(c1[0], prev[0]) && exEqual(c1[1], prev[1]));
  });
  const u = points.map((c1) => exValue(c1[0]) ?? NaN);
  const same = (p1: number, p2: number): boolean =>
    Math.abs(p1 - p2) <= 1e-12 * Math.max(1, Math.abs(p1), Math.abs(p2));
  const cuts = [...points.keys()]
    .sort((i, j) => u[i] - u[j])
    .filter((i, n, all) => n === 0 || !same(u[i], u[all[n - 1]]));
  const pieces: IntegralRange[][] = [];
  for (let n = 0; n + 1 < cuts.length; n++) {
    const [i0, i1] = [cuts[n], cuts[n + 1]];
    const mid = (u[i0] + u[i1]) / 2;
    const lines: { line: Ex; at: number }[] = [];
    for (let i = 0; i < points.length; i++) {
      const j = (i + 1) % points.length;
      if (same(u[i], u[j]) || (u[i] - mid) * (u[j] - mid) > 0) continue;
      const [s0, s1] = [points[i], points[j]];
      const slope = exDiv(exSub(s1[1], s0[1]), exSub(s1[0], s0[0]));
      const line = exSimplify(exAdd(s0[1], exMul(slope, exSub(exSym(next[0]), s0[0]))));
      lines.push({ line, at: exCompile(line, [next[0]])([mid]) });
    }
    if (lines.length !== 2) return null;
    lines.sort((l1, l2) => l1.at - l2.at);
    pieces.push([
      { name: next[0], from: points[i0][0], to: points[i1][0] },
      { name: next[1], from: lines[0].line, to: lines[1].line },
    ]);
  }
  return { pieces };
}
