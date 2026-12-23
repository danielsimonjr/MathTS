/**
 * Closed-form solution of one ordinary differential equation (#1619): the linear equations of
 * `linear-ode.ts`, first-order equations that are separable, homogeneous, of Bernoulli or Riccati
 * type or exact, and second-order equations without `x` or without `y`. Every solution is put
 * back into the equation at sample points before it is accepted.
 *
 * @packageDocumentation
 */
import { antiderivative } from '../antiderivative-rules/antiderivative-search.js';
import {
  exCancel,
  exCommonFactor,
  exCompile,
  exDiff,
  exExpand,
  exIsZero,
  exNumDen,
  exPolyCoeffs,
  exSimplify,
  exSubst,
  exTransform,
  exValue,
} from '../calculus-kernel/ex-calculus.js';
import { exSolve } from '../calculus-kernel/ex-invert.js';
import { exSolveLinear } from '../calculus-kernel/ex-linear.js';
import { trigSimplify } from '../calculus-kernel/ex-trig.js';
import {
  EX_NEG_ONE,
  EX_ONE,
  EX_ZERO,
  ExUndefinedError,
  exAdd,
  exBaseExp,
  exDiv,
  exExp,
  exFactors,
  exHas,
  exIs,
  exMul,
  exNeg,
  exPow,
  exRat,
  exSub,
  exSym,
  exSymbols,
  exTerms,
  type Ex,
} from '../calculus-kernel/ex.js';
import { homogeneousBasis, particularSolution, withoutAbs, type LinearOde } from './linear-ode.js';
import {
  conditionPoints,
  jet,
  valueAtPoint,
  withJets,
  type ScalarOdeProblem,
} from './ode-problem.js';

/** The name of the k-th integration constant, from 1. */
export function constantName(k: number): string {
  return `C${k}`;
}

/** The equation as `Σ a[k] y^(k) = g`, or null when it is not linear. `F` uses the jet symbols. */
export function readLinearOde(F: Ex, order: number): LinearOde | null {
  const names = Array.from({ length: order + 1 }, (_, k) => jet(k));
  const f = exExpand(exNumDen(F)[0]);
  const a = names.map((n) => exSimplify(exDiff(f, n)));
  if (a.some((c) => names.some((n) => exHas(c, n)))) return null;
  const g = exNeg(exSubst(f, Object.fromEntries(names.map((n) => [n, EX_ZERO]))));
  return exIs(a[order], 0) ? null : { a, g: exSimplify(g) };
}

/** The general solutions of `F = 0` with the constants `C1`, `C2`, ... */
export function generalSolutions(F: Ex, order: number, x: string): Ex[] {
  const linear = readLinearOde(F, order);
  if (linear !== null) {
    const basis = homogeneousBasis(linear, x);
    if (basis === null) return [];
    const p = particularSolution(linear, basis, x);
    if (p === null) return [];
    const free = basis.map((b, i) => exMul(exSym(constantName(i + 1)), b));
    return [exAdd(...free, p)].filter((s) => satisfies(F, order, x, s));
  }
  const out: Ex[] = [];
  for (const top of exSolve(F, jet(order))) {
    const found = order === 1 ? firstOrder(top, x, 1) : order === 2 ? secondOrder(top, x) : [];
    for (const s of found) if (satisfies(F, order, x, s)) out.push(s);
  }
  const seen = new Set<string>();
  return out.filter((s) => !seen.has(s.key) && seen.add(s.key));
}

/** Values for constants and parameters in the check of a solution. */
const TRIAL = [0.83, 1.21, 0.47, 1.58, 0.69, 1.09];

