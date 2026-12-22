/**
 * Shared types and interfaces for the ODE, BVP, DDE, DAE, multistep,
 * sensitivity, and dynamical-systems solvers (#1634).
 *
 * @packageDocumentation
 */

import type { Complex } from '@danielsimonjr/mathts-core';

/** Supported integration method identifiers for `solveIvp`, `solveODE`, and `OdeSolver`. */
export type OdeMethod =
  | 'RK23'
  | 'RK45'
  | 'DOP853'
  | 'Radau'
  | 'BDF'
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
  | 'Bulstoer'
  | 'Rosenbrock'
  | 'RODAS';

/** Canonical internal method names after case/alias normalization. */
export type CanonicalOdeMethod =
  | 'RK23'
  | 'RK45'
  | 'DOP853'
  | 'RADAU'
  | 'BDF'
  | 'LSODA'
  | 'ADAMS'
  | 'TR'
  | 'TRBDF2'
  | 'RK78'
  | 'RK89'
  | 'BULSTOER'
  | 'ROSENBROCK'
  | 'RODAS';

/** Right-hand side function `dy/dt = f(t, y, ...args)` accepting scalar or vector return. */
export type OdeRhs = (t: number, y: number[], ...args: unknown[]) => number[] | number;

/** Vectorized RHS function `f(t, Y)` where `Y` has shape `[n][k]` (columns are states). */
export type VectorizedOdeRhs = (t: number, Y: number[][], ...args: unknown[]) => number[][];

/** Analytic Jacobian `J(t, y) = df/dy` returning an `n x n` matrix. */
export type OdeJacobianFn = (t: number, y: number[], ...args: unknown[]) => number[][];

/** Event function with optional scipy-style `terminal` and `direction` properties. */
export interface OdeEventFunction {
  (t: number, y: number[], ...args: unknown[]): number;
  terminal?: boolean | number;
  direction?: number;
}

/** Object specification for an ODE event (compatible with both SciPy and MATLAB `odeEvent`). */
export interface OdeEventSpec {
  /** Event function `g(t, y)` whose zero crossings are detected. */
  event: (t: number, y: number[], ...args: unknown[]) => number;
  /** Stop integration on first crossing (`true`), after `k` crossings, or never (`false`). */
  terminal?: boolean | number;
  /** Crossing direction: `+1` (ascending), `-1` (descending), or `0` (both). */
  direction?: number;
  /** MATLAB-style response mode: `'proceed'`, `'stop'`, or `'callback'`. */
  response?: 'proceed' | 'stop' | 'callback';
  /** Optional callback invoked when the event fires. */
  callback?: (t: number, y: number[]) => { stop?: boolean; yNew?: number[] } | void;
}

/** MATLAB-style options object accepted by `odeEvent(...)`. */
export interface OdeEventOptions {
  /** Event function `g(t, y)` (may return a single value or an array of event values). */
  EventFcn?: (t: number, y: number[]) => number | number[];
  /** Alias for `EventFcn`. */
  event?: (t: number, y: number[]) => number | number[];
  /** Direction filter: `'both' | 'ascending' | 'descending' | 0 | 1 | -1`. */
  Direction?: 'both' | 'ascending' | 'descending' | 0 | 1 | -1;
  /** Alias for `Direction`. */
  direction?: 'both' | 'ascending' | 'descending' | 0 | 1 | -1;
  /** Response mode: `'proceed' | 'stop' | 'callback'`. */
  Response?: 'proceed' | 'stop' | 'callback';
  /** Alias for `Response`. */
  response?: 'proceed' | 'stop' | 'callback';
  /** SciPy-style terminal flag or crossing count. */
  terminal?: boolean | number;
  /** Optional callback triggered on each event crossing. */
  CallbackFcn?: (t: number, y: number[]) => { stop?: boolean; yNew?: number[] } | void;
}

/** Single event or array of events accepted by IVP/DDE/DAE solvers. */
export type OdeEventsInput =
  OdeEventFunction | OdeEventSpec | Array<OdeEventFunction | OdeEventSpec>;

