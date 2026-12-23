/**
 * Wolfram `DSolveChangeVariables` (#1619): new variables in a differential equation.
 *
 * @packageDocumentation
 */
import {
  exCancel,
  exCommonFactor,
  exDiff,
  exExpand,
  exIsZero,
  exMapOperands,
  exNumDen,
  exSimplify,
  exSubst,
} from '../calculus-kernel/ex-calculus.js';
import { exSolve } from '../calculus-kernel/ex-invert.js';
import { exParse, exText } from '../calculus-kernel/ex-text.js';
import { trigSimplify } from '../calculus-kernel/ex-trig.js';
import {
  EX_ONE,
  EX_ZERO,
  exAdd,
  exAssumingPositive,
  exDiv,
  exFn,
  exHas,
  exIs,
  exMul,
  exNeg,
  exRat,
  exSym,
  exSymbols,
  type Ex,
} from '../calculus-kernel/ex.js';
import { smallDeterminant } from './linear-ode.js';
import { atOrder, atPosition, equationList, isAtPoint, readEquation } from './ode-problem.js';
import {
  parseUnknown,
  readCall,
  withDerivativeSymbols,
  type UnknownCall,
} from './operator-input.js';

/**
 * A differential equation in new variables (Wolfram `DSolveChangeVariables`).
 *
 * @param equations - The equation with its conditions, as a list or separated by commas, such as
 *   `"x^2*y''(x) + x*y'(x) + y(x) = 0"` or `'diff(u(x,y),x,2) + diff(u(x,y),y,2) = 0'`. Conditions
 *   at points are for one variable
 * @param unknown - The unknown with its old variables, such as `'y(x)'`
 * @param next - The new unknown with its new variables, such as `'u(t)'`
 * @param transformation - The relations between old and new variables: `'x = exp(t)'`,
 *   `'t = log(x)'` or `['x = r*cos(p)', 'y = r*sin(p)']`. A relation for the unknown, such as
 *   `'y = x*u'`, changes it too; without one the values of the unknown stay. Symbols count as
 *   positive
 * @returns The equation and its conditions with `== 0` or the value on the right, joined by `, `
 * @throws RangeError when the relations do not give the old variables as functions of the new ones
 *
 * @example
 * DSolveChangeVariables("x^2*y''(x) + x*y'(x) + y(x) = 0", 'y(x)', 'u(t)', 'x = exp(t)')
 * // 'diff(u(t), t, 2) + u(t) == 0'
 */
export function DSolveChangeVariables(
  equations: string | readonly string[],
  unknown: string,
  next: string,
  transformation: string | readonly string[]
): string {
  const caller = 'DSolveChangeVariables';
  const old = readCall(unknown, caller);
  const fresh = readCall(next, caller);
  if (old.vars.length !== fresh.vars.length) {
    throw new RangeError(`${caller}: the numbers of old and new variables differ`);
  }
  if (fresh.vars.some((v) => old.vars.includes(v)) || fresh.name === old.name) {
    throw new RangeError(`${caller}: the new names must differ from the old ones`);
  }
  const list = equationList(equations, caller);
  const parsed = list.map((t) => readEquation(t, (s) => parseUnknown(s, old, caller), caller));
  const names = parsed.flatMap(exSymbols).concat(fresh.vars);
  return exAssumingPositive(names, () => {
    const map = readMap(transformation, old, fresh, caller);
    return parsed
      .map((e) => (hasPoint(e) ? condition(e, map, caller) : `${equation(e, map, caller)} == 0`))
      .join(', ');
  });
}

/** The symbol of the new unknown while the equation is changed. */
const U = '~u';

interface VariableMap {
  readonly old: UnknownCall;
  readonly fresh: UnknownCall;
  /** Each old variable in the new ones. */
  readonly x: Readonly<Record<string, Ex>>;
  /** The old unknown in the new variables and `~u`. */
  readonly y: Ex;
  /** `J[k][i] = d new_k / d old_i` in the new variables. */
  readonly inverse: readonly (readonly Ex[])[];
}

