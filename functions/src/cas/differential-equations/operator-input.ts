/**
 * Reading of linear differential operators, regions and homogeneous boundary conditions (#1619).
 *
 * @packageDocumentation
 */
import {
  exDiff,
  exExpand,
  exLinear,
  exMapOperands,
  exSimplify,
  exSubst,
} from '../calculus-kernel/ex-calculus.js';
import { exParse } from '../calculus-kernel/ex-text.js';
import {
  EX_ONE,
  EX_ZERO,
  exFn,
  exHas,
  exInt,
  exIs,
  exSym,
  exWalk,
  type Ex,
} from '../calculus-kernel/ex.js';
import {
  readRange,
  variableNames,
  type ParameterRange,
  type Range,
} from '../vector-fields/field-input.js';
import { atOrder, atPosition, isAtPoint, readEquation, readUnknown } from './ode-problem.js';

/** The unknown function with its variables, from text such as `'u(x, y)'`. */
export interface UnknownCall {
  readonly name: string;
  readonly vars: readonly string[];
}

/** Read `'u(x, y)'`. */
export function readCall(text: unknown, caller: string): UnknownCall {
  const m = typeof text === 'string' ? /^\s*([A-Za-z_]\w*)\s*\(([^()]*)\)\s*$/.exec(text) : null;
  if (m === null) throw new TypeError(`${caller}: expected a function such as 'u(x)'`);
  return {
    name: m[1],
    vars: variableNames(
      m[2].split(',').map((s) => s.trim()),
      caller
    ),
  };
}

/** Parse an expression in the unknown function; one variable allows primes. */
export function parseUnknown(text: string, u: UnknownCall, caller: string): Ex {
  return u.vars.length === 1 ? readUnknown(text, u.name, u.vars[0], caller) : exParse(text, caller);
}

/** The symbol of the derivative with the orders `d`. */
function derivativeSymbol(d: readonly number[]): string {
  return `~d${d.join('_')}`;
}

/** `e` with the unknown function and its derivatives as symbols; `orders` collects them. */
export function withDerivativeSymbols(
  e: Ex,
  u: UnknownCall,
  orders: Map<string, readonly number[]>,
  caller: string
): Ex {
  const call = exFn(u.name, ...u.vars.map(exSym));
  const note = (d: readonly number[]): Ex => {
    const s = derivativeSymbol(d);
    orders.set(s, d);
    return exSym(s);
  };
  const visit = (n: Ex): Ex => {
    if (n.key === call.key) return note(u.vars.map(() => 0));
    if (n.k === 'fn' && n.name === 'diff' && n.args[0].key === call.key) {
      const d = u.vars.map(() => 0);
      for (let i = 1; i < n.args.length; i += 2) {
        const v = n.args[i];
        const at = v.k === 'sym' ? u.vars.indexOf(v.name) : -1;
        if (at < 0) throw new RangeError(`${caller}: a derivative in another variable`);
        d[at] += exInt(n.args[i + 1] ?? EX_ONE) ?? 1;
      }
      return note(d);
    }
    if (n.k === 'fn' && n.name === u.name) {
      throw new RangeError(`${caller}: ${u.name} occurs with other arguments`);
    }
    return exMapOperands(n, visit);
  };
  return visit(e);
}

/** One term `coef * D^d u` of an operator. */
export interface OperatorTerm {
  readonly d: readonly number[];
  readonly coef: Ex;
}

/** The terms of a linear operator and its part without the unknown. */
export function operatorTerms(
  e: Ex,
  u: UnknownCall,
  caller: string
): { terms: OperatorTerm[]; rest: Ex } {
  const orders = new Map<string, readonly number[]>();
  const f = exExpand(withDerivativeSymbols(e, u, orders, caller));
  const names = [...orders.keys()];
  const terms = names
    .map((s) => ({ d: orders.get(s) ?? [], coef: exSimplify(exDiff(f, s)) }))
    .filter((t) => !exIs(t.coef, 0));
  if (terms.some((t) => names.some((s) => exHas(t.coef, s)))) {
    throw new RangeError(`${caller}: the operator is not linear in ${u.name}`);
  }
  const rest = exSubst(f, Object.fromEntries(names.map((s) => [s, EX_ZERO])));
  return { terms, rest: exSimplify(rest) };
}

/** `Σ coef * u^(order)(at) = 0`. */
export type PointCondition = readonly {
  readonly order: number;
  readonly at: Ex;
  readonly coef: Ex;
}[];