/** Normalized Jacobian descriptor produced by `odeJacobian(...)`. */
export interface OdeJacobianSpec {
  /** Analytic Jacobian function or constant `n x n` matrix. */
  jacobian?: OdeJacobianFn | number[][];
  /** Binary sparsity pattern matrix (`n x n`; nonzero entries indicate dependencies). */
  sparsityPattern?: number[][];
  /** Whether the RHS supports vectorized column evaluation `f(t, Y)`. */
  vectorized?: boolean;
}

/** Input options accepted by `odeJacobian(...)`. */
export interface OdeJacobianOptions {
  /** Analytic Jacobian function `(t, y) => number[][]` or constant matrix. */
  Jacobian?: OdeJacobianFn | number[][];
  /** Alias for `Jacobian`. */
  jacobian?: OdeJacobianFn | number[][];
  /** Binary sparsity pattern (`n x n`). */
  SparsityPattern?: number[][];
  /** Alias for `SparsityPattern`. */
  sparsityPattern?: number[][];
  /** Vectorized RHS flag. */
  Vectorized?: boolean;
  /** Alias for `Vectorized`. */
  vectorized?: boolean;
}

/** Mass matrix state-dependence classification. */
export type MassStateDependence = 'none' | 'weak' | 'strong';

/** Normalized mass matrix descriptor for `M(t, y) y' = f(t, y)`. */
export interface OdeMassMatrixSpec {
  /** Constant matrix `M` or callable `M(t)` / `M(t, y)`. */
  massMatrix: number[][] | ((t: number, y: number[]) => number[][]);
  /** Dependence of `M` on the state `y`. */
  stateDependence: MassStateDependence;
  /** Whether `M` is singular (differential-algebraic problem). */
  singular: 'yes' | 'no' | 'maybe';
  /** Whether `M` is constant (independent of `t` and `y`). */
  constant: boolean;
}

/** Input options accepted by `odeMassMatrix(...)`. */
export interface OdeMassMatrixOptions {
  /** Constant matrix `M` or function `(t, y) => M`. */
  MassMatrix?: number[][] | ((t: number, y: number[]) => number[][]);
  /** Alias for `MassMatrix`. */
  massMatrix?: number[][] | ((t: number, y: number[]) => number[][]);
  /** State dependence classification. */
  StateDependence?: MassStateDependence;
  /** Alias for `StateDependence`. */
  stateDependence?: MassStateDependence;
  /** Singularity indicator. */
  Singular?: 'yes' | 'no' | 'maybe' | boolean;
  /** Alias for `Singular`. */
  singular?: 'yes' | 'no' | 'maybe' | boolean;
}

/** Record captured by an evaluation monitor callback. */
export interface EvaluationMonitorRecord {
  /** Independent variable value `t`. */
  t: number;
  /** State vector `y` at `t`. */
  y: number[];
  /** Accepted step index (if applicable). */
  step?: number;
  /** Stage or event label. */
  stage?: string;
}

/** Callback invoked during solver execution to monitor accepted steps / evaluations. */
export type EvaluationMonitorFn = (
  t: number,
  y: number[],
  info?: { step?: number; stage?: string }
) => void;

/** Handle returned by `evaluationMonitor(...)` collecting trace records. */
export interface EvaluationMonitorHandle {
  /** Callback to pass as `evaluationMonitor` option to a solver. */
  callback: EvaluationMonitorFn;
  /** Recorded `(t, y)` trace entries. */
  records: EvaluationMonitorRecord[];
  /** Clears recorded entries. */
  clear: () => void;
}

/** Single-step continuous-extension interpolant over `[tOld, tNew]`. */
export interface StepInterpolant {
  /** Start time of the step. */
  readonly tOld: number;
  /** End time of the step. */
  readonly tNew: number;
  /** Evaluate the interpolated state `y(t)`. */
  eval(t: number): number[];
  /** Evaluate the interpolated first derivative `y'(t)`. */
  evalDerivative(t: number): number[];
}

/** Structural interface for piecewise dense-output solutions (used across ODE/BVP/DDE). */
export interface IvpSolutionLike {
  /** Breakpoint times `t_0, t_1, ..., t_m`. */
  readonly ts: readonly number[];
  /** Start of the interpolation interval. */
  readonly tMin: number;
  /** End of the interpolation interval. */
  readonly tMax: number;
  /** True when integration proceeded forward (`t_last >= t_0`). */
  readonly ascending: boolean;
  /** Evaluate the state vector at scalar `t`. */
  eval(t: number): number[];
  /** Evaluate the state vector at multiple points. */
  evalMany(ts: readonly number[]): number[][];
  /** Evaluate the derivative vector `y'(t)` at scalar `t`. */
  evalDerivative(t: number): number[];
}

