/**
 * Wolfram `NDSolveValue` (#1619): numerical solution of differential equations given as text, with
 * a result that can be called.
 *
 * @packageDocumentation
 */
import { type NDSolveOptions } from './ndsolve.js';
import { bvp5c, bvpinit } from '../../../../functions/src/numeric/ode-1634/bvp-collocation.js';
import { solveIvp } from '../../../../functions/src/numeric/ode-1634/solve-ivp.js';
import type {
  IvpSolutionLike,
  OdeMethod,
} from '../../../../functions/src/numeric/ode-1634/types.js';
import {
  exCompile,
  exDiff,
  exExpand,
  exMapOperands,
  exSubst,
  exValue,
} from '../calculus-kernel/ex-calculus.js';
import { exSolve } from '../calculus-kernel/ex-invert.js';
import { exParse } from '../calculus-kernel/ex-text.js';
import {
  EX_ONE,
  EX_ZERO,
  exAdd,
  exFn,
  exHas,
  exInt,
  exMul,
  exSym,
  exSymbols,
  type Ex,
} from '../calculus-kernel/ex.js';
import { readRange, type ParameterRange } from '../vector-fields/field-input.js';
import { solveRows } from './chebyshev-grid.js';
import { solveEvolution, type InterpolatedField } from './nd-evolution.js';
import {
  atName,
  atOrder,
  atPosition,
  equationList,
  isAtPoint,
  markUnknown,
  readEquation,
} from './ode-problem.js';

/** A numerical solution on an interval: call it with a number. */
export interface InterpolatedSolution {
  /** The value at `x`; `NaN` outside the domain. */
  (x: number): number;
  /** The derivative of the order (default 1), up to the order of the equation. */
  derivative(x: number, order?: number): number;
  /** The interval of the solution. */
  readonly domain: readonly [number, number];
  /** The points of the steps, in increasing order. */
  readonly grid: readonly number[];
  /** The values at the points of {@link grid}. */
  readonly values: readonly number[];
}

/**
 * Solve differential equations numerically and return the solution as functions (Wolfram
 * `NDSolveValue`).
 *
 * It takes ordinary equations and systems of any order with initial values at one point or
 * boundary values at both ends of the range, and one partial equation of the first or second order
 * in `t` with one space variable.
 *
 * @param equations - Equations and conditions, as a list or separated by commas:
 *   `"y'' + y = 0, y(0) = 1, y'(0) = 0"`. A partial equation uses `diff(u(x,t), x, 2)` or `u_xx`,
 *   with conditions `'u(x, 0) = sin(x)'`, `'u_t(x, 0) = 0'`, `'u(0, t) = 0'`, `'u_x(1, t) = 0'`;
 *   an end without a condition has a zero space derivative
 * @param expr - What to return: `'y'`, `'y(x)'`, or an expression such as `"y(x)^2 + y'(x)^2"`; a
 *   list gives a list. For a partial equation it is the unknown, such as `'u(x, t)'`
 * @param range - `['x', from, to]`, or `[['x', a, b], ['t', 0, T]]` for a partial equation
 * @returns A function of `x`, or of `x` and `t`, with its domain, grid and derivatives
 * @throws RangeError when the equations and conditions do not match or the integration fails
 *
 * @example
 * const y = NDSolveValue("y' = -2*y, y(0) = 1", 'y', ['x', 0, 1]);
 * y(1); // 0.1353352832366…
 */
