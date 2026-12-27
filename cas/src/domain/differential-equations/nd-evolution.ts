/**
 * Partial differential equations `u_t = F(x, t, u, u_x, u_xx)` and `u_tt = F(...)` for
 * `NDSolveValue` (#1619): Chebyshev collocation in space and an ODE method in time.
 *
 * @packageDocumentation
 */
import { multiplyRows } from '../../../../functions/src/typed/matrix-ops/helpers.js';
import { solveIvp } from '../../../../functions/src/numeric/ode-1634/solve-ivp.js';
import type {
  IvpSolutionLike,
  OdeMethod,
} from '../../../../functions/src/numeric/ode-1634/types.js';
import { exCompile, exDiff, exSubst, exValue } from '../calculus-kernel/ex-calculus.js';
import { exParse } from '../calculus-kernel/ex-text.js';
import { EX_ZERO, exDiv, exHas, exNeg, exSymbols, type Ex } from '../calculus-kernel/ex.js';
import { readRange, type ParameterRange } from '../vector-fields/field-input.js';
import {
  chebyshevGrid,
  constrainedSpace,
  differentiation,
  interpolationRow,
  type ChebyshevGrid,
  type Rows,
} from './chebyshev-grid.js';
import { readCall, withDerivativeSymbols, type UnknownCall } from './operator-input.js';
import { readEquation } from './ode-problem.js';

/** A numerical solution on a rectangle: call it with one number for each variable. */
export interface InterpolatedField {
  /** The value; the arguments have the order of the unknown. `NaN` outside the domain. */
  (first: number, second: number): number;
  /** The ranges of the arguments. */
  readonly domain: readonly [readonly [number, number], readonly [number, number]];
  /** The nodes in space and the points of the time steps. */
  readonly grid: { readonly space: readonly number[]; readonly time: readonly number[] };
}

/** The part of the options that this module uses. */
export interface EvolutionOptions {
  /** The method in time. */
  method?: OdeMethod;
  /** Relative tolerance. */
  rtol?: number;
  /** Absolute tolerance. */
  atol?: number;
  /** The largest time step. */
  maxStep?: number;
}

const ORDERS = [12, 18, 27, 40, 60];
/** Two space grids must agree to this relative difference. */
const AGREEMENT = 1e-6;

/** `alpha*u + beta*u_x = g(t)` at one end. */
interface SideCondition {
  readonly order: number;
  readonly side: 0 | 1;
  readonly value: (t: number) => number;
}

interface EvolutionProblem {
  readonly space: readonly [number, number];
  readonly time: readonly [number, number];
  /** The order in time, 1 or 2. */
  readonly order: 1 | 2;
  /** The highest time derivative from `[x, t, u, u_x, u_xx, u_t]`. */
  readonly top: (v: readonly number[]) => number;
  readonly initial: readonly ((x: number) => number)[];
  readonly sides: readonly SideCondition[];
  /** True when the time variable comes first in the unknown. */
  readonly timeFirst: boolean;
}

/** Solve one evolution equation. */
export function solveEvolution(
  equations: readonly string[],
  expr: string,
  ranges: readonly ParameterRange[],
  options: EvolutionOptions,
  caller: string
): InterpolatedField {
  const problem = readEvolution(equations, expr, ranges, caller);
  let last: Solved | null = null;
  for (const N of ORDERS) {
    const now = semiDiscrete(problem, N, options, caller);
    if (last !== null && close(last, now, problem)) return field(now, problem, caller);
    last = now;
  }
  throw new RangeError(
    `${caller}: the space grid does not converge; the data can have a jump or the conditions can disagree`
  );
}

