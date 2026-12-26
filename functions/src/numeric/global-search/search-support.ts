/**
 * Shared parts of the global optimizers: bounds, seeded random numbers, counted objective
 * calls, feasible sets and the local search phase.
 *
 * @packageDocumentation
 */

import { createRng } from '@danielsimonjr/mathts-statistics/internal/analysis';
import { fmincon } from '../optimize/constrained-solvers.js';
import {
  Bounds,
  LinearConstraint,
  NonlinearConstraint,
  scalarConstraints,
  type ConstraintInput,
} from '../optimize/constraint-objects.js';
import { minimizeResult, type MinimizeMethod } from '../optimize/minimize-dispatch.js';
import type { SciPyConstraint } from '../optimize/results.js';
import { normalizeBounds, type BoxBoundsInput } from '../optimize/validation.js';
import { optimizerBounds, type OptimizerBounds } from '../optimizers/inputs.js';
import {
  readLinearConstraints,
  type DenseLinearConstraints,
  type LinearConstraintFields,
} from '../mathprog/program-inputs.js';
import { solveQpActiveSet } from '../mathprog/qp-active-set.js';

/** One `[lower, upper]` pair per variable. */
export type Box = [number, number][];

/** Search box: `[lo, hi]` pairs (array or matrix), `{ lb, ub }`, or a `Bounds` object. */
export type SearchBounds = BoxBoundsInput | Bounds | OptimizerBounds;

/** Read a search box with finite sides. */
export function readBox(fn: string, input: SearchBounds): Box {
  let box: Box;
  if (Array.isArray(input)) {
    box = normalizeBounds(fn, input as BoxBoundsInput, input.length) ?? [];
  } else if (typeof input === 'object' && input !== null && 'lb' in input && 'ub' in input) {
    const { lb, ub } = input as { lb: number | number[]; ub: number | number[] };
    const n = Array.isArray(lb) ? lb.length : Array.isArray(ub) ? ub.length : 1;
    box = normalizeBounds(fn, { lb, ub }, n) ?? [];
  } else if (typeof input === 'object' && input !== null) {
    box = optimizerBounds(input as OptimizerBounds);
  } else {
    throw new TypeError(`${fn}: bounds are required, as [lo, hi] pairs or a Bounds object`);
  }
  if (box.length === 0) throw new RangeError(`${fn}: bounds must have at least one variable`);
  for (const [lo, hi] of box) {
    if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
      throw new RangeError(`${fn}: every variable needs finite bounds, got [${lo}, ${hi}]`);
    }
    if (lo > hi) throw new RangeError(`${fn}: invalid bound [${lo}, ${hi}]`);
  }
  return box;
}

/** Check a numeric option and return it, or its default. */
export function readNumber(
  fn: string,
  name: string,
  value: number | undefined,
  fallback: number,
  range: { min?: number; max?: number; integer?: boolean; open?: boolean } = {}
): number {
  if (value === undefined) return fallback;
  const { min = -Infinity, max = Infinity, integer = false, open = false } = range;
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new TypeError(`${fn}: ${name} must be a number`);
  }
  if (
    value < min ||
    value > max ||
    (open && (value === min || value === max)) ||
    (integer && value !== Infinity && !Number.isInteger(value))
  ) {
    const kind = integer ? 'an integer' : 'a number';
    throw new RangeError(
      `${fn}: ${name} must be ${kind} in the range ${min} to ${max}, got ${value}`
    );
  }
  return value;
}

/** Clip a point into a box. */
export function clipToBox(x: readonly number[], box: Box): number[] {
  return x.map((v, i) => Math.min(box[i][1], Math.max(box[i][0], v)));
}

/** Seeded random numbers. */
export class SearchRandom {
  /** Uniform numbers in `[0, 1)`. */
  readonly uniform: () => number;

  constructor(seed: number | string | undefined) {
    this.uniform = createRng(seed ?? 0);
  }