/** Execution statistics recorded during an ODE integration. */
export interface OdeStats {
  /** Number of RHS function evaluations. */
  nfev: number;
  /** Number of Jacobian evaluations. */
  njev: number;
  /** Number of LU factorizations. */
  nlu: number;
  /** Number of accepted integration steps. */
  nsteps: number;
  /** Number of rejected step attempts. */
  nrejected: number;
  /** Method history per step (`1` = Adams, `2` = BDF) when using LSODA/AdamsBDF. */
  methodHistory?: number[];
}

/** Options accepted by `solveIvp` and named IVP solvers (`ode113`, `ode23t`, `ode23tb`, etc.). */
export interface SolveIvpOptions {
  /** Integration method (default `'RK45'`). */
  method?: OdeMethod;
  /** Explicit output times at which to evaluate the solution via dense output. */
  tEval?: number[];
  /** If `true`, attach a continuous dense-output interpolant as `sol`. */
  denseOutput?: boolean;
  /** Event function(s) or `odeEvent` specifications for zero-crossing detection. */
  events?: OdeEventsInput;
  /** Whether `fun` is vectorized for column-batch Jacobian evaluation. */
  vectorized?: boolean;
  /** Extra positional arguments forwarded to `fun`, `jac`, and `events`. */
  args?: unknown[];
  /** Relative tolerance (default `1e-3` in `solveIvp`). */
  rtol?: number;
  /** Absolute tolerance, scalar or per-component vector (default `1e-6` in `solveIvp`). */
  atol?: number | number[];
  /** Convenience tolerance alias setting `rtol = tol` and `atol = tol * 1e-3`. */
  tol?: number;
  /** Initial step size magnitude. */
  firstStep?: number;
  /** Maximum allowed step size magnitude (default `Infinity`). */
  maxStep?: number;
  /** Minimum allowed step size magnitude. */
  minStep?: number;
  /** Maximum number of accepted steps (default `100000`). */
  maxIter?: number;
  /** Analytic Jacobian function, constant matrix, or `odeJacobian` descriptor. */
  jac?: OdeJacobianFn | number[][] | OdeJacobianSpec;
  /** Binary sparsity pattern (`n x n`) for compressed finite-difference Jacobians. */
  jacSparsity?: number[][];
  /** Alias for `jacSparsity` (MATLAB naming). */
  jacPattern?: number[][];
  /** Mass matrix `M(t, y)` for solving `M(t, y) y' = f(t, y)`. */
  massMatrix?: number[][] | ((t: number, y: number[]) => number[][]) | OdeMassMatrixSpec;
  /** Optional step/evaluation monitor callback. */
  evaluationMonitor?: EvaluationMonitorFn;
}

/** Result returned by `solveIvp` and named IVP solvers. */
export interface SolveIvpResult {
  /** Output time points. */
  t: number[];
  /** Output states (`y[k]` is state vector of length `n` at `t[k]`). */
  y: number[][];
  /** Continuous dense-output solution when `denseOutput: true` (or when built by solver). */
  sol?: IvpSolutionLike;
  /** Event crossing times, one array per event function. */
  tEvents?: number[][];
  /** Event crossing states, one array per event function. */
  yEvents?: number[][][];
  /** Number of RHS evaluations. */
  nfev: number;
  /** Number of Jacobian evaluations. */
  njev: number;
  /** Number of LU factorizations. */
  nlu: number;
  /** Termination status: `0` reached `tEnd`, `1` terminal event, `-1` failed. */
  status: 0 | 1 | -1;
  /** Human-readable termination description. */
  message: string;
  /** True if integration succeeded (`status >= 0`). */
  success: boolean;
  /** Method name used. */
  method: string;
  /** Optional method history per step (LSODA: `1` = Adams, `2` = BDF). */
  methodHistory?: number[];
}

