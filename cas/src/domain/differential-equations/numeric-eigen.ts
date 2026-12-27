/**
 * Wolfram `NDEigensystem` and `NDEigenvalues` (#1619): eigenvalues of linear differential
 * operators by Chebyshev collocation.
 *
 * @packageDocumentation
 */
import { multiplyRows } from '../../../../functions/src/typed/matrix-ops/helpers.js';
import { eig } from '@danielsimonjr/mathts-matrix';
import { exCompile, exValue } from '../calculus-kernel/ex-calculus.js';
import { exHas, exSymbols } from '../calculus-kernel/ex.js';
import type { ParameterRange } from '../vector-fields/field-input.js';
import {
  chebyshevGrid,
  constrainedSpace,
  differentiation,
  interpolationRow,
  solveRows,
  type ChebyshevGrid,
  type Rows,
} from './chebyshev-grid.js';
import {
  readModeCount,
  readOperatorProblem,
  type OperatorProblem,
  type PointCondition,
} from './operator-input.js';

/** Eigenvalues with eigenfunctions that can be called. */
export interface NumericEigensystem {
  /** The eigenvalues, smallest absolute value first. */
  readonly eigenvalues: number[];
  /** The eigenfunctions with L2 norm 1 on the region; each takes one number per variable. */
  readonly eigenfunctions: ((...x: number[]) => number)[];
}

/** Options of {@link NDEigensystem}. */
export interface NDEigenOptions {
  /** Relative agreement of two grids that is accepted (default `1e-8`; `1e-6` for 2 or more variables or an order above 2). */
  tol?: number;
}

/** The collocation orders that are tried, by the number of variables. */
const ORDERS: Record<number, readonly number[]> = {
  1: [16, 24, 36, 54, 80, 120, 170],
  2: [8, 11, 14, 17, 20, 23, 26],
  3: [4, 5, 6, 7, 8, 9],
};

/**
 * The first eigenvalues and eigenfunctions of a linear differential operator in floating point
 * (Wolfram `NDEigensystem`), by Chebyshev collocation on an interval or a box.
 *
 * The coefficients can depend on the variables. The order of the grid grows until the eigenvalues
 * of two grids agree.
 *
 * @param operator - The operator applied to `u`, or `[operator, ...conditions]`. Conditions are
 *   homogeneous: `'u(0) = 0'`, `"u'(1) + 3*u(1) = 0"`, `'u(0) = u(1)'`, `'u(0, y) = 0'`, or `'u = 0'`
 *   for the whole boundary. An end without a condition has a zero derivative
 * @param unknown - The function with its variables, such as `'u(x)'` or `'u(x, y)'`
 * @param region - `['x', a, b]`, or a list of up to three ranges, with finite bounds
 * @param count - How many eigenvalues, smallest absolute value first
 * @returns The eigenvalues and the eigenfunctions, which are functions of numbers
 * @throws RangeError when an eigenvalue is not real, or the grids do not agree
 *
 * @example
 * NDEigensystem(["-u''(x)", 'u = 0'], 'u(x)', ['x', 0, 1], 2).eigenvalues // [9.8696…, 39.478…]
 */
export function NDEigensystem(
  operator: string | readonly string[],
  unknown: string,
  region: ParameterRange | readonly ParameterRange[],
  count: number,
  options: NDEigenOptions = {}
): NumericEigensystem {
  return solveEigenproblem(operator, unknown, region, count, options, 'NDEigensystem');
}

/**
 * The first eigenvalues of a linear differential operator in floating point (Wolfram
 * `NDEigenvalues`). The arguments are those of {@link NDEigensystem}.
 *
 * @param operator - The operator, or `[operator, ...conditions]`
 * @param unknown - The function with its variables, such as `'u(x)'`
 * @param region - `['x', a, b]`, or a list of up to three ranges
 * @param count - How many eigenvalues
 * @returns The eigenvalues, smallest absolute value first
 *
 * @example
 * NDEigenvalues("-u''(x) + x^2*u(x)", 'u(x)', ['x', -8, 8], 3) // [1, 3, 5] to rounding
 */