/** Read a linear homogeneous condition in one variable. */
export function pointCondition(e: Ex, caller: string): PointCondition {
  const marks = new Map<string, Ex>();
  exWalk(e, (n) => {
    if (isAtPoint(n)) marks.set(n.key, n);
  });
  const names = [...marks.keys()].map((_, i) => `~m${i}`);
  const table = new Map([...marks.keys()].map((k, i) => [k, exSym(names[i])]));
  const f = exExpand(replaceKeys(e, table));
  const out = [...marks.values()].map((m, i) => {
    const line = exLinear(f, names[i]);
    if (line === null || names.some((s) => exHas(line[0], s))) {
      throw new RangeError(`${caller}: a condition must be linear`);
    }
    return { order: atOrder(m), at: atPosition(m), coef: line[0] };
  });
  if (!exIs(exSimplify(exSubst(f, Object.fromEntries(names.map((s) => [s, EX_ZERO])))), 0)) {
    throw new RangeError(`${caller}: the boundary conditions must be homogeneous (... = 0)`);
  }
  return out;
}

function replaceKeys(e: Ex, table: ReadonlyMap<string, Ex>): Ex {
  return table.get(e.key) ?? exMapOperands(e, (c) => replaceKeys(c, table));
}

/** An operator with its region and boundary conditions. */
export interface OperatorProblem {
  readonly u: UnknownCall;
  readonly terms: readonly OperatorTerm[];
  readonly ranges: readonly Range[];
  /** True when `u = 0` holds on the whole boundary. */
  readonly dirichlet: boolean;
  /** Conditions at points, for one variable. */
  readonly points: readonly PointCondition[];
  /** For more variables: `u = 0` on the sides `[variable, 0 = lower | 1 = upper]`. */
  readonly sides: readonly (readonly [number, 0 | 1])[];
}

/** Read `[operator, ...conditions]`, `'u(x)'` and the ranges. */
export function readOperatorProblem(
  operator: string | readonly string[],
  unknown: string,
  region: ParameterRange | readonly ParameterRange[],
  caller: string
): OperatorProblem {
  const list: readonly unknown[] = Array.isArray(operator) ? operator : [operator];
  if (list.length === 0 || list.some((s) => typeof s !== 'string' || s.trim() === '')) {
    throw new TypeError(`${caller}: the operator must be a string or [operator, ...conditions]`);
  }
  const [op, ...conditions] = list as string[];
  const u = readCall(unknown, caller);
  if (!Array.isArray(region) || region.length === 0) {
    throw new TypeError(`${caller}: expected a range such as ['x', 0, 1]`);
  }
  const given: readonly unknown[] = Array.isArray(region[0]) ? region : [region];
  const ranges = u.vars.map((v) => {
    const r = given.map((g) => readRange(g, caller)).find((g) => g.name === v);
    if (!r) throw new RangeError(`${caller}: no range for ${v}`);
    return r;
  });
  if (given.length !== ranges.length) throw new RangeError(`${caller}: too many ranges`);
  const { terms, rest } = operatorTerms(parseUnknown(op, u, caller), u, caller);
  if (!exIs(rest, 0)) throw new RangeError(`${caller}: the operator has a term without ${u.name}`);
  if (!terms.some((t) => t.d.some((k) => k > 0))) {
    throw new RangeError(`${caller}: the operator has no derivative`);
  }
  let dirichlet = false;
  const points: PointCondition[] = [];
  const sides: [number, 0 | 1][] = [];
  const everywhere = exFn(u.name, ...u.vars.map(exSym));
  for (const text of conditions) {
    const bare = new RegExp(`^\\s*${u.name}\\s*==?\\s*0\\s*$`).test(text);
    const e = bare ? everywhere : readEquation(text, (s) => parseUnknown(s, u, caller), caller);
    if (e.key === everywhere.key) dirichlet = true;
    else if (u.vars.length === 1) points.push(pointCondition(e, caller));
    else sides.push(sideOf(e, u, ranges, caller));
  }
  return { u, terms, ranges, dirichlet, points, sides };
}

/** The side of a condition such as `u(0, y) = 0`. */
function sideOf(e: Ex, u: UnknownCall, ranges: readonly Range[], caller: string): [number, 0 | 1] {
  if (e.k === 'fn' && e.name === u.name && e.args.length === u.vars.length) {
    const fixed = e.args.flatMap((a, i) => (a.key === exSym(u.vars[i]).key ? [] : [i]));
    if (fixed.length === 1) {
      const i = fixed[0];
      const { from, to } = ranges[i];
      const at = exSimplify(e.args[i]).key;
      if (at === from.key) return [i, 0];
      if (at === to.key) return [i, 1];
    }
  }
  throw new RangeError(
    `${caller}: a condition in several variables must be '${u.name}(...) = 0' on a side`
  );
}

/** `count` as a positive integer. */
export function readModeCount(n: unknown, caller: string): number {
  if (typeof n !== 'number') throw new TypeError(`${caller}: the count must be a number`);
  if (!Number.isInteger(n) || n < 1 || n > 1000) {
    throw new RangeError(`${caller}: the count must be an integer from 1 to 1000`);
  }
  return n;
}