/** Options accepted by SciPy-compatible `odeint`. */
export interface OdeintOptions {
  /** Extra positional arguments forwarded to `func` and `Dfun`. */
  args?: unknown[];
  /** Analytic Jacobian function (`(y, t)` if `tfirst=false`, `(t, y)` if `tfirst=true`). */
  Dfun?:
    | ((y: number[], t: number, ...args: unknown[]) => number[][])
    | ((t: number, y: number[], ...args: unknown[]) => number[][]);
  /** If `true`, `func` takes `(t, y)` instead of SciPy's default `(y, t)` (default `false`). */
  tfirst?: boolean;
  /** If `true`, return `{ y, info }` instead of `y` alone (default `false`). */
  fullOutput?: boolean;
  /** Relative tolerance (default `1.49012e-8`, matching SciPy `odeint`). */
  rtol?: number;
  /** Absolute tolerance (default `1.49012e-8`, matching SciPy `odeint`). */
  atol?: number | number[];
  /** Initial step size hint. */
  h0?: number;
  /** Maximum step size magnitude. */
  hmax?: number;
  /** Minimum step size magnitude. */
  hmin?: number;
  /** Maximum number of accepted steps per output interval (default `100000`). */
  mxstep?: number;
}

/** Diagnostic dictionary returned by `odeint(..., { fullOutput: true })`. */
export interface OdeintInfo {
  /** Step sizes successfully used at each output interval. */
  hu: number[];
  /** Current times reached. */
  tcur: number[];
  /** Cumulative RHS function evaluations. */
  nfe: number;
  /** Cumulative Jacobian evaluations. */
  nje: number;
  /** Cumulative accepted steps. */
  nst: number;
  /** Method indicator per step (`1` = Adams, `2` = BDF). */
  mused: number[];
  /** Human-readable status message. */
  message: string;
  /** True when integration completed successfully. */
  success: boolean;
}

/** Return type of `odeint` when `fullOutput: true`. */
export interface OdeintFullResult {
  /** Solution trajectory of shape `[t.length][n]`. */
  y: number[][];
  /** Integration diagnostics. */
  info: OdeintInfo;
}

/** Options for MATLAB-style `ode({...})` problem object. */
export interface OdeObjectOptions {
  /** Right-hand side `f(t, y, p?)`. */
  ODEFcn: (t: number, y: number[], parameters?: unknown) => number[] | number;
  /** Initial time `t0` (default `0`). */
  InitialTime?: number;
  /** Initial state vector `y0`. */
  InitialValue: number[] | number;
  /** Optional parameter object/array forwarded to `ODEFcn`. */
  Parameters?: unknown;
  /** Solver name or `'auto'` for automatic stiffness-aware selection (default `'auto'`). */
  Solver?: 'auto' | OdeMethod;
  /** Relative tolerance (default `1e-3`). */
  RelativeTolerance?: number;
  /** Absolute tolerance (default `1e-6`). */
  AbsoluteTolerance?: number | number[];
  /** Analytic Jacobian function, matrix, or `odeJacobian` descriptor. */
  Jacobian?: OdeJacobianFn | number[][] | OdeJacobianSpec;
  /** Mass matrix or `odeMassMatrix` descriptor. */
  MassMatrix?: number[][] | ((t: number, y: number[]) => number[][]) | OdeMassMatrixSpec;
  /** Event definition(s). */
  EventDefinition?: OdeEventsInput;
  /** Optional evaluation monitor callback. */
  EvaluationMonitor?: EvaluationMonitorFn;
}

/** Complex state vector element accepted by `complexOde` and complex dynamical-systems functions. */
export type OdeComplexInput = Complex | { re: number; im: number } | number;

/** Initial mesh and guess structure produced by `bvpinit` and `bvpxtend`. */
export interface BvpInitGuess {
  /** Monotonic mesh nodes `x_0, ..., x_m`. */
  x: number[];
  /** Initial state estimates `y[k]` of length `n` at each mesh node `x[k]`. */
  y: number[][];
  /** Optional initial guesses for unknown parameters `p`. */
  parameters?: number[];
}