/** Put `s` into `F` at sample points. */
export function satisfies(
  F: Ex,
  order: number,
  x: string,
  s: Ex,
  points: readonly number[] = [0.31, 0.77, 1.29, 2.13, 3.4, -0.6]
): boolean {
  const jets: Record<string, Ex> = {};
  let d = s;
  for (let k = 0; k <= order; k++) {
    if (k > 0) d = exDiff(d, x);
    jets[jet(k)] = d;
  }
  let terms: Ex[];
  let compiled: ((v: readonly number[]) => number)[];
  const names = [...new Set([...exSymbols(F), ...exSymbols(s)])].filter(
    (n) => n !== x && !n.startsWith('~')
  );
  try {
    terms = exTerms(F).map((t) => exSubst(t, jets));
    compiled = terms.map((t) => exCompile(t, [x, ...names]));
  } catch {
    return false;
  }
  // A solution with a root can hold for one sign of the constants, or on one side of a point
  return [1, -1].some((flip) => {
    let good = 0;
    let bad = 0;
    for (const at of points) {
      const point = [at, ...names.map((_, i) => flip * TRIAL[i % TRIAL.length])];
      const v = compiled.map((f) => f(point));
      if (v.some((t) => !Number.isFinite(t))) continue;
      const size = v.reduce((a, b) => a + Math.abs(b), 1e-12);
      if (Math.abs(v.reduce((a, b) => a + b, 0)) > 1e-6 * size) bad++;
      else good++;
    }
    return good >= (bad === 0 ? 2 : 3);
  });
}

/** `y' = G(x, y)`; the constant is `C<index>`. */
function firstOrder(G: Ex, x: string, index: number): Ex[] {
  const Y = jet(0);
  const g = exSimplify(exCancel(G));
  const linear = readLinearOde(exSub(exSym(jet(1)), g), 1);
  if (linear !== null) {
    const basis = homogeneousBasis(linear, x);
    const p = basis && particularSolution(linear, basis, x);
    return basis && p ? [exAdd(exMul(exSym(constantName(index)), basis[0]), p)] : [];
  }
  const parts = separate(g, x, Y);
  if (parts !== null) return separable(parts[0], parts[1], x, Y, index);
  return (
    bernoulli(g, x, Y, index) ??
    homogeneous(g, x, Y, index) ??
    lineArgument(g, x, Y, index) ??
    exactEquation(g, x, Y, index) ??
    riccati(g, x, Y, index) ??
    []
  );
}

/** `[f(x), h(y)]` with `g = f h`, or null. */
function separate(g: Ex, x: string, Y: string): [Ex, Ex] | null {
  for (const form of [g, exCommonFactor(exExpand(g)), exCancel(g)]) {
    const inX: Ex[] = [];
    const inY: Ex[] = [];
    let mixed = false;
    for (const f of exFactors(form)) {
      if (!exHas(f, Y)) inX.push(f);
      else if (!exHas(f, x)) inY.push(f);
      else {
        const [base, p] = exBaseExp(f);
        const split = base.k === 'fn' && base.name === 'exp' ? exTerms(base.args[0]) : [];
        const clean = split.every((t) => !(exHas(t, x) && exHas(t, Y)));
        if (split.length > 1 && clean && !exHas(p, x) && !exHas(p, Y)) {
          for (const t of split) (exHas(t, Y) ? inY : inX).push(exExp(exMul(p, t)));
        } else mixed = true;
      }
    }
    if (!mixed) return [exMul(...inX), exMul(...inY)];
  }
  // g(x, y) g(a, b) = g(x, b) g(a, y)
  for (const [a, b] of [
    [1, 1],
    [2, 1],
    [1, 2],
  ]) {
    try {
      const at = (p: Record<string, Ex>): Ex => exSubst(g, p);
      const c = at({ [x]: exRat(a), [Y]: exRat(b) });
      if (exIsZero(c)) continue;
      const [f, h] = [at({ [Y]: exRat(b) }), at({ [x]: exRat(a) })];
      if (exIsZero(exSub(exMul(g, c), exMul(f, h)))) return [exDiv(f, c), h];
      return null;
    } catch (err) {
      if (!(err instanceof ExUndefinedError)) throw err;
    }
  }
  return null;
}