export function NDSolveValue(
  equations: string | readonly string[],
  expr: string,
  range: ParameterRange,
  options?: NDSolveOptions
): InterpolatedSolution;
export function NDSolveValue(
  equations: string | readonly string[],
  expr: readonly string[],
  range: ParameterRange,
  options?: NDSolveOptions
): InterpolatedSolution[];
export function NDSolveValue(
  equations: string | readonly string[],
  expr: string,
  range: readonly ParameterRange[],
  options?: NDSolveOptions
): InterpolatedField;
export function NDSolveValue(
  equations: string | readonly string[],
  expr: string | readonly string[],
  range: ParameterRange | readonly ParameterRange[],
  options: NDSolveOptions = {}
): InterpolatedSolution | InterpolatedSolution[] | InterpolatedField {
  const caller = 'NDSolveValue';
  const list = equationList(equations, caller);
  if (!Array.isArray(range) || range.length === 0) {
    throw new TypeError(`${caller}: expected a range such as ['x', 0, 1]`);
  }
  for (const [name, v] of Object.entries({ rtol: options.rtol, atol: options.atol })) {
    if (v !== undefined && !(v > 0 && Number.isFinite(v))) {
      throw new RangeError(`${caller}: ${name} must be a positive number`);
    }
  }
  if (Array.isArray(range[0]) && range.length > 1) {
    if (typeof expr !== 'string') throw new TypeError(`${caller}: expected the unknown, 'u(x, t)'`);
    return solveEvolution(list, expr, range as readonly ParameterRange[], options, caller);
  }
  const { name: x, from, to } = readRange(Array.isArray(range[0]) ? range[0] : range, caller);
  const [a, b] = [from, to].map(exValue);
  if (a === null || b === null || !Number.isFinite(a) || !Number.isFinite(b) || a === b) {
    throw new RangeError(`${caller}: the range needs two different finite numbers`);
  }
  const system = readSystem(list, x, caller);
  const wanted = (Array.isArray(expr) ? expr : [expr]) as readonly unknown[];
  if (wanted.length === 0 || wanted.some((e) => typeof e !== 'string' || e.trim() === '')) {
    throw new TypeError(`${caller}: expected an expression such as 'y(x)' or a list of them`);
  }
  const outputs = (wanted as string[]).map((e) => readOutput(e, system, caller));
  const domain: [number, number] = [Math.min(a, b), Math.max(a, b)];
  const pieces = solveSystemOde(system, domain, options, caller);
  const made = outputs.map((e) => interpolated(e, system, pieces, domain, caller));
  return Array.isArray(expr) ? made : made[0];
}

/** A system of explicit equations for the highest derivatives. */
interface OdeSystem {
  readonly x: string;
  /** The unknown functions with their orders and the offset of each in the state. */
  readonly unknowns: readonly { name: string; order: number; offset: number }[];
  readonly size: number;
  /** The names of the state variables. */
  readonly state: readonly string[];
  /** The highest derivatives from `[x, ...state]`. */
  readonly top: (v: readonly number[]) => number[];
  readonly conditions: readonly Ex[];
}

/** The symbol of `y^(k)(x)`. */
const jetName = (name: string, k: number): string => `~${name}_${k}`;