/** Options accepted by `bvp4c` and `bvp5c`. */
export interface BvpOptions {
  /** Relative residual tolerance (default `1e-3`). */
  relTol?: number;
  /** Absolute residual tolerance (default `1e-6`). */
  absTol?: number | number[];
  /** Convenience tolerance alias (sets `relTol`). */
  tol?: number;
  /** Maximum number of mesh nodes allowed during refinement (default `1000`). */
  maxNodes?: number;
  /** Maximum number of mesh refinement iterations (default `25`). */
  maxMeshIter?: number;
  /** Analytic ODE Jacobian `(x, y, p?) => { dfdy, dfdp? }` or `(x, y) => number[][]`. */
  fJac?: (
    x: number,
    y: number[],
    p: number[]
  ) => number[][] | { dfdy: number[][]; dfdp?: number[][] };
  /** Analytic BC Jacobian `(ya, yb, p?) => { dbcDya, dbcDyb, dbcDp? }`. */
  bcJac?: (
    ya: number[],
    yb: number[],
    p: number[]
  ) => { dbcDya: number[][]; dbcDyb: number[][]; dbcDp?: number[][] };
  /** Optional evaluation monitor callback. */
  evaluationMonitor?: EvaluationMonitorFn;
}

/** Solution returned by `bvp4c` and `bvp5c`. */
export interface BvpSolution {
  /** Final adapted mesh nodes. */
  x: number[];
  /** Solution values `y[k]` at each mesh node `x[k]`. */
  y: number[][];
  /** Solution derivatives `y'[k]` at each mesh node `x[k]`. */
  yp: number[][];
  /** Solved unknown parameter values (empty array if no unknown parameters). */
  parameters: number[];
  /** Maximum RMS collocation residual across mesh subintervals. */
  maxResidual: number;
  /** Per-subinterval RMS residuals. */
  rmsResiduals: number[];
  /** Number of mesh refinement iterations performed. */
  niter: number;
  /** Status: `0` converged, `1` exceeded `maxNodes`, `2` singular Jacobian / failed Newton. */
  status: 0 | 1 | 2;
  /** Human-readable termination message. */
  message: string;
  /** True if the BVP converged within tolerance. */
  success: boolean;
  /** Continuous C^1 collocation interpolant compatible with `deval` and `bvpxtend`. */
  sol: IvpSolutionLike;
  /** Solver name (`'bvp4c'` or `'bvp5c'`). */
  solver: 'bvp4c' | 'bvp5c';
}

/** Options for Mathcad-style `bvalfit` interior-matching shooting solver. */
export interface BvalfitOptions {
  /** Shooting convergence tolerance (default `1e-9`). */
  tol?: number;
  /** Maximum Newton iterations (default `50`). */
  maxIter?: number;
  /** IVP integration relative tolerance (default `1e-10`). */
  ivpRtol?: number;
  /** IVP integration absolute tolerance (default `1e-12`). */
  ivpAtol?: number;
  /** IVP integration method (default `'RK45'`). */
  method?: OdeMethod;
}

/** Result returned by `bvalfit`. */
export interface BvalfitResult {
  /** Converged left-boundary shooting parameters. */
  v1: number[];
  /** Converged right-boundary shooting parameters. */
  v2: number[];
  /** Combined parameter vector `[...v1, ...v2]`. */
  v: number[];
  /** Final matching score residual at `xf`. */
  residual: number[];
  /** Infinity norm of the final residual. */
  residualNorm: number;
  /** Whether shooting converged within `tol`. */
  converged: boolean;
  /** Number of Newton iterations used. */
  iterations: number;
  /** Left IVP solution from `x1` to `xf`. */
  solLeft: SolveIvpResult;
  /** Right IVP solution from `x2` to `xf`. */
  solRight: SolveIvpResult;
}

/** Descriptor produced by `odeDelay(...)` for constant, state-dependent, neutral, or distributed delays. */
export interface OdeDelaySpec {
  /** Delay kind. */
  type: 'constant' | 'state-dependent' | 'neutral' | 'distributed';
  /** Constant positive lags (for `type: 'constant'`). */
  lags?: number[];
  /** Delay time function `(t, y) => number[]` returning `d_k(t, y) <= t`. */
  delayFn?: (t: number, y: number[]) => number[];
  /** Derivative delay time function for neutral DDEs. */
  derivDelayFn?: (t: number, y: number[]) => number[];
  /** Integration bounds `[tauMin, tauMax]` for distributed delays. */
  distributedBounds?: [number, number];
  /** Kernel weight function `K(tau)` for distributed delays `int K(tau) y(t - tau) dtau`. */
  kernel?: (tau: number) => number;
  /** Number of Gauss-Legendre quadrature points for distributed delays (default `8`). */
  quadratureOrder?: number;
}

