/**
 * Shared ODE solver option, forcing-function, and solution types.
 */

import type { MathNumericType, MathArray, Unit, BigNumber } from '../../shared/types.js';

/**
 * An event function `g(t, y)` whose zero crossings `solveODE` locates. May carry scipy-style
 * `terminal`/`direction` attributes directly on the function object.
 *
 * - `terminal`: `true` (stop at the first crossing), a positive integer (stop after that many
 *   crossings), or omitted/`false` (record every crossing, never stop).
 * - `direction`: `+1` (trigger only on `−`→`+` crossings), `−1` (only `+`→`−`), or `0`/omitted
 *   (either direction).
 *
 * The state `y` is passed in the same shape the forcing function receives it (a `number[]` — a
 * length-1 array for a scalar ODE).
 */
interface EventFunction {
  (t: number, y: number[]): number;
  terminal?: boolean | number;
  direction?: number;
}

/** Object form of an ODE event: the function plus its `terminal`/`direction` attributes. */
interface EventSpec {
  event: (t: number, y: number[]) => number;
  terminal?: boolean | number;
  direction?: number;
}

/** One event, or an array of events, accepted by the `events` option. */
type ODEEvents = EventFunction | EventSpec | Array<EventFunction | EventSpec>;

/** Structural dense-output interpolant interface attached when `denseOutput: true`. */
export interface DenseSolutionEvaluator {
  readonly ts: readonly number[];
  readonly tMin: number;
  readonly tMax: number;
  readonly ascending: boolean;
  eval(t: number): number[];
  evalMany(ts: readonly number[]): number[][];
  evalDerivative(t: number): number[];
}

/**
 * Callback invoked after each accepted ODE integration step (Mathematica `StepMonitor` semantics).
 */
export type StepMonitorCallback = (t: unknown, y: unknown, step: number) => void;

/**
 * Validated step-monitor option wrapper created by {@link StepMonitor}.
 */
export interface StepMonitorSpec {
  /** Discriminant tag identifying a step-monitor descriptor. */
  readonly kind: 'StepMonitor';
  /** Callback invoked on every accepted integration step. */
  readonly callback: StepMonitorCallback;
}

/**
 * Step record captured by a collecting {@link StepMonitor} instance.
 */
export interface StepMonitorEntry {
  /** Independent variable at the accepted step. */
  readonly t: unknown;
  /** State copy at the accepted step. */
  readonly y: unknown;
  /** 1-based index of the accepted step. */
  readonly step: number;
}

/**
 * Collecting step-monitor descriptor returned by `StepMonitor()` or `StepMonitor.collect()`.
 */
export interface StepMonitorRecorder extends StepMonitorSpec {
  /** Recorded accepted steps in chronological order. */
  readonly steps: StepMonitorEntry[];
  /** Clear all recorded entries. */
  clear: () => void;
}

/** Allowed precision value for {@link WorkingPrecision}. */
export type WorkingPrecisionValue = number | 'MachinePrecision';

/**
 * Validated working-precision option wrapper created by {@link WorkingPrecision}.
 */
export interface WorkingPrecisionSpec {
  /** Discriminant tag identifying a working-precision descriptor. */
  readonly kind: 'WorkingPrecision';
  /** Requested decimal precision (`'MachinePrecision'` or positive integer digits). */
  readonly precision: WorkingPrecisionValue;
}

/**
 * Options for ODE solver
 */