/** `∫ dy/h = ∫ f dx + C`, solved for `y`. */
function separable(f: Ex, h: Ex, x: string, Y: string, index: number): Ex[] {
  const left = antiderivative(exSimplify(exPow(h, EX_NEG_ONE)), Y);
  const right = antiderivative(f, x);
  if (left === null || right === null) return [];
  return explicit(left, right, Y, index);
}

/** Solve `left(Y) = right + C` for `Y`; both signs of each `abs` go into the constant. */
function explicit(left: Ex, right: Ex, Y: string, index: number): Ex[] {
  const C = constantName(index);
  const rhs = exAdd(right, exSym(C));
  const forms = [left];
  const bare = withoutAbs(left);
  if (bare.key !== left.key) forms.unshift(bare);
  const out: Ex[] = [];
  for (const form of forms) {
    for (const s of exSolve(form, Y, rhs)) out.push(exSimplify(tidyConstant(s, C)));
    if (out.length > 0) break;
  }
  return out;
}

/** `exp(k*C + r)` becomes `C^(k/k0)*exp(r)`, and `n*C` becomes `C`. */
export function tidyConstant(s: Ex, C: string): Ex {
  let unit: Ex | null = null;
  let ok = true;
  const inExponent = exTransform(s, (n) => {
    if (n.k !== 'fn' || n.name !== 'exp' || !exHas(n, C)) return n;
    const c = exPolyCoeffs(n.args[0], C, 1);
    if (c === null || c.length !== 2 || c[1].k !== 'num') {
      ok = false;
      return n;
    }
    unit ??= c[1];
    const ratio = exDiv(c[1], unit);
    if (ratio.k !== 'num' || ratio.d !== 1n) ok = false;
    return exMul(exPow(exSym('~C'), ratio), exExp(c[0]));
  });
  if (unit !== null && ok && !exHas(inExponent, C)) {
    return exSubst(inExponent, { ['~C']: exSym(C) });
  }
  // One numeric factor at every place
  const factors = new Set<string>();
  let factor: Ex | null = null;
  const visit = (n: Ex, times: Ex): void => {
    if (!exHas(n, C)) return;
    if (n.k === 'sym') {
      factors.add(times.key);
      factor = times;
    } else if (n.k === 'mul') {
      const c = exMul(...n.args.filter((a) => a.k === 'num'));
      n.args.forEach((a) => visit(a, a.k === 'sym' ? c : EX_ONE));
    } else if (n.k === 'pow') [n.base, n.exp].forEach((a) => visit(a, EX_ONE));
    else if (n.k !== 'num') n.args.forEach((a) => visit(a, EX_ONE));
  };
  visit(s, EX_ONE);
  if (factors.size !== 1 || factor === null || exIs(factor, 1)) return s;
  return exSubst(s, { [C]: exDiv(exSym(C), factor) });
}

/** `y' = p y + q y^m`. */
function bernoulli(g: Ex, x: string, Y: string, index: number): Ex[] | null {
  const p: Ex[] = [];
  const q: Ex[] = [];
  let m: Ex | null = null;
  for (const t of exTerms(exExpand(g))) {
    let power: Ex = EX_ZERO;
    const rest: Ex[] = [];
    for (const f of exFactors(t)) {
      const [base, e] = exBaseExp(f);
      if (!exHas(f, Y)) rest.push(f);
      else if (base.k === 'sym' && !exHas(e, Y) && !exHas(e, x)) power = e;
      else return null;
    }
    if (exIs(power, 1)) p.push(exMul(...rest));
    else if (m === null || m.key === power.key) {
      m = power;
      q.push(exMul(...rest));
    } else return null;
  }
  if (m === null) return null;
  // u = y^(1 - m)
  const k = exSub(EX_ONE, m);
  const U = exSym(Y);
  const u = firstOrder(exMul(k, exAdd(exMul(exAdd(...p), U), exAdd(...q))), x, index);
  return u.flatMap((s) => {
    const root = exPow(exSimplify(s), exPow(k, EX_NEG_ONE));
    const even = k.k === 'num' && k.n % 2n === 0n;
    return even ? [root, exNeg(root)] : [root];
  });
}