function readMap(
  transformation: string | readonly string[],
  old: UnknownCall,
  fresh: UnknownCall,
  caller: string
): VariableMap {
  const equations: Ex[] = [];
  let y: Ex | null = null;
  const call = exFn(fresh.name, ...fresh.vars.map(exSym));
  for (const text of equationList(transformation, caller)) {
    const e = readEquation(
      text,
      (s) => {
        const p = exParse(s, caller);
        const visit = (n: Ex): Ex =>
          n.key === call.key || n.key === fresh.name || (n.k === 'sym' && n.name === fresh.name)
            ? exSym(U)
            : n.k === 'fn' && n.name === old.name
              ? exSym(old.name)
              : exMapOperands(n, visit);
        return visit(p);
      },
      caller
    );
    if (exHas(e, U) || exHas(e, old.name)) {
      const [s] = exSolve(e, old.name);
      if (!s || !exHas(s, U)) throw new RangeError(`${caller}: cannot read '${text}'`);
      y = s;
    } else equations.push(e);
  }
  if (equations.length !== old.vars.length) {
    throw new RangeError(`${caller}: expected one relation for each variable`);
  }
  const x = solveSystem(equations, old.vars);
  if (x === null || Object.values(x).some((e) => old.vars.some((v) => exHas(e, v)))) {
    throw new RangeError(`${caller}: the relations do not give the old variables`);
  }
  // d old_i / d new_k, inverted
  const J = old.vars.map((v) => fresh.vars.map((t) => exDiff(x[v], t)));
  const det = trigSimplify(exSimplify(smallDeterminant(J)));
  if (exIsZero(det)) throw new RangeError(`${caller}: the new variables are not independent`);
  const n = old.vars.length;
  const inverse = fresh.vars.map((_, k) =>
    old.vars.map((_u, i) => {
      const minor =
        n === 1
          ? EX_ONE
          : smallDeterminant(
              J.filter((_r, r) => r !== i).map((row) => row.filter((_c, c) => c !== k))
            );
      return tidy(exDiv(exMul(exRat((i + k) % 2 === 0 ? 1 : -1), minor), det));
    })
  );
  return { old, fresh, x, y: exSubst(y ?? exSym(U), x), inverse };
}

/** Solve for the names one at a time. */
function solveSystem(
  equations: readonly Ex[],
  names: readonly string[]
): Record<string, Ex> | null {
  if (names.length === 0) return equations.every((e) => exIsZero(e)) ? {} : null;
  for (const e of equations) {
    for (const n of names) {
      if (!exHas(e, n)) continue;
      for (const s of exSolve(e, n)) {
        const others = equations.filter((f) => f !== e).map((f) => exSubst(f, { [n]: s }));
        const rest = solveSystem(
          others,
          names.filter((m) => m !== n)
        );
        if (rest !== null) return { ...rest, [n]: exSimplify(exSubst(s, rest)) };
      }
    }
  }
  return null;
}

function tidy(e: Ex): Ex {
  return trigSimplify(exSimplify(exCancel(exExpand(e))));
}

function symbolOf(d: readonly number[]): string {
  return d.every((k) => k === 0) ? U : `~u${d.join('_')}`;
}

/** The derivatives of the old unknown in the new variables. */
class Derivatives {
  private readonly known = new Map<string, Ex>();
  readonly orders = new Map<string, readonly number[]>([[U, []]]);

  constructor(private readonly map: VariableMap) {}

  get(d: readonly number[]): Ex {
    const key = d.join();
    const hit = this.known.get(key);
    if (hit) return hit;
    const i = d.findIndex((k) => k > 0);
    let e = this.map.y;
    if (i >= 0) {
      const lower = this.get(d.map((k, j) => (j === i ? k - 1 : k)));
      e = tidy(
        exAdd(
          ...this.map.fresh.vars.map((_, k) => exMul(this.map.inverse[k][i], this.total(lower, k)))
        )
      );
    }
    this.known.set(key, e);
    return e;
  }

  /** The total derivative in the new variable `k`. */
  private total(e: Ex, k: number): Ex {
    const { vars } = this.map.fresh;
    const parts = [exDiff(e, vars[k])];
    for (const s of exSymbols(e)) {
      if (!s.startsWith(U)) continue;
      const d = s === U ? vars.map(() => 0) : s.slice(U.length).split('_').map(Number);
      const up = d.map((v, j) => (j === k ? v + 1 : v));
      this.orders.set(symbolOf(up), up);
      parts.push(exMul(exDiff(e, s), exSym(symbolOf(up))));
    }
    return exAdd(...parts);
  }

