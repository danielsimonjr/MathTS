/**
 * Wolfram `GreenFunction` (#1619).
 *
 * @packageDocumentation
 */
import {
  exCancel,
  exDiff,
  exIsZero,
  exSign,
  exSimplify,
  exSubst,
} from '../calculus-kernel/ex-calculus.js';
import { exInfinitySign, exLimit, LimitUnknownError } from '../calculus-kernel/ex-limits.js';
import { exSolveLinear } from '../calculus-kernel/ex-linear.js';
import { exText } from '../calculus-kernel/ex-text.js';
import { mergeAngles, trigSimplify } from '../calculus-kernel/ex-trig.js';
import {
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
  type Ex,
} from '../calculus-kernel/ex.js';
import { exParse } from '../calculus-kernel/ex-text.js';
import type { ParameterRange, Range } from '../vector-fields/field-input.js';
import { homogeneousBasis } from './linear-ode.js';
import { evaluateAt } from './ode-problem.js';
import {
  readOperatorProblem,
  type OperatorProblem,
  type OperatorTerm,
  type PointCondition,
} from './operator-input.js';

/**
 * The Green function `G(x, s)` of a linear differential operator with homogeneous conditions
 * (Wolfram `GreenFunction`): the solution of `L G = δ(x - s)`.
 *
 * One variable: boundary conditions at the ends, initial conditions at one end, or a bounded
 * solution at an infinite end; the operator needs a closed-form homogeneous solution. Two
 * variables: the heat operator `u_t - k*u_xx + c*u`, the wave operator `u_tt - c^2*u_xx` on the
 * line and `t >= 0`, and the Laplace operator on the plane.
 *
 * @param operator - The operator applied to `u`, or `[operator, ...conditions]`
 * @param unknown - The function with its variables, such as `'u(x)'` or `'u(x, t)'`
 * @param region - `['x', a, b]`, or a list of ranges
 * @param source - The name of the source point, or one name or value for each variable. Symbols
 *   count as positive, and the source point lies inside the region
 * @returns The Green function; `heaviside` marks the two sides of the source point
 * @throws RangeError when there is no Green function (a homogeneous solution meets all conditions)
 *   or no closed form
 *
 * @example
 * GreenFunction(["-u''(x)", 'u(0) = 0', 'u(1) = 0'], 'u(x)', ['x', 0, 1], 's')
 * // '(s - s * x) * heaviside(x - s) + (x - s * x) * heaviside(s - x)'
 */
export function GreenFunction(
  operator: string | readonly string[],
  unknown: string,
  region: ParameterRange | readonly ParameterRange[],
  source: string | number | readonly (string | number)[]
): string {
  const caller = 'GreenFunction';
  const problem = readOperatorProblem(operator, unknown, region, caller);
  const { vars } = problem.u;
  const list: readonly unknown[] = Array.isArray(source) ? source : [source];
  if (
    list.length !== vars.length ||
    list.some((s) => typeof s !== 'string' && typeof s !== 'number')
  ) {
    throw new TypeError(`${caller}: expected one source coordinate for each variable`);
  }
  const at = (list as (string | number)[]).map((s) => exParse(s, caller));
  if (at.some((s) => vars.some((v) => exHas(s, v)))) {
    throw new RangeError(`${caller}: the source point must not use the variables`);
  }
  const names = [
    ...problem.terms.flatMap((t) => exSymbols(t.coef)),
    ...problem.ranges.flatMap((r) => [...exSymbols(r.from), ...exSymbols(r.to)]),
  ].filter((s) => !vars.includes(s));
  return exAssumingPositive(names, () => {
    const g = vars.length === 1 ? ordinary(problem, at[0], caller) : evolution(problem, at, caller);
    return exText(g);
  });
}