/** Options accepted by `ddesd` and `ddensd`. */
export interface DdeAdvancedOptions {
  /** Relative tolerance (default `1e-6`). */
  rtol?: number;
  /** Absolute tolerance (default `1e-9`). */
  atol?: number | number[];
  /** Convenience tolerance alias. */
  tol?: number;
  /** Initial step size. */
  firstStep?: number;
  /** Maximum step size. */
  maxStep?: number;
  /** Minimum step size. */
  minStep?: number;
  /** Maximum accepted steps (default `100000`). */
  maxIter?: number;
  /** Known discontinuity times `jumps` in `[t0, tf]` where steps must land exactly. */
  jumps?: number[];
  /** Explicit derivative of the history function for `t <= t0` (used by `ddensd`). */
  historyDeriv?: ((t: number) => number[] | number) | number | number[];
  /** Event specification(s). */
  events?: OdeEventsInput;
  /** Evaluation times `tEval`. */
  tEval?: number[];
  /** Evaluation monitor callback. */
  evaluationMonitor?: EvaluationMonitorFn;
}

/** Solution returned by `ddesd` and `ddensd`. */
export interface DdeAdvancedSolution {
  /** Accepted or evaluated output times. */
  t: number[];
  /** State vectors `y[k]` at each time `t[k]`. */
  y: number[][];
  /** Derivative vectors `y'[k]` at each time `t[k]`. */
  yp: number[][];
  /** Continuous C^1 Hermite interpolant compatible with `deval`. */
  sol: IvpSolutionLike;
  /** Convenience scalar/vector evaluator `yInterp(t)`. */
  yInterp: (t: number) => number[];
  /** Event crossing times (present when `events` was specified). */
  tEvents?: number[][];
  /** Event crossing states (present when `events` was specified). */
  yEvents?: number[][][];
  /** Integration statistics. */
  stats: OdeStats;
}

/** Options accepted by `decic` (consistent initial conditions for implicit DAEs). */
export interface DecicOptions {
  /** Relative tolerance (default `1e-6`). */
  rtol?: number;
  /** Absolute tolerance (default `1e-9`). */
  atol?: number;
  /** Maximum Newton iterations (default `50`). */
  maxIter?: number;
  /** Analytic Jacobians `(t, y, yp) => { dfdy, dfdyp }`. */
  jac?: (t: number, y: number[], yp: number[]) => { dfdy: number[][]; dfdyp: number[][] };
}

/** Result returned by `decic`. */
export interface DecicResult {
  /** Consistent initial state `y0`. */
  y0: number[];
  /** Consistent initial derivative `yp0`. */
  yp0: number[];
  /** Infinity norm of the residual `F(t0, y0, yp0)`. */
  residualNorm: number;
  /** True if `F(t0, y0, yp0) = 0` was satisfied within tolerance. */
  converged: boolean;
  /** Number of Newton iterations used. */
  iterations: number;
}

/** Options accepted by `ode15i` (fully implicit DAE solver `F(t, y, y') = 0`). */
export interface Ode15iOptions {
  /** Relative tolerance (default `1e-4`). */
  rtol?: number;
  /** Absolute tolerance (default `1e-7`). */
  atol?: number | number[];
  /** Convenience tolerance alias. */
  tol?: number;
  /** Initial step size. */
  firstStep?: number;
  /** Maximum step size. */
  maxStep?: number;
  /** Minimum step size. */
  minStep?: number;
  /** Maximum accepted steps (default `100000`). */
  maxIter?: number;
  /** Maximum BDF order from 1 to 5 (default `5`). */
  maxOrder?: 1 | 2 | 3 | 4 | 5;
  /** Analytic Jacobians `(t, y, yp) => { dfdy, dfdyp }`. */
  jac?: (t: number, y: number[], yp: number[]) => { dfdy: number[][]; dfdyp: number[][] };
  /** Event specification(s). */
  events?: OdeEventsInput;
  /** Explicit output evaluation times. */
  tEval?: number[];
  /** Optional evaluation monitor callback. */
  evaluationMonitor?: EvaluationMonitorFn;
}