function readEvolution(
  equations: readonly string[],
  expr: string,
  ranges: readonly ParameterRange[],
  caller: string
): EvolutionProblem {
  const bare = /^\s*([A-Za-z_]\w*)\s*$/.exec(expr);
  const vars = ranges.map((r) => readRange(r, caller));
  const u: UnknownCall = bare
    ? { name: bare[1], vars: vars.map((v) => v.name) }
    : readCall(expr, caller);
  if (vars.length !== 2 || u.vars.length !== 2) {
    throw new RangeError(
      `${caller}: a partial equation needs one space variable and one time variable`
    );
  }
  const box = u.vars.map((v) => {
    const r = vars.find((w) => w.name === v);
    if (!r) throw new RangeError(`${caller}: no range for ${v}`);
    const [a, b] = [exValue(r.from), exValue(r.to)];
    if (a === null || b === null || !Number.isFinite(a) || !Number.isFinite(b) || !(a < b)) {
      throw new RangeError(`${caller}: the range of ${v} needs increasing finite numbers`);
    }
    return [a, b] as const;
  });
  let main: Ex | null = null;
  const orders = new Map<string, readonly number[]>();
  const points: { d: number[]; args: Ex[]; value: Ex }[] = [];
  for (const text of equations) {
    const p = pointValue(text, u, caller);
    if (p !== null) points.push(p);
    else if (main === null) {
      const read = (side: string): Ex => exParse(subscripts(side, u), caller);
      main = withDerivativeSymbols(readEquation(text, read, caller), u, orders, caller);
    } else throw new RangeError(`${caller}: more than one partial equation`);
  }
  if (main === null) throw new RangeError(`${caller}: no partial equation`);
  // The time variable has conditions u(x, t0) with a free space variable
  const fixed = points.map((p) => p.args.map((a, i) => a.k !== 'sym' || a.name !== u.vars[i]));
  if (fixed.some((f) => f[0] === f[1])) {
    throw new RangeError(`${caller}: a condition must fix one of the variables`);
  }
  const d = [...orders.values()];
  const highest = [0, 1].map((i) => Math.max(0, ...d.map((k) => k[i])));
  const starts = [0, 1].map(
    (i) => points.filter((p, k) => fixed[k][i] && exValue(p.args[i]) === box[i][0]).length
  );
  const ends = [0, 1].map((i) =>
    points.some((p, k) => fixed[k][i] && exValue(p.args[i]) === box[i][1])
  );
  // The conditions of the time variable are all at its start, one for each order
  const fits = (i: number): boolean =>
    !ends[i] && highest[i] >= 1 && highest[i] <= 2 && starts[i] === highest[i];
  const both = fits(0) && fits(1);
  const t = both ? (u.vars[0] === 't' ? 0 : 1) : fits(1) ? 1 : fits(0) ? 0 : -1;
  if (t < 0) {
    throw new RangeError(
      `${caller}: expected initial conditions at the start of one variable, one for each order`
    );
  }
  const s = 1 - t;
  const order = highest[t];
  if (highest[s] > 2) throw new RangeError(`${caller}: the order in space is at most 2`);
  const key = (ds: number, dt: number): string => (t === 1 ? `~d${ds}_${dt}` : `~d${dt}_${ds}`);
  const lead = key(0, order);
  if (d.some((k) => k[0] > 0 && k[1] > 0)) {
    throw new RangeError(`${caller}: mixed derivatives have no method here`);
  }
  const c = exDiff(main, lead);
  if (exHas(c, lead))
    throw new RangeError(`${caller}: the equation is not linear in the highest time derivative`);
  const jets = [key(0, 0), key(1, 0), key(2, 0), key(0, 1)];
  const names = [u.vars[s], u.vars[t], ...jets];
  const rhs = exNeg(exDiv(exSubst(main, { [lead]: EX_ZERO }), c));
  const checked = (e: Ex, allowed: readonly string[]): Ex => {
    const free = exSymbols(e).filter((v) => v !== 'pi' && !allowed.includes(v));
    if (free.length > 0) throw new RangeError(`${caller}: the symbol ${free[0]} has no value`);
    return e;
  };
  const initial: ((x: number) => number)[] = [];
  const sides: SideCondition[] = [];
  points.forEach((p, k) => {
    if (fixed[k][t]) {
      const f = exCompile(checked(p.value, [u.vars[s]]), [u.vars[s]]);
      if (p.d[s] !== 0 || p.d[t] >= order)
        throw new RangeError(`${caller}: unknown initial condition`);
      initial[p.d[t]] = (x) => f([x]);
      return;
    }
    const at = exValue(p.args[s]);
    const side = box[s].findIndex((e) => e === at);
    if (side < 0 || p.d[t] !== 0 || p.d[s] > 1) {
      throw new RangeError(
        `${caller}: a boundary condition must hold u or u_${u.vars[s]} at an end`
      );
    }
    const f = exCompile(checked(p.value, [u.vars[t]]), [u.vars[t]]);
    sides.push({ order: p.d[s], side: side === 0 ? 0 : 1, value: (time) => f([time]) });
  });
  if (initial.filter(Boolean).length !== order) {
    throw new RangeError(`${caller}: ${order} different initial conditions are necessary`);
  }
  if (highest[s] === 2) {
    for (const side of [0, 1] as const) {
      const n = sides.filter((e) => e.side === side).length;
      if (n > 1) throw new RangeError(`${caller}: two conditions at one end`);
      if (n === 0) sides.push({ order: 1, side, value: () => 0 });
    }
  } else if (sides.length !== 1) {
    throw new RangeError(`${caller}: an equation of order 1 in space needs one boundary condition`);
  }
  return {
    space: box[s],
    time: box[t],
    order: order === 1 ? 1 : 2,
    top: exCompile(checked(rhs, names), names),
    initial,
    sides,
    timeFirst: t === 0,
  };
}