  /** The symbols as `u(t)` and `diff(u(t), t, n)`, at a point if one is given. */
  names(at?: Ex): Record<string, Ex> {
    const { name, vars } = this.map.fresh;
    const call = exFn(name, ...vars.map(exSym));
    const out: Record<string, Ex> = {};
    for (const [s, d] of this.orders) {
      const steps = d.flatMap((k, i) => (k > 0 ? [exSym(vars[i]), exRat(k)] : []));
      const order = d.reduce((p, k) => p + k, 0);
      if (at) out[s] = exFn(name + "'".repeat(order), at);
      else out[s] = steps.length === 0 ? call : exFn('diff', call, ...steps);
    }
    return out;
  }
}

/** The equation with leading coefficient 1 where that keeps it polynomial. */
function equation(e: Ex, map: VariableMap, caller: string): string {
  const orders = new Map<string, readonly number[]>();
  const f = withDerivativeSymbols(e, map.old, orders, caller);
  const D = new Derivatives(map);
  const table = Object.fromEntries([...orders].map(([s, d]) => [s, D.get(d)]));
  const out = exSubst(exSubst(f, table), map.x);
  let num = tidy(exNumDen(tidy(out))[0]);
  // Drop factors that do not contain the unknown
  const marks = [...D.orders.keys()].filter((s) => exHas(num, s));
  const common = exCommonFactor(num);
  if (common.k === 'mul') {
    const kept = common.args.filter((g) => marks.some((s) => exHas(g, s)));
    if (kept.length > 0) num = exMul(...kept);
  }
  // The highest derivative without a coefficient
  const total = (s: string): number => (D.orders.get(s) ?? []).reduce((p, k) => p + k, 0);
  const top = marks.sort((a, b) => total(b) - total(a))[0];
  if (top !== undefined) {
    const lead = tidy(exDiff(exExpand(num), top));
    if (!exIs(lead, 0) && !marks.some((s) => exHas(lead, s))) {
      const divided = tidy(exDiv(num, lead));
      const [, d] = exNumDen(divided);
      if (lead.k === 'num' || (d.k === 'num' && d.d === 1n)) num = divided;
      else if (exText(divided).length <= exText(num).length) num = divided;
    }
  }
  return exText(exSubst(exExpand(num), D.names()));
}

function hasPoint(e: Ex): boolean {
  let found = false;
  const visit = (n: Ex): Ex => {
    if (isAtPoint(n)) found = true;
    return exMapOperands(n, visit);
  };
  visit(e);
  return found;
}

/** A condition `y^(k)(p)` at the new point. */
function condition(e: Ex, map: VariableMap, caller: string): string {
  const [x, t] = [map.old.vars[0], map.fresh.vars[0]];
  const visit = (n: Ex): Ex => {
    if (!isAtPoint(n)) return exMapOperands(n, visit);
    const roots = exSolve(map.x[x], t, atPosition(n));
    if (roots.length === 0) {
      throw new RangeError(`${caller}: the point ${x} = ${exText(atPosition(n))} has no new value`);
    }
    const D = new Derivatives(map);
    const v = D.get([atOrder(n)]);
    return exSubst(exSubst(v, { [t]: roots[0] }), D.names(roots[0]));
  };
  const f = exSimplify(visit(e));
  // Constants on the right
  const { name } = map.fresh;
  const terms = f.k === 'add' ? f.args : [f];
  const uses = (n: Ex): boolean => {
    let found = false;
    const look = (m: Ex): Ex => {
      if (m.k === 'fn' && m.name.replace(/'+$/, '') === name) found = true;
      return exMapOperands(m, look);
    };
    look(n);
    return found;
  };
  const left = exAdd(...terms.filter(uses));
  const right = exNeg(exAdd(...terms.filter((n) => !uses(n))));
  return `${exText(left)} == ${exText(exIs(right, 0) ? EX_ZERO : right)}`;
}