export function NDEigenvalues(
  operator: string | readonly string[],
  unknown: string,
  region: ParameterRange | readonly ParameterRange[],
  count: number,
  options: NDEigenOptions = {}
): number[] {
  return solveEigenproblem(operator, unknown, region, count, options, 'NDEigenvalues').eigenvalues;
}

function solveEigenproblem(
  operator: string | readonly string[],
  unknown: string,
  region: ParameterRange | readonly ParameterRange[],
  count: number,
  options: NDEigenOptions,
  caller: string
): NumericEigensystem {
  const problem = readOperatorProblem(operator, unknown, region, caller);
  const n = readModeCount(count, caller);
  const dim = problem.u.vars.length;
  const order = Math.max(...problem.terms.flatMap((t) => t.d));
  if (!(dim in ORDERS)) throw new RangeError(`${caller}: at most 3 variables`);
  const tol = options.tol ?? (dim === 1 && order <= 2 ? 1e-8 : 1e-6);
  if (!(tol > 0 && tol < 1)) throw new RangeError(`${caller}: tol must be between 0 and 1`);
  const model = compileProblem(problem, caller);
  const parts = dim > 1 ? separated(problem, model) : null;
  if (parts !== null) {
    const found = parts.map((m) => converge(m, n, tol, 1, caller));
    const real = found.map((f) => f.values.map((v) => v.re));
    // With one sign, the smallest sums need only the first values of each variable
    if (
      [1, -1].some((s) => real.every((l) => l.every((v) => s * v >= -1e-9 * Math.abs(l[1] ?? v))))
    ) {
      return combine(found, n);
    }
  }
  const d = converge(model, n, tol, dim, caller);
  return { eigenvalues: d.values.map((v) => v.re), eigenfunctions: eigenfunctions(d) };
}

/** One model per variable when the operator is a sum of such operators. */
function separated(p: OperatorProblem, m: Model): Model[] | null {
  const vars = p.u.vars;
  const owners = p.terms.map((t) => {
    const uses = vars.flatMap((v, i) => (t.d[i] > 0 || exHas(t.coef, v) ? [i] : []));
    return uses.length > 1 ? -1 : (uses[0] ?? 0);
  });
  if (owners.includes(-1)) return null;
  return vars.map((v, i) => ({
    dim: 1,
    from: [m.from[i]],
    to: [m.to[i]],
    conditions: [m.conditions[i]],
    terms: p.terms.flatMap((t, k) =>
      owners[k] === i ? [{ d: [t.d[i]], f: exCompile(t.coef, [v]) }] : []
    ),
  }));
}

/** The smallest sums of the eigenvalues of single variables. */
function combine(found: readonly Discrete[], n: number): NumericEigensystem {
  const functions = found.map(eigenfunctions);
  let all: { v: number; f: ((x: number) => number)[] }[] = [{ v: 0, f: [] }];
  found.forEach((d, i) => {
    all = all.flatMap((s) =>
      d.values.map((v, k) => ({ v: s.v + v.re, f: [...s.f, functions[i][k]] }))
    );
  });
  all.sort((a, b) => Math.abs(a.v) - Math.abs(b.v));
  const first = all.slice(0, n);
  return {
    eigenvalues: first.map((s) => s.v),
    eigenfunctions: first.map((s) => (...x: number[]): number => {
      if (x.length !== found.length) {
        throw new TypeError(`the eigenfunction takes ${found.length} number(s)`);
      }
      return s.f.reduce((p, f, i) => p * f(x[i]), 1);
    }),
  };
}

/** Refine the grid until two results agree. */
function converge(model: Model, n: number, tol: number, dim: number, caller: string): Discrete {
  let last: Discrete | null = null;
  for (const N of ORDERS[dim]) {
    const now = discretize(model, N, n, caller);
    if (now === null) continue;
    if (last !== null && agree(last.values, now.values, tol)) {
      if (now.values.some((v) => Math.abs(v.im) > 1e-6 * Math.max(1, Math.abs(v.re)))) {
        throw new RangeError(`${caller}: an eigenvalue is not real`);
      }
      return now;
    }
    last = now;
  }
  throw new RangeError(`${caller}: the eigenvalues do not converge to a relative error of ${tol}`);
}