/** `y' = G(y/x)`. */
function homogeneous(g: Ex, x: string, Y: string, index: number): Ex[] | null {
  const T = exSym('~t');
  const scaled = exSubst(g, { [x]: exMul(T, exSym(x)), [Y]: exMul(T, exSym(Y)) });
  if (!exIsZero(exSub(exSimplify(exCancel(scaled)), g))) return null;
  // y = x v: x v' = G(1, v) - v
  const G = exSimplify(exCancel(exSubst(g, { [x]: EX_ONE })));
  const v = firstOrder(exDiv(exSub(G, exSym(Y)), exSym(x)), x, index);
  return v.map((s) => exSimplify(exExpand(exMul(exSym(x), s))));
}

/** `y' = G(a x + b y + c)`. */
function lineArgument(g: Ex, x: string, Y: string, index: number): Ex[] | null {
  const ratio = exSimplify(exCancel(exDiv(exDiff(g, x), exDiff(g, Y))));
  if (exHas(ratio, x) || exHas(ratio, Y) || exIsZero(ratio)) return null;
  // u = y + ratio*x
  const G = exSimplify(exSubst(g, { [x]: EX_ZERO }));
  const u = firstOrder(exAdd(G, ratio), x, index);
  return u.map((s) => exSub(s, exMul(ratio, exSym(x))));
}

/** `M + N y' = 0` with an integrating factor of one variable. */
function exactEquation(g: Ex, x: string, Y: string, index: number): Ex[] | null {
  const [num, N] = exNumDen(g);
  const M = exNeg(num);
  const gap = exSub(exDiff(M, Y), exDiff(N, x));
  let mu: Ex | null = null;
  if (exIsZero(gap)) mu = EX_ONE;
  else {
    const inX = exSimplify(exCancel(exDiv(gap, N)));
    const inY = exSimplify(exCancel(exNeg(exDiv(gap, M))));
    const F = !exHas(inX, Y)
      ? antiderivative(inX, x)
      : !exHas(inY, x)
        ? antiderivative(inY, Y)
        : null;
    if (F !== null) mu = withoutAbs(exExp(F));
  }
  if (mu === null) return null;
  const A = antiderivative(exSimplify(exExpand(exMul(mu, M))), x);
  if (A === null) return null;
  const rest = exSimplify(exExpand(exSub(exMul(mu, N), exDiff(A, Y))));
  const B = antiderivative(rest, Y);
  if (exHas(rest, x) || B === null) return null;
  return exSolve(exAdd(A, B), Y, exSym(constantName(index)));
}

/** `y' = q0 + q1 y + q2 y^2` through `u'' - (q1 + q2'/q2) u' + q0 q2 u = 0`, `y = -u'/(q2 u)`. */
function riccati(g: Ex, x: string, Y: string, index: number): Ex[] | null {
  const q = exPolyCoeffs(exExpand(g), Y, 2);
  if (q === null || q.length !== 3) return null;
  const middle = exNeg(exAdd(q[1], exDiv(exDiff(q[2], x), q[2])));
  const basis = homogeneousBasis({ a: [exMul(q[0], q[2]), middle, EX_ONE], g: EX_ZERO }, x);
  if (basis === null || basis.length !== 2) return null;
  const u = exAdd(basis[0], exMul(exSym(constantName(index)), basis[1]));
  return [trigSimplify(exSimplify(exCancel(exNeg(exDiv(exDiff(u, x), exMul(q[2], u))))))];
}

/** `y'' = G(x, y, y')` without `y` or without `x`. */
function secondOrder(G: Ex, x: string): Ex[] {
  const [Y, P] = [jet(0), jet(1)];
  if (!exHas(G, Y)) {
    // p' = G(x, p), y = ∫ p
    return firstOrder(exSubst(G, { [P]: exSym(Y) }), x, 1).flatMap((p) => {
      const F = antiderivative(p, x);
      return F === null ? [] : [exAdd(F, exSym(constantName(2)))];
    });
  }
  if (exHas(G, x)) return [];
  // p(y) with p dp/dy = G(y, p); then y' = p(y)
  const T = '~u';
  const inU = exSubst(G, { [Y]: exSym(T), [P]: exSym(Y) });
  return firstOrder(exDiv(inU, exSym(Y)), T, 1).flatMap((p) =>
    firstOrder(exSubst(p, { [T]: exSym(Y) }), x, 2)
  );
}