/** Solution returned by `ode15i`. */
export interface Ode15iResult {
  /** Output time points. */
  t: number[];
  /** Solution state vectors `y[k]`. */
  y: number[][];
  /** Solution derivative vectors `y'[k]`. */
  yp: number[][];
  /** Continuous C^1 Hermite interpolant compatible with `deval`. */
  sol: IvpSolutionLike;
  /** Event crossing times (present when `events` was specified). */
  tEvents?: number[][];
  /** Event crossing states (present when `events` was specified). */
  yEvents?: number[][][];
  /** Solver statistics. */
  stats: OdeStats;
  /** Termination status (`0` reached `tf`, `1` terminal event). */
  status: 0 | 1;
  /** Human-readable status message. */
  message: string;
  /** True on successful integration. */
  success: boolean;
}

/** Options accepted by `odeSensitivity` (forward parameter sensitivity analysis). */
export interface OdeSensitivityOptions {
  /** Integration method for the augmented state + sensitivity system (default `'RK45'`). */
  method?: OdeMethod;
  /** Relative tolerance (default `1e-6`). */
  rtol?: number;
  /** Absolute tolerance (default `1e-9`). */
  atol?: number;
  /** Explicit output times. */
  tEval?: number[];
  /** Analytic state Jacobian `df/dy(t, y, p)`. */
  dfdy?: (t: number, y: number[], p: number[]) => number[][];
  /** Analytic parameter Jacobian `df/dp(t, y, p)`. */
  dfdp?: (t: number, y: number[], p: number[]) => number[][];
  /** Analytic initial condition sensitivity `dy0/dp(p)` (`n x m`). */
  dy0dp?: number[][] | ((p: number[]) => number[][]);
  /** Finite-difference step size for numerical Jacobians (default `1e-7`). */
  fdStep?: number;
}

/** Result returned by `odeSensitivity`. */
export interface OdeSensitivityResult {
  /** Output time points. */
  t: number[];
  /** State trajectory `y[k]` of length `n`. */
  y: number[][];
  /** Forward sensitivity matrices `sensitivity[k][i][j] = dy_i(t_k) / dp_j`. */
  sensitivity: number[][][];
  /** Nominal parameter vector used. */
  parameters: number[];
  /** Underlying `solveIvp` dense solution of the augmented system. */
  sol?: IvpSolutionLike;
}

/** Stability classification for a discrete-time fixed point. */
export type DiscreteStabilityClass = 'asymptotically-stable' | 'unstable' | 'non-hyperbolic';

/** Stability report returned by `dStabilityConditions`. */
export interface DiscreteStabilityResult {
  /** The fixed point analyzed. */
  point: number | number[];
  /** Residual `f(x*) - x*` infinity norm (zero at an exact fixed point). */
  residualNorm: number;
  /** Jacobian matrix `Df(x*)` (1x1 for scalar maps). */
  jacobian: number[][];
  /** Real and imaginary parts of Jacobian eigenvalues `{ re, im }`. */
  eigenvalues: Array<{ re: number; im: number }>;
  /** Spectral radius `max_i |lambda_i|`. */
  spectralRadius: number;
  /** True when `spectralRadius < 1 - tol` (linearly asymptotically stable). */
  stable: boolean;
  /** Stability classification. */
  classification: DiscreteStabilityClass;
  /** Largest Lyapunov exponent `log(spectralRadius)`. */
  maxLyapunovExponent: number;
}

/** Options accepted by `juliaSetPoints`. */
export interface JuliaPointsOptions {
  /** Number of boundary points to generate (default `1000`). */
  numPoints?: number;
  /** Number of warm-up inverse iterations discarded to land on the Julia set (default `50`). */
  burnIn?: number;
  /** Deterministic PRNG seed for branch selection (default `123456789`). */
  seed?: number;
  /** Output format: `'pairs'` (`[re, im][]`, default) or `'complex'` (`Complex[]`). */
  format?: 'pairs' | 'complex';
}

/** Options accepted by `fixedPointList`. */
export interface FixedPointListOptions<T> {
  /** Custom equality predicate `(prev, curr) => boolean`. */
  sameTest?: (prev: T, curr: T) => boolean;
  /** Numeric tolerance when comparing numbers or numeric arrays (default `1e-12`). */
  tol?: number;
}