/** `u_xx` and `u_xx(x, t)` as `diff(u(x, t), x, 2)`. */
function subscripts(text: string, u: UnknownCall): string {
  const call = `${u.name}(${u.vars.join(', ')})`;
  const own = `(?:\\(\\s*${u.vars[0]}\\s*,\\s*${u.vars[1]}\\s*\\))?`;
  const letters = u.vars.every((v) => v.length === 1) ? `[${u.vars.join('')}]+` : '(?!)';
  return text
    .replace(new RegExp(`(?<![\\w.])${u.name}_(${letters})(?!\\w)${own}`, 'g'), (_, s: string) => {
      const parts = u.vars.flatMap((v) => {
        const n = [...s].filter((c) => c === v).length;
        return n > 0 ? [v, String(n)] : [];
      });
      return `diff(${call}, ${parts.join(', ')})`;
    })
    .replace(new RegExp(`(?<![\\w.])${u.name}(?![\\w(])`, 'g'), call);
}

/** A condition `u(a, t) = g`, `u_x(a, t) = g`; null for the partial equation. */
function pointValue(
  text: string,
  u: UnknownCall,
  caller: string
): { d: number[]; args: Ex[]; value: Ex } | null {
  const m = new RegExp(`^\\s*${u.name}(?:_(\\w+))?\\s*\\(([^,]*),([^,]*)\\)\\s*==?(.*)$`).exec(
    text
  );
  if (m === null) return null;
  const args = [m[2], m[3]].map((a) => exParse(a, caller));
  if (args.every((a, i) => a.k === 'sym' && a.name === u.vars[i])) return null;
  const letters = [...(m[1] ?? '')];
  if (letters.some((c) => !u.vars.includes(c))) {
    throw new RangeError(`${caller}: unknown derivative in '${text.trim()}'`);
  }
  return {
    d: u.vars.map((v) => letters.filter((c) => c === v).length),
    args,
    value: exParse(m[4], caller),
  };
}

interface Solved {
  readonly grid: ChebyshevGrid;
  readonly sol: IvpSolutionLike;
  /** The values on the grid at a time. */
  readonly at: (t: number) => number[];
}

const times = (A: Rows, v: readonly number[]): number[] =>
  A.map((r) => r.reduce((s, c, j) => s + c * v[j], 0));