function ordinary(p: OperatorProblem, s: Ex, caller: string): Ex {
  const x = p.u.vars[0];
  const range = p.ranges[0];
  const n = Math.max(...p.terms.map((t) => t.d[0]));
  const a = Array.from({ length: n + 1 }, (_, k) =>
    exAdd(...p.terms.filter((t) => t.d[0] === k).map((t) => t.coef))
  );
  const basis = homogeneousBasis({ a, g: EX_ZERO }, x);
  if (basis === null) {
    throw new RangeError(`${caller}: no closed form of the homogeneous solutions`);
  }
  // Left of the source: Σ l_i u_i; right of it: Σ r_i u_i
  const names = ['l', 'r'].map((side) => basis.map((_, i) => `~${side}${i}`));
  const [left, right] = names.map((c) => exAdd(...basis.map((u, i) => exMul(exSym(c[i]), u))));
  const equations = sideConditions(p, n, left, right, basis, names, range, caller);
  let [dl, dr] = [left, right];
  const at = { [x]: s };
  for (let k = 0; k < n; k++) {
    const jump = exSub(exSubst(dr, at), exSubst(dl, at));
    equations.push(k === n - 1 ? exSub(jump, exPow(exSubst(a[n], at), EX_NEG_ONE)) : jump);
    [dl, dr] = [exDiff(dl, x), exDiff(dr, x)];
  }
  const values = exSolveLinear(equations, names.flat());
  if (values === null) {
    throw new RangeError(`${caller}: the conditions do not fix a Green function`);
  }
  const table = Object.fromEntries(names.flat().map((c, i) => [c, values[i]]));
  const [gl, gr] = [left, right].map((e) =>
    exSimplify(mergeAngles(trigSimplify(exSimplify(exCancel(exSimplify(exSubst(e, table)))))))
  );
  const X = exSym(x);
  return exAdd(
    exMul(gl, exFn('heaviside', exSub(s, X))),
    exMul(gr, exFn('heaviside', exSub(X, s)))
  );
}

/** The conditions at the ends as equations for the coefficients. */
function sideConditions(
  p: OperatorProblem,
  n: number,
  left: Ex,
  right: Ex,
  basis: readonly Ex[],
  names: readonly (readonly string[])[],
  range: Range,
  caller: string
): Ex[] {
  const x = p.u.vars[0];
  const point = (at: Ex, order: number, coef: Ex): PointCondition => [{ order, at, coef }];
  const conditions: PointCondition[] = [...p.points];
  const ends = [range.from, range.to];
  if (p.dirichlet)
    conditions.push(...ends.filter((e) => exInfinitySign(e) === 0).map((e) => point(e, 0, EX_ONE)));
  const equations: Ex[] = [];
  const used = [0, 0];
  for (const c of conditions) {
    const parts = c.map((t) => {
      const side = ends.findIndex((e) => exIsZero(exSub(e, t.at)));
      if (side < 0) throw new RangeError(`${caller}: a condition must hold at an end of the range`);
      used[side]++;
      let e = side === 0 ? left : right;
      for (let k = 0; k < t.order; k++) e = exDiff(e, x);
      return exMul(t.coef, evaluateAt(e, x, t.at));
    });
    equations.push(exAdd(...parts));
  }
  if (equations.length < n) {
    ends.forEach((end, side) => {
      if (used[side] > 0) return;
      if (exInfinitySign(end) !== 0) {
        // Only solutions that vanish at infinity
        basis.forEach((u, i) => {
          if (!vanishes(u, x, end)) equations.push(exSym(names[side][i]));
        });
      } else if (n === 2 && equations.length < n && !p.points.some((c) => c.length > 1)) {
        // The natural condition of the other functions here: a zero derivative
        if (p.points.length === 0 || used[1 - side] === 1) {
          equations.push(evaluateAt(exDiff(side === 0 ? left : right, x), x, end));
        }
      }
    });
  }
  return equations;
}

function vanishes(u: Ex, x: string, at: Ex): boolean {
  try {
    const v = exLimit(u, x, at);
    return v !== null && exIsZero(v);
  } catch (err) {
    if (err instanceof LimitUnknownError) return false;
    throw err;
  }
}