/** The problem with compiled coefficients. */
interface Model {
  readonly dim: number;
  readonly from: readonly number[];
  readonly to: readonly number[];
  readonly terms: readonly { d: readonly number[]; f: (x: readonly number[]) => number }[];
  /** The conditions of each variable. */
  readonly conditions: readonly (readonly NumericCondition[])[];
}

type NumericCondition = readonly { order: number; at: number; coef: number }[];

function compileProblem(p: OperatorProblem, caller: string): Model {
  const vars = p.u.vars;
  for (const t of p.terms) {
    const free = exSymbols(t.coef).filter((s) => !vars.includes(s) && s !== 'pi');
    if (free.length > 0) throw new RangeError(`${caller}: the symbol ${free[0]} has no value`);
  }
  const number = (e: Parameters<typeof exValue>[0]): number => {
    const v = exValue(e);
    if (v === null || !Number.isFinite(v)) {
      throw new RangeError(`${caller}: bounds and conditions must be finite numbers`);
    }
    return v;
  };
  const from = p.ranges.map((r) => number(r.from));
  const to = p.ranges.map((r) => number(r.to));
  if (from.some((a, i) => !(a < to[i]))) throw new RangeError(`${caller}: empty region`);
  const conditions = vars.map((_, i) => {
    const order = Math.max(0, ...p.terms.map((t) => t.d[i]));
    const value = (at: number): NumericCondition => [{ order: 0, at, coef: 1 }];
    if (p.dirichlet) {
      if (order !== 2)
        throw new RangeError(`${caller}: '${p.u.name} = 0' needs an operator of order 2`);
      return [value(from[i]), value(to[i])];
    }
    const given: NumericCondition[] = p.points.map((c: PointCondition) =>
      c.map((t) => ({ order: t.order, at: number(t.at), coef: number(t.coef) }))
    );
    if (
      given.some((c) => c.some((t) => (t.at !== from[i] && t.at !== to[i]) || t.order >= order))
    ) {
      throw new RangeError(`${caller}: a condition must hold lower derivatives at an end`);
    }
    for (const [v, side] of p.sides) if (v === i) given.push(value(side === 0 ? from[i] : to[i]));
    // The natural condition: a zero derivative at an end without a condition, unless it is singular
    if (order === 2 && given.length < 2) {
      const lead = p.terms.filter((t) => t.d[i] === 2).map((t) => exCompile(t.coef, vars));
      for (const at of [from[i], to[i]]) {
        if (given.some((c) => c.some((t) => t.at === at))) continue;
        const middle = from.map((a, k) => (k === i ? at : a + 0.4 * (to[k] - a)));
        if (lead.some((f) => f(middle) !== 0)) given.push([{ order: 1, at, coef: 1 }]);
      }
    } else if (given.length !== order) {
      throw new RangeError(
        `${caller}: an operator of order ${order} in ${vars[i]} needs ${order} conditions`
      );
    }
    return given;
  });
  const terms = p.terms.map((t) => ({ d: t.d, f: exCompile(t.coef, vars) }));
  return { dim: vars.length, from, to, terms, conditions };
}

interface Complexish {
  readonly re: number;
  readonly im: number;
}

interface Discrete {
  readonly grids: readonly ChebyshevGrid[];
  readonly values: readonly Complexish[];
  /** Grid values of the eigenvectors, last variable fastest. */
  readonly vectors: readonly (readonly number[])[];
}

/** Kronecker product. */
function kron(A: Rows, B: Rows): Rows {
  return A.flatMap((a) => B.map((b) => a.flatMap((v) => b.map((w) => v * w))));
}