/** The solutions of a problem, with its conditions built in. */
export function solveProblem(p: ScalarOdeProblem): Ex[] {
  const F = withJets(p.f, p.y, p.x);
  const general = generalSolutions(F, p.order, p.x);
  if (p.conditions.length === 0) return general.map(present);
  return general.flatMap((s) => fitConditions(p, s));
}

function present(s: Ex): Ex {
  const forms = [s, trigSimplify(exSimplify(s))];
  return forms[1].key.length < s.key.length ? forms[1] : s;
}

/** The constants of `s` from the conditions of the problem. */
function fitConditions(p: ScalarOdeProblem, s: Ex): Ex[] {
  const names = Array.from({ length: p.order }, (_, k) => constantName(k + 1)).filter((n) =>
    exHas(s, n)
  );
  // A term that grows without bound at a condition point must have the constant 0
  for (let size = 0; size <= names.length; size++) {
    for (const zero of subsets(names, size)) {
      const form = exSubst(s, Object.fromEntries(zero.map((n) => [n, EX_ZERO])));
      let equations: Ex[];
      try {
        equations = p.conditions.map((c) => exSimplify(valueAtPoint(c, p, form)));
      } catch (err) {
        if (err instanceof ExUndefinedError) continue;
        throw err;
      }
      const rest = names.filter((n) => !zero.includes(n));
      const fixed = exSolveLinear(equations, rest);
      const sets =
        fixed !== null
          ? [Object.fromEntries(rest.map((n, i) => [n, fixed[i]]))]
          : eliminate(equations, rest);
      const found = sets
        .map((c) => present(exSimplify(exSubst(form, c))))
        .filter((y) => meetsConditions(p, y));
      if (found.length > 0) return found;
      if (zero.length === 0) return [];
    }
  }
  return [];
}

function subsets(names: readonly string[], size: number): string[][] {
  if (size === 0) return [[]];
  return names.flatMap((n, i) => subsets(names.slice(i + 1), size - 1).map((r) => [n, ...r]));
}

/** The conditions hold, and so does the equation next to the points of the conditions. */
function meetsConditions(p: ScalarOdeProblem, y: Ex): boolean {
  const near = p.conditions
    .flatMap(conditionPoints)
    .flatMap((at) => [-0.06, -0.03, 0.03, 0.06].map((h) => at + h));
  if (near.length > 0 && !satisfies(withJets(p.f, p.y, p.x), p.order, p.x, y, near)) return false;
  try {
    return p.conditions.every((c) => {
      const v = valueAtPoint(c, p, y);
      const n = exValue(v);
      return n === null ? exIsZero(v) : Math.abs(n) < 1e-9;
    });
  } catch (err) {
    if (err instanceof ExUndefinedError) return false;
    throw err;
  }
}

/** Solve nonlinear conditions one constant at a time. */
function eliminate(equations: readonly Ex[], names: readonly string[]): Record<string, Ex>[] {
  if (!equations.some((e) => names.some((n) => exHas(e, n)))) return [{}];
  for (const e of equations) {
    for (const n of names) {
      if (!exHas(e, n)) continue;
      const roots = exSolve(e, n);
      if (roots.length === 0) continue;
      return roots.flatMap((r) => {
        const others = names.filter((m) => m !== n);
        const rest: Ex[] = [];
        for (const f of equations) {
          if (f === e) continue;
          try {
            rest.push(exSimplify(exSubst(f, { [n]: r })));
          } catch (err) {
            if (err instanceof ExUndefinedError) return [];
            throw err;
          }
        }
        return eliminate(rest, others).map((c) => ({ ...c, [n]: exSubst(r, c) }));
      });
    }
  }
  return [];
}