function semiDiscrete(
  p: EvolutionProblem,
  N: number,
  options: EvolutionOptions,
  caller: string
): Solved {
  const grid = chebyshevGrid(N, p.space[0], p.space[1]);
  const D = differentiation(grid, 2);
  const space = constrainedSpace(
    grid,
    p.sides.map((s) => D[s.order][s.side === 0 ? 0 : N])
  );
  if (space === null)
    throw new RangeError(`${caller}: the boundary conditions are not independent`);
  const { extend, lift, free } = space;
  const [E1, E2] = [1, 2].map((k) => free.map((i) => multiplyRows([D[k][i]], extend)[0]));
  const [L1, L2] = [1, 2].map((k) => free.map((i) => multiplyRows([D[k][i]], lift)[0]));
  const n = free.length;
  const f = (t: number, y: number[]): number[] => {
    const w = y.slice(0, n);
    const g = p.sides.map((s) => s.value(t));
    const [u1, u2] = [times(E1, w), times(E2, w)];
    const [g1, g2] = [times(L1, g), times(L2, g)];
    const out = free.map((i, k) =>
      p.top([grid.x[i], t, w[k], u1[k] + g1[k], u2[k] + g2[k], p.order === 2 ? y[n + k] : 0])
    );
    return p.order === 2 ? [...y.slice(n), ...out] : out;
  };
  const y0 = p.initial.flatMap((h) => free.map((i) => h(grid.x[i])));
  if (y0.some((v) => !Number.isFinite(v))) {
    throw new RangeError(`${caller}: an initial value is not finite`);
  }
  const r = solveIvp(f, [p.time[0], p.time[1]], y0, {
    method: options.method ?? (p.order === 1 ? 'Radau' : 'DOP853'),
    rtol: options.rtol ?? 1e-8,
    atol: options.atol ?? 1e-10,
    denseOutput: true,
    ...(options.maxStep !== undefined && { maxStep: options.maxStep }),
  });
  if (!r.success || !r.sol)
    throw new RangeError(`${caller}: the integration in time failed (${r.message})`);
  const { sol } = r;
  return {
    grid,
    sol,
    at: (t) => {
      const w = sol.eval(t).slice(0, n);
      const g = times(
        lift,
        p.sides.map((s) => s.value(t))
      );
      return times(extend, w).map((v, i) => v + g[i]);
    },
  };
}

function close(a: Solved, b: Solved, p: EvolutionProblem): boolean {
  const xs = [0.13, 0.37, 0.61, 0.84].map((c) => p.space[0] + c * (p.space[1] - p.space[0]));
  return [0.1, 0.5, 1].every((c) => {
    const t = p.time[0] + c * (p.time[1] - p.time[0]);
    const [u, v] = [a, b].map((s) => {
      const values = s.at(t);
      return xs.map((x) => times([interpolationRow(s.grid, x)], values)[0]);
    });
    const size = Math.max(1e-6, ...v.map(Math.abs));
    return u.every((w, i) => Math.abs(w - v[i]) <= AGREEMENT * size);
  });
}

function field(s: Solved, p: EvolutionProblem, caller: string): InterpolatedField {
  let last: { t: number; values: number[] } | null = null;
  const value = (x: number, t: number): number => {
    if (typeof x !== 'number' || typeof t !== 'number') {
      throw new TypeError(`${caller}: the solution takes two numbers`);
    }
    if (!(x >= p.space[0] && x <= p.space[1] && t >= p.time[0] && t <= p.time[1])) return NaN;
    if (last === null || last.t !== t) last = { t, values: s.at(t) };
    return times([interpolationRow(s.grid, x)], last.values)[0];
  };
  const f = p.timeFirst
    ? (t: number, x: number): number => value(x, t)
    : (x: number, t: number): number => value(x, t);
  return Object.assign(f, {
    domain: p.timeFirst ? ([p.time, p.space] as const) : ([p.space, p.time] as const),
    grid: { space: s.grid.x, time: s.sol.ts },
  });
}