/** Heat, wave and Laplace operators on the whole space. */
function evolution(p: OperatorProblem, at: readonly Ex[], caller: string): Ex {
  const fail = (why: string): RangeError => new RangeError(`${caller}: ${why}`);
  if (p.u.vars.length !== 2) throw fail('at most two variables');
  if (p.terms.some((t) => p.u.vars.some((v) => exHas(t.coef, v)))) {
    throw fail('operators in two variables need constant coefficients');
  }
  if (p.dirichlet || p.sides.length > 0) {
    throw fail('conditions in two variables have no closed form here');
  }
  const infinite = (r: Range): boolean =>
    exInfinitySign(r.from) === -1 && exInfinitySign(r.to) === 1;
  const coef = (d0: number, d1: number): Ex =>
    exSimplify(exAdd(...p.terms.filter((t) => is(t, d0, d1)).map((t) => t.coef)));
  const known = (list: readonly [number, number][]): boolean =>
    p.terms.every((t) => list.some(([i, j]) => is(t, i, j)));
  const D = p.u.vars.map((v, i) => exSub(exSym(v), at[i]));
  if (
    p.ranges.every(infinite) &&
    known([
      [2, 0],
      [0, 2],
    ])
  ) {
    // a u_xx + b u_yy: log(x^2/a + y^2/b)/(4 pi sqrt(a b))
    const [a, b] = [coef(2, 0), coef(0, 2)];
    const s = exSign(a);
    if (s === null || s === 0 || exSign(b) !== s) throw fail('the operator is not elliptic');
    const r2 = exAdd(...[a, b].map((c, i) => exDiv(exPow(D[i], EX_TWO), exMul(exRat(s), c))));
    const size = exMul(exRat(4 * s), EX_PI, exSqrt(exMul(a, b)));
    return exSimplify(exDiv(exFn('log', r2), size));
  }
  const time = p.ranges.findIndex((r) => exIsZero(r.from) && exInfinitySign(r.to) === 1);
  if (time < 0 || !infinite(p.ranges[1 - time])) {
    throw fail('the region must be the plane, or the line with t from 0 to Infinity');
  }
  const c = (dx: number, dt: number): Ex => (time === 1 ? coef(dx, dt) : coef(dt, dx));
  const flip = (l: [number, number][]): [number, number][] =>
    time === 1 ? l : l.map(([i, j]) => [j, i]);
  const [X, T] = [D[1 - time], D[time]];
  if (
    known(
      flip([
        [2, 0],
        [0, 1],
        [0, 0],
      ])
    ) &&
    !exIs(c(0, 1), 0)
  ) {
    const m = c(0, 1);
    const k = exSimplify(exNeg(exDiv(c(2, 0), m)));
    if (exSign(k) !== 1) throw fail('the heat operator needs a positive diffusivity');
    const decay = exExp(
      exSub(exNeg(exDiv(exPow(X, EX_TWO), exMul(exRat(4), k, T))), exMul(exDiv(c(0, 0), m), T))
    );
    const size = exMul(m, EX_TWO, exSqrt(exMul(EX_PI, k, T)));
    return exMul(exFn('heaviside', T), exDiv(decay, size));
  }
  if (
    known(
      flip([
        [2, 0],
        [0, 2],
      ])
    ) &&
    !exIs(c(0, 2), 0)
  ) {
    const m = c(0, 2);
    const speed2 = exSimplify(exNeg(exDiv(c(2, 0), m)));
    if (exSign(speed2) !== 1) throw fail('the wave operator needs a positive squared speed');
    const v = exSqrt(speed2);
    const inside = exFn('heaviside', exSub(exMul(v, T), exFn('abs', X)));
    return exDiv(inside, exMul(EX_TWO, m, v));
  }
  throw fail('only the heat, wave and Laplace operators are known in two variables');
}

function is(t: OperatorTerm, i: number, j: number): boolean {
  return t.d[0] === i && t.d[1] === j;
}