function readSystem(list: readonly string[], x: string, caller: string): OdeSystem {
  const names = new Set<string>();
  for (const e of list) {
    for (const m of e.matchAll(/([A-Za-z_]\w*)\s*'/g)) names.add(m[1]);
    for (const m of e.matchAll(/diff\(\s*([A-Za-z_]\w*)\s*\(/g)) names.add(m[1]);
  }
  if (names.size === 0) throw new RangeError(`${caller}: no derivative of an unknown function`);
  if (names.has(x)) throw new RangeError(`${caller}: ${x} is the variable`);
  const read = (text: string): Ex =>
    exParse(
      [...names].reduce((t, y) => markUnknown(t, y, x, caller), text),
      caller
    );
  const orders = new Map([...names].map((n) => [n, 0]));
  const equations: Ex[] = [];
  const conditions: Ex[] = [];
  for (const text of list) {
    const e = readEquation(text, read, caller);
    let point = false;
    const look = (n: Ex): Ex => {
      if (isAtPoint(n)) point = true;
      return exMapOperands(n, look);
    };
    look(e);
    if (point) conditions.push(e);
    else equations.push(toJets(e, [...names], x, orders));
  }
  if (equations.length !== names.size) {
    throw new RangeError(
      `${caller}: ${equations.length} equations for ${names.size} unknown functions (${[...names].join(', ')})`
    );
  }
  let offset = 0;
  const unknowns = [...orders].map(([name, order]) => {
    if (order === 0) throw new RangeError(`${caller}: no derivative of ${name}(${x})`);
    const u = { name, order, offset };
    offset += order;
    return u;
  });
  const state = unknowns.flatMap((u) =>
    Array.from({ length: u.order }, (_, k) => jetName(u.name, k))
  );
  const highest = unknowns.map((u) => jetName(u.name, u.order));
  const free = [...new Set([...equations, ...conditions].flatMap(exSymbols))].filter(
    (s) => s !== x && s !== 'pi' && !names.has(s) && !state.includes(s) && !highest.includes(s)
  );
  if (free.length > 0) throw new RangeError(`${caller}: the symbol ${free[0]} has no value`);
  const top = highestDerivatives(equations, highest, [x, ...state], caller);
  return { x, unknowns, size: offset, state, top, conditions };
}

/** `e` with symbols for the unknown functions and their derivatives. */
function toJets(e: Ex, names: readonly string[], x: string, orders?: Map<string, number>): Ex {
  const calls = new Map(names.map((n) => [exFn(n, exSym(x)).key, n]));
  const visit = (n: Ex): Ex => {
    const own = calls.get(n.key);
    if (own !== undefined) return exSym(jetName(own, 0));
    if (n.k === 'fn' && n.name === 'diff') {
      const inner = calls.get(n.args[0].key);
      if (inner !== undefined) {
        const k = exInt(n.args[2] ?? EX_ONE) ?? 1;
        orders?.set(inner, Math.max(k, orders.get(inner) ?? 0));
        return exSym(jetName(inner, k));
      }
    }
    return exMapOperands(n, visit);
  };
  return visit(e);
}

/** Solve the equations for the highest derivatives at each point. */
function highestDerivatives(
  equations: readonly Ex[],
  highest: readonly string[],
  vars: readonly string[],
  caller: string
): (v: readonly number[]) => number[] {
  const rows = equations.map((e) => highest.map((h) => exExpand(exDiff(e, h))));
  if (rows.flat().every((c) => highest.every((h) => !exHas(c, h)))) {
    const zero = Object.fromEntries(highest.map((h) => [h, EX_ZERO]));
    const M = rows.map((r) => r.map((c) => exCompile(c, vars)));
    const g = equations.map((e) => exCompile(exSubst(e, zero), vars));
    return (v) => {
      if (M.length === 1) return [-g[0](v) / M[0][0](v)];
      const s = solveRows(
        M.map((r) => r.map((c) => c(v))),
        g.map((f) => [-f(v)])
      );
      return s === null ? highest.map(() => NaN) : s.map((r) => r[0]);
    };
  }
  if (equations.length === 1) {
    const roots = exSolve(equations[0], highest[0]);
    if (roots.length === 1) {
      const f = exCompile(roots[0], vars);
      return (v) => [f(v)];
    }
  }
  throw new RangeError(`${caller}: the equations do not give the highest derivatives; use ode15i`);
}

/** `y' = f(x, y)` of the first-order system. */
function rightSide(s: OdeSystem): (x: number, y: number[]) => number[] {
  return (x, y) => {
    const top = s.top([x, ...y]);
    return s.unknowns.flatMap((u, i) => [...y.slice(u.offset + 1, u.offset + u.order), top[i]]);
  };
}

/** The conditions as residuals of the states at the given points. */
function conditionResiduals(
  s: OdeSystem,
  points: readonly number[],
  caller: string
): (states: readonly (readonly number[])[]) => number[] {
  const vars = points.flatMap((_, p) => s.state.map((n) => `${n}@${p}`));
  const parts = s.conditions.map((c) => {
    const visit = (n: Ex): Ex => {
      if (!isAtPoint(n)) return exMapOperands(n, visit);
      const u = s.unknowns.find((w) => w.name === atName(n));
      const at = exValue(atPosition(n));
      const p = points.findIndex(
        (q) => at !== null && Math.abs(q - at) <= 1e-12 * Math.max(1, Math.abs(q))
      );
      const k = atOrder(n);
      if (!u || p < 0 || k >= u.order) {
        throw new RangeError(`${caller}: a condition can hold derivatives below the order only`);
      }
      return exSym(`${s.state[u.offset + k]}@${p}`);
    };
    return exCompile(visit(c), vars);
  });
  return (states) => {
    const v = states.flat();
    return parts.map((f) => f(v));
  };
}

function conditionPoints(s: OdeSystem, caller: string): number[] {
  const out: number[] = [];
  const visit = (n: Ex): Ex => {
    if (isAtPoint(n)) {
      const at = exValue(atPosition(n));
      if (at === null || !Number.isFinite(at)) {
        throw new RangeError(`${caller}: the point of a condition must be a finite number`);
      }
      if (!out.some((p) => Math.abs(p - at) <= 1e-12 * Math.max(1, Math.abs(p)))) out.push(at);
    }
    return exMapOperands(n, visit);
  };
  s.conditions.forEach(visit);
  return out.sort((p, q) => p - q);
}

/** A part of the solution: the state as a function of `x`. */
interface Piece {
  readonly from: number;
  readonly to: number;
  readonly grid: readonly number[];
  readonly state: (x: number) => number[];
}

function solveSystemOde(
  s: OdeSystem,
  domain: readonly [number, number],
  options: NDSolveOptions,
  caller: string
): Piece[] {
  if (s.conditions.length !== s.size) {
    throw new RangeError(
      `${caller}: ${s.conditions.length} conditions, but ${s.size} are necessary`
    );
  }
  const points = conditionPoints(s, caller);
  const f = rightSide(s);
  if (points.length === 1) {
    const residual = conditionResiduals(s, points, caller);
    const y0 = initialState((y) => residual([y]), s.size, caller);
    const x0 = points[0];
    const ends = [Math.min(domain[0], x0), Math.max(domain[1], x0)];
    const pieces = ends
      .filter((e) => e !== x0)
      .map((e) => pieceOf(integrate(f, x0, e, y0, options, caller)));
    return pieces.sort((p, q) => p.from - q.from);
  }
  if (points.length !== 2) {
    throw new RangeError(`${caller}: conditions at more than two points have no method here`);
  }
  if (domain[0] < points[0] || domain[1] > points[1]) {
    throw new RangeError(`${caller}: the range must lie between the points of the conditions`);
  }
  const residual = conditionResiduals(s, points, caller);
  const [a, b] = points;
  const mesh = Array.from({ length: 17 }, (_, i) => (i === 16 ? b : a + ((b - a) * i) / 16));
  let last = '';
  for (const guess of [0, 1, -1]) {
    let r: ReturnType<typeof bvp5c>;
    try {
      r = bvp5c(
        f,
        (ya, yb) => residual([ya, yb]),
        bvpinit(mesh, new Array<number>(s.size).fill(guess)),
        {
          relTol: options.rtol ?? 1e-8,
          absTol: options.atol ?? 1e-10,
          maxNodes: 20000,
        }
      );
    } catch (err) {
      last = err instanceof Error ? err.message : String(err);
      continue;
    }
    if (r.success) return [pieceOf(r.sol)];
    last = r.message;
  }
  throw new RangeError(`${caller}: the boundary value problem has no solution here (${last})`);
}

function pieceOf(sol: IvpSolutionLike): Piece {
  return {
    from: sol.tMin,
    to: sol.tMax,
    grid: sol.ascending ? sol.ts : [...sol.ts].reverse(),
    state: (x) => sol.eval(x),
  };
}

/** The limit for `DOP853` before `Radau` takes over. */
const EXPLICIT_EVALUATIONS = 300000;

function integrate(
  f: (x: number, y: number[]) => number[],
  from: number,
  to: number,
  y0: number[],
  options: NDSolveOptions,
  caller: string
): IvpSolutionLike {
  const methods: OdeMethod[] = options.method ? [options.method] : ['DOP853', 'Radau'];
  let message = '';
  for (const method of methods) {
    // A stiff system needs many more evaluations than this with the explicit method
    let left = methods.length > 1 && method === 'DOP853' ? EXPLICIT_EVALUATIONS : Infinity;
    const counted = (x: number, y: number[]): number[] => {
      if (--left < 0) throw new RangeError('too many steps of the explicit method');
      return f(x, y);
    };
    try {
      const r = solveIvp(counted, [from, to], y0, {
        method,
        rtol: options.rtol ?? 1e-10,
        atol: options.atol ?? 1e-12,
        denseOutput: true,
        ...(options.maxStep !== undefined && { maxStep: options.maxStep }),
      });
      if (r.success && r.sol && r.y.every((y) => y.every(Number.isFinite))) return r.sol;
      message = r.message;
    } catch (err) {
      message = err instanceof Error ? err.message : String(err);
    }
  }
  throw new RangeError(`${caller}: the integration from ${from} to ${to} failed (${message})`);
}

/** Newton's method for the state from the conditions; one step for linear conditions. */
function initialState(
  residual: (y: readonly number[]) => number[],
  n: number,
  caller: string
): number[] {
  for (const start of [0, 1, -1, 0.5]) {
    let y = new Array<number>(n).fill(start);
    for (let step = 0; step < 50; step++) {
      const r = residual(y);
      if (r.some((v) => !Number.isFinite(v))) break;
      if (Math.max(...r.map(Math.abs)) <= 1e-14 * Math.max(1, ...y.map(Math.abs))) return y;
      const J = r.map(() => new Array<number>(n).fill(0));
      for (let j = 0; j < n; j++) {
        const h = 1e-6 * Math.max(1, Math.abs(y[j]));
        const [p, q] = [h, -h].map((d) => residual(y.map((v, i) => (i === j ? v + d : v))));
        r.forEach((_, i) => (J[i][j] = (p[i] - q[i]) / (2 * h)));
      }
      const d = solveRows(
        J,
        r.map((v) => [-v])
      );
      if (d === null) break;
      const next = y.map((v, i) => v + d[i][0]);
      const change = Math.max(...next.map((v, i) => Math.abs(v - y[i])));
      y = next;
      if (step > 0 && change <= 4e-16 * Math.max(1, ...y.map(Math.abs))) return y;
    }
  }
  throw new RangeError(`${caller}: the conditions do not give the initial state`);
}

/** An output expression with symbols for the unknown functions. */
function readOutput(text: string, s: OdeSystem, caller: string): Ex {
  const names = s.unknowns.map((u) => u.name);
  const e = exParse(
    names.reduce((t, y) => markUnknown(t, y, s.x, caller), text),
    caller
  );
  const visit = (n: Ex): Ex => {
    if (isAtPoint(n)) {
      throw new RangeError(
        `${caller}: ask for ${atName(n)}(${s.x}) and call the result at the point`
      );
    }
    return exMapOperands(n, visit);
  };
  visit(e);
  const out = toJets(e, names, s.x);
  const known = [s.x, 'pi', ...s.state, ...s.unknowns.map((u) => jetName(u.name, u.order))];
  const free = exSymbols(out).filter((v) => !known.includes(v));
  if (free.length > 0) {
    throw new RangeError(`${caller}: '${text}' has a symbol or derivative without a value`);
  }
  return out;
}

function interpolated(
  e: Ex,
  s: OdeSystem,
  pieces: readonly Piece[],
  domain: readonly [number, number],
  caller: string
): InterpolatedSolution {
  const highest = s.unknowns.map((u) => jetName(u.name, u.order));
  const vars = [s.x, ...s.state, ...highest];
  const value = (g: (v: readonly number[]) => number, x: number): number => {
    if (typeof x !== 'number') throw new TypeError(`${caller}: the solution takes a number`);
    if (!(x >= domain[0] && x <= domain[1])) return NaN;
    const p = pieces.find((q) => x <= q.to) ?? pieces[pieces.length - 1];
    const y = p.state(x);
    return g([x, ...y, ...s.top([x, ...y])]);
  };
  const compiled = [exCompile(e, vars)];
  const forms = [e];
  /** The derivative along the solution, while the highest derivative does not occur. */
  const step = (g: Ex): Ex => {
    if (highest.some((h) => exHas(g, h))) {
      throw new RangeError(`${caller}: the derivative is above the order of the equation`);
    }
    const next = [exDiff(g, s.x)];
    for (const u of s.unknowns) {
      for (let k = 0; k < u.order; k++) {
        next.push(exMul(exDiff(g, jetName(u.name, k)), exSym(jetName(u.name, k + 1))));
      }
    }
    return exAdd(...next);
  };
  const f = (x: number): number => value(compiled[0], x);
  const inside = pieces.flatMap((p) => p.grid).filter((x) => x > domain[0] && x < domain[1]);
  const grid = [...new Set([domain[0], ...inside, domain[1]])].sort((p, q) => p - q);
  return Object.assign(f, {
    derivative: (x: number, order = 1): number => {
      if (!Number.isInteger(order) || order < 0) {
        throw new RangeError(`${caller}: the order of a derivative must be a whole number`);
      }
      while (compiled.length <= order) {
        forms.push(step(forms[forms.length - 1]));
        compiled.push(exCompile(forms[forms.length - 1], vars));
      }
      return value(compiled[order], x);
    },
    domain,
    grid,
    values: grid.map(f),
  });
}