function discretize(m: Model, N: number, n: number, caller: string): Discrete | null {
  const grids = m.from.map((a, i) => chebyshevGrid(N, a, m.to[i]));
  const orders = m.from.map((_, i) => Math.max(1, ...m.terms.map((t) => t.d[i])));
  const D = grids.map((g, i) => differentiation(g, orders[i]));
  const spaces = grids.map((g, i) => {
    const rows = m.conditions[i].map((c) => {
      const row = g.x.map(() => 0);
      for (const t of c) {
        const r = D[i][t.order][t.at === m.from[i] ? 0 : N];
        r.forEach((v, j) => (row[j] += t.coef * v));
      }
      return row;
    });
    const s = constrainedSpace(g, rows);
    if (s === null) throw new RangeError(`${caller}: the conditions are not independent`);
    return s;
  });
  const size = spaces.reduce((s, t) => s * t.at.length, 1);
  if (size < n + 2) return null;
  // Points of the equation, last variable fastest
  let points: number[][] = [[]];
  for (const s of spaces) points = points.flatMap((p) => s.at.map((t) => [...p, t]));
  let A: Rows = [];
  for (const term of m.terms) {
    const K = spaces
      .map((s, i) => multiplyRows(s.resample, multiplyRows(D[i][term.d[i]], s.extend)))
      .reduce(kron);
    const c = points.map((p) => term.f(p));
    if (c.some((v) => !Number.isFinite(v))) {
      throw new RangeError(`${caller}: a coefficient is not finite inside the region`);
    }
    if (A.length === 0) A = K.map((r, i) => r.map((v) => v * c[i]));
    else K.forEach((r, i) => r.forEach((v, j) => (A[i][j] += v * c[i])));
  }
  const mass = spaces.map((s) => multiplyRows(s.resample, s.extend)).reduce(kron);
  const matrix = solveRows(mass, A);
  if (matrix === null) return null;
  const { values, vectors } = eig(matrix);
  const order = values
    .map((v, i) => ({ v, i, w: Math.hypot(v.re, v.im) }))
    .sort((a, b) => a.w - b.w)
    .slice(0, n);
  const extend = spaces.map((s) => s.extend).reduce(kron);
  return {
    grids,
    values: order.map((o) => o.v),
    vectors: order.map((o) => {
      const v = vectors[o.i];
      return extend.map((r) => r.reduce((s, c, j) => s + c * v[j], 0));
    }),
  };
}

function agree(a: readonly Complexish[], b: readonly Complexish[], tol: number): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  const size = Math.max(...b.map((v) => Math.hypot(v.re, v.im)));
  return a.every((v, i) => {
    const s = Math.max(Math.hypot(b[i].re, b[i].im), 1e-3 * size);
    return Math.hypot(v.re - b[i].re, v.im - b[i].im) <= tol * s;
  });
}

function eigenfunctions(d: Discrete): ((...x: number[]) => number)[] {
  const weights = d.grids.reduce<number[]>((w, g) => w.flatMap((a) => g.q.map((b) => a * b)), [1]);
  return d.vectors.map((raw) => {
    const norm = Math.sqrt(raw.reduce((s, v, i) => s + weights[i] * v * v, 0));
    const top = Math.max(...raw.map(Math.abs));
    const first = raw.find((v) => Math.abs(v) > 0.1 * top) ?? 1;
    const v = raw.map((c) => (c / norm) * Math.sign(first));
    return (...x: number[]): number => {
      if (x.length !== d.grids.length || x.some((t) => typeof t !== 'number')) {
        throw new TypeError(`the eigenfunction takes ${d.grids.length} number(s)`);
      }
      let values: readonly number[] = v;
      for (let i = 0; i < x.length; i++) {
        const { x: nodes } = d.grids[i];
        const end = nodes[nodes.length - 1];
        if (!(x[i] >= nodes[0] && x[i] <= end)) return NaN;
        const row = interpolationRow(d.grids[i], x[i]);
        const step = values.length / row.length;
        values = Array.from({ length: step }, (_, k) =>
          row.reduce((s, c, j) => s + c * values[j * step + k], 0)
        );
      }
      return values[0];
    };
  });
}