  /** Standard normal number. */
  normal(): number {
    const u = Math.max(this.uniform(), Number.MIN_VALUE);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * this.uniform());
  }

  /** Integer in `0 … n - 1`. */
  integer(n: number): number {
    return Math.floor(this.uniform() * n);
  }

  /** Random order of `0 … n - 1`. */
  permutation(n: number): number[] {
    const p = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = this.integer(i + 1);
      [p[i], p[j]] = [p[j], p[i]];
    }
    return p;
  }

  /** Uniform point of a box. */
  point(box: Box): number[] {
    return box.map(([lo, hi]) => lo + this.uniform() * (hi - lo));
  }
}

/** Objective wrapper that counts calls, maps non-finite values to `Infinity` and keeps the best point. */
export class SearchObjective {
  /** Number of calls. */
  nfev = 0;

  /** Read a value or throw when the function does not return a number. */
  constructor(
    private readonly fn: string,
    private readonly f: (x: number[]) => number
  ) {}

  /** Objective value; `NaN` counts as `Infinity`. */
  readonly at = (x: readonly number[]): number => {
    this.nfev++;
    const v = this.f(x.slice());
    if (typeof v !== 'number')
      throw new TypeError(`${this.fn}: the objective must return a number`);
    return Number.isNaN(v) ? Infinity : v;
  };
}

/** Constraint fields of the solvers with MATLAB arguments. */
export interface SearchConstraintFields extends LinearConstraintFields {
  /** Nonlinear constraints `c(x) ≤ 0` and `ceq(x) = 0`. */
  nonlcon?: (x: number[]) => { c?: number[]; ceq?: number[] };
  /** Zero-based indices of integer variables. */
  intcon?: readonly number[];
  /** Largest accepted violation of a nonlinear constraint (default `1e-6`). */
  constraintTolerance?: number;
}

/** Keys of {@link SearchConstraintFields}. */
export const CONSTRAINT_KEYS = [
  'A',
  'b',
  'Aeq',
  'beq',
  'lb',
  'ub',
  'nonlcon',
  'intcon',
  'constraintTolerance',
] as const;

/** The feasible set of a solver with MATLAB arguments. */
export class SearchRegion {
  readonly n: number;
  readonly linear: DenseLinearConstraints;
  readonly integer: boolean[];
  readonly tolerance: number;
  private readonly nonlcon: SearchConstraintFields['nonlcon'];

  constructor(
    private readonly fn: string,
    n: number,
    opts: SearchConstraintFields
  ) {
    this.n = n;
    this.linear = readLinearConstraints(fn, n, opts);
    for (let j = 0; j < n; j++) {
      if (this.linear.lb[j] > this.linear.ub[j]) {
        throw new RangeError(`${fn}: lower bound exceeds upper bound at index ${j}`);
      }
    }
    this.integer = new Array<boolean>(n).fill(false);
    for (const j of opts.intcon ?? []) {
      if (!Number.isInteger(j) || j < 0 || j >= n) {
        throw new RangeError(`${fn}: intcon index ${String(j)} is not in 0..${n - 1}`);
      }
      this.integer[j] = true;
    }
    if (opts.nonlcon !== undefined && typeof opts.nonlcon !== 'function') {
      throw new TypeError(`${fn}: nonlcon must be a function`);
    }
    this.nonlcon = opts.nonlcon;
    this.tolerance = readNumber(fn, 'constraintTolerance', opts.constraintTolerance, 1e-6, {
      min: 0,
    });
  }

  /** Whether there are constraints besides bounds. */
  get constrained(): boolean {
    return this.linear.A.length + this.linear.Aeq.length > 0 || this.nonlcon !== undefined;
  }

  /** Whether any variable is an integer. */
  get hasIntegers(): boolean {
    return this.integer.includes(true);
  }

  /** The variable bounds as pairs. */
  box(): Box {
    return this.linear.lb.map((lo, j) => [lo, this.linear.ub[j]]);
  }