export interface ODEOptions {
  method?:
    | 'RK23'
    | 'RK45'
    | 'DOP853'
    | 'Rosenbrock'
    | 'RODAS'
    | 'BDF'
    | 'Radau'
    | 'Stiffb'
    | 'Stiffr'
    | 'LSODA'
    | 'Adams'
    | 'AdamsBDF'
    | 'TR'
    | 'TRBDF2'
    | 'ode23t'
    | 'ode23tb'
    | 'RK78'
    | 'ode78'
    | 'RK89'
    | 'ode89'
    | 'Bulstoer';
  /** Finite, strictly positive error tolerance. */
  tol?: number;
  /** Relative error tolerance (scipy `solve_ivp` parity). */
  rtol?: number;
  /** Absolute error tolerance, scalar or per-component vector (scipy `solve_ivp` parity). */
  atol?: number | number[];
  firstStep?: number | BigNumber | Unit;
  minStep?: number | BigNumber | Unit;
  maxStep?: number | BigNumber | Unit;
  minDelta?: number;
  maxDelta?: number;
  maxIter?: number;
  /** Explicit output evaluation times within `tspan` (scipy `t_eval` parity). */
  tEval?: number[];
  /** When `true`, attach a continuous dense-output interpolant as `sol` (scipy `dense_output` parity). */
  denseOutput?: boolean;
  /** When `true`, `func(t, Y)` accepts a 2D column-batched state array for Jacobian evaluation. */
  vectorized?: boolean;
  /**
   * Analytic Jacobian ∂fᵢ/∂yⱼ of the forcing function, used by the stiff methods (`Rosenbrock`,
   * `RODAS`, `BDF`, `Radau`, `Stiffb`, `Stiffr`, `LSODA`, `TR`, `TRBDF2`) in place of finite differences.
   * Must return an n×n matrix (n = state dimension). Ignored by explicit RK methods.
   */
  jac?:
    | ((t: number, y: number[]) => number[][])
    | number[][]
    | {
        jacobian?: ((t: number, y: number[]) => number[][]) | number[][];
        sparsityPattern?: number[][];
        vectorized?: boolean;
      };
  /** Binary sparsity pattern matrix (`n x n`) for compressed sparse finite-difference Jacobians. */
  jacSparsity?: number[][];
  /** Alias for `jacSparsity` (MATLAB naming). */
  jacPattern?: number[][];
  /** Mass matrix `M(t, y)` for solving `M(t, y) y' = f(t, y)`. */
  massMatrix?:
    | number[][]
    | ((t: number, y: number[]) => number[][])
    | {
        massMatrix: number[][] | ((t: number, y: number[]) => number[][]);
        stateDependence: 'none' | 'weak' | 'strong';
        singular: 'yes' | 'no' | 'maybe';
        constant: boolean;
      };
  /** Optional evaluation/step monitor callback (Mathematica `EvaluationMonitor` parity). */
  evaluationMonitor?: (t: number, y: number[], info?: { step?: number; stage?: string }) => void;
  /**
   * Event detection (scipy `solve_ivp`-style). One event function `g(t, y)` or an array of them;
   * `solveODE` locates each zero crossing between accepted steps and reports it in `tEvents`/
   * `yEvents`. A `terminal` event stops the integration at its crossing; `direction` filters the
   * crossing sign. Requires plain-number state (throws otherwise). See {@link EventFunction}.
   */
  events?: ODEEvents;
  /**
   * Callback invoked after each accepted integration step (Mathematica `StepMonitor` semantics),
   * or a descriptor created by {@link StepMonitor}.
   */
  stepMonitor?: StepMonitorCallback | StepMonitorSpec;
  /** Mathematica-style alias for {@link stepMonitor}. */
  StepMonitor?: StepMonitorCallback | StepMonitorSpec;
  /**
   * Working decimal precision (Mathematica `WorkingPrecision` semantics): `'MachinePrecision'`
   * (default IEEE-754 double) or a positive integer number of decimal digits (promotes RK23/RK45
   * numeric inputs onto the arbitrary-precision BigNumber path), or a descriptor created by
   * {@link WorkingPrecision}.
   */
  workingPrecision?: WorkingPrecisionValue | WorkingPrecisionSpec;
  /** Mathematica-style alias for {@link workingPrecision}. */
  WorkingPrecision?: WorkingPrecisionValue | WorkingPrecisionSpec;
}

/**
 * Solution result from ODE solver
 */
export interface SolveODESolution<T = unknown> {
  /** Times of the accepted steps (or `tEval` points), starting at `tspan[0]`. */
  t: T[];
  /** States: `y[i]` is the state vector (length of `y0`) at `t[i]`, so `y.length === t.length`. */
  y: T[];
  /** Continuous dense-output interpolant (present when `denseOutput: true`). */
  sol?: DenseSolutionEvaluator;
  /** Event crossing times, one array per event function (present only when `events` was given). */
  tEvents?: number[][];
  /** Event states, one array per event function, aligned with `tEvents`. */
  yEvents?: T[][];
}

/**
 * Forcing function type for ODE
 */
export type ForcingFunction = (
  t: MathNumericType,
  y: MathNumericType | MathArray
) => MathNumericType | MathArray;