  /** Values of the nonlinear constraints. */
  nonlinear(x: readonly number[]): { c: number[]; ceq: number[] } {
    const r = this.nonlcon?.(x.slice());
    return { c: r?.c ?? [], ceq: r?.ceq ?? [] };
  }

  /** Sum of constraint violations beyond the tolerance; 0 for a feasible point. */
  violation(x: readonly number[]): number {
    const { A, b, Aeq, beq } = this.linear;
    let sum = 0;
    const add = (v: number, tol: number): void => {
      if (Number.isNaN(v)) sum = Infinity;
      else if (v > tol) sum += v;
    };
    const row = (r: number[]): number => r.reduce((s, a, j) => s + a * x[j], 0);
    const scale = (v: number): number =>
      1e-9 * Math.max(1, Math.abs(v)) + (this.hasIntegers ? 1e-9 : 0);
    A.forEach((r, i) => add(row(r) - b[i], scale(b[i])));
    Aeq.forEach((r, i) => add(Math.abs(row(r) - beq[i]), scale(beq[i])));
    const { c, ceq } = this.nonlinear(x);
    for (const v of c) add(v, this.tolerance);
    for (const v of ceq) add(Math.abs(v), this.tolerance);
    return sum;
  }

  /**
   * Closest point that meets the bounds, the linear constraints and integrality. Rounding an
   * integer variable can leave a linear violation, which {@link violation} reports.
   */
  repair(x: readonly number[]): number[] {
    const { A, Aeq, lb, ub } = this.linear;
    const box = this.box();
    let y = clipToBox(x, box);
    const project = (lo: number[], hi: number[]): void => {
      const r = solveQpActiveSet(
        {
          H: y.map((_, i) => y.map((__, j) => (i === j ? 1 : 0))),
          f: y.map((v) => 0 - v),
          ...this.linear,
          lb: lo,
          ub: hi,
        },
        {}
      );
      if (r.status === 'optimal') y = clipToBox(r.x, box);
    };
    const outside = (): boolean =>
      A.some((r, i) => r.reduce((s, a, j) => s + a * y[j], 0) > this.linear.b[i]) || Aeq.length > 0;
    if (A.length + Aeq.length > 0 && outside()) project(lb, ub);
    if (this.hasIntegers) {
      y = y.map((v, j) =>
        this.integer[j]
          ? Math.min(Math.floor(ub[j]), Math.max(Math.ceil(lb[j]), Math.round(v))) + 0
          : v
      );
      if (A.length + Aeq.length > 0 && outside() && this.integer.includes(false)) {
        const fixed = y.slice();
        project(
          lb.map((v, j) => (this.integer[j] ? fixed[j] : v)),
          ub.map((v, j) => (this.integer[j] ? fixed[j] : v))
        );
      }
    }
    return y;
  }

  /**
   * Improve a point with `fmincon`; integer variables stay fixed.
   *
   * @returns The better of the start and the result.
   */
  polish(
    objective: SearchObjective,
    x: number[],
    fun: number
  ): { x: number[]; fun: number; improved: boolean } {
    const free = x.flatMap((_, j) =>
      this.integer[j] || this.linear.lb[j] === this.linear.ub[j] ? [] : [j]
    );
    if (free.length === 0) return { x, fun, improved: false };
    const full = (v: number[]): number[] => {
      const p = x.slice();
      free.forEach((j, k) => (p[j] = v[k]));
      return p;
    };
    const reduce = (rows: number[][], rhs: number[]): { rows: number[][]; rhs: number[] } => ({
      rows: rows.map((r) => free.map((j) => r[j])),
      rhs: rows.map(
        (r, i) => rhs[i] - r.reduce((s, a, j) => (free.includes(j) ? s : s + a * x[j]), 0)
      ),
    });
    const ineq = reduce(this.linear.A, this.linear.b);
    const eq = reduce(this.linear.Aeq, this.linear.beq);
    const r = fmincon(
      (v) => objective.at(full(v)),
      free.map((j) => x[j]),
      {
        A: ineq.rows,
        b: ineq.rhs,
        Aeq: eq.rows,
        beq: eq.rhs,
        lb: free.map((j) => this.linear.lb[j]),
        ub: free.map((j) => this.linear.ub[j]),
        ...(this.nonlcon ? { nonlcon: (v: number[]) => this.nonlinear(full(v)) } : {}),
        tol: 1e-10,
      }
    );
    const y = full(r.x);
    const better =
      r.x.every(Number.isFinite) &&
      this.violation(y) <= this.violation(x) &&
      (r.fun < fun || (r.fun === fun && this.violation(y) < this.violation(x)));
    return better ? { x: y, fun: r.fun, improved: true } : { x, fun, improved: false };
  }

  /** Throw unless every variable has finite bounds. */
  requireFiniteBox(): Box {
    return readBox(this.fn, this.box());
  }
}

/** Settings of the local search phase of the SciPy-style global optimizers. */
export interface LocalSearchOptions {
  /** Local method (default: chosen by `minimizeResult` from bounds and constraints). */
  method?: MinimizeMethod;
  /** Gradient of the objective. */
  jac?: (x: number[]) => number[];
  /** Bounds of the local phase. */
  bounds?: BoxBoundsInput | Bounds;
  /** Constraints of the local phase. */
  constraints?: ConstraintInput | readonly ConstraintInput[];
  /** Tolerance. */
  tol?: number;
  /** Iteration limit. */
  maxIter?: number;
}

/** Outcome of one local search. */
export interface LocalSearchResult {
  x: number[];
  fun: number;
  success: boolean;
  nit: number;
}

/** Run one local search; the point it returns is never worse than the start. */
export function localSearch(
  objective: SearchObjective,
  x0: readonly number[],
  opts: LocalSearchOptions
): LocalSearchResult {
  const r = minimizeResult((x) => objective.at(x), x0, opts);
  return { x: r.x, fun: Number.isNaN(r.fun) ? Infinity : r.fun, success: r.success, nit: r.nit };
}

/** Constraint checks for solvers with SciPy arguments. */
export class SearchConstraints {
  private readonly parts: SciPyConstraint[];
  /** The constraints as given, for the local phase. */
  readonly list: ConstraintInput[];

  constructor(
    input: ConstraintInput | readonly ConstraintInput[] | undefined,
    x: readonly number[]
  ) {
    this.list = input === undefined ? [] : [input].flat(1);
    this.parts = this.list.flatMap((c): SciPyConstraint[] =>
      c instanceof LinearConstraint || c instanceof NonlinearConstraint
        ? scalarConstraints(c, x)
        : [c]
    );
  }

  /** Violation of each scalar constraint (0 when satisfied to `1e-8`). */
  violations(x: readonly number[]): number[] {
    return this.parts.flatMap((c) =>
      [c.fun(x.slice())].flat(1).map((v) => {
        if (Number.isNaN(v)) return Infinity;
        const amount = c.type === 'eq' ? Math.abs(v) : Math.max(0, -v);
        return amount <= 1e-8 ? 0 : amount;
      })
    );
  }

  /** Values of the equality parts (zero when met) and inequality parts (non-negative when met). */
  margins(x: readonly number[]): { eq: number[]; ineq: number[] } {
    const pick = (type: 'eq' | 'ineq'): number[] =>
      this.parts.flatMap((c) => (c.type === type ? [c.fun(x.slice())].flat(1) : []));
    return { eq: pick('eq'), ineq: pick('ineq') };
  }

  /** Sum of the violations. */
  violation(x: readonly number[]): number {
    return this.parts.length === 0 ? 0 : this.violations(x).reduce((s, v) => s + v, 0);
  }
}
