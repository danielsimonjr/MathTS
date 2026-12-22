/**
 * High-level ODE problem and solver objects: MATLAB `ODEResults` and `ode`
 * (with automatic stiffness-aware solver selection), SciPy stateful `OdeSolver`,
 * and SciPy `complexOde` (`complex_ode`) (#1634).
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { AdamsStepper } from './adams.js';
import { IvpSolution, makeHermiteInterpolant } from './dense-output.js';
import { BdfStepper } from './lsoda.js';
import {
  computeOdeJacobian,
  normalizeJacobianSpec,
  normalizeMassMatrix,
  resolveTolerances,
  selectInitialStep,
  validateY0,
  wrapOdeRhs,
} from './specs.js';
import { normalizeOdeMethod, odextend, solveIvp } from './solve-ivp.js';
import type {
  OdeComplexInput,
  IvpSolutionLike,
  OdeJacobianFn,
  OdeMethod,
  OdeObjectOptions,
  OdeRhs,
  OdeStats,
  SolveIvpOptions,
  SolveIvpResult,
  StepInterpolant,
} from './types.js';

// =============================================================================
// MATLAB ODEResults
// =============================================================================

/**
 * MATLAB-compatible `ODEResults` container wrapping an IVP solution.
 *
 * Exposes MATLAB property names (`Time`, `Solution`, `EventTime`, `EventSolution`,
 * `EventIndex`, `Solver`, `Status`, `Message`, `Stats`), lowercase aliases (`t`, `y`, `sol`),
 * dense evaluation (`evaluate`, `eval`, `evalDerivative`), and seamless `extend`.
 */
export class ODEResults {
  /** Output times (MATLAB `Time`). */
  public readonly Time: number[];
  /** Output states (MATLAB `Solution`, shape `[Time.length][n]`). */
  public readonly Solution: number[][];
  /** Flattened event times across all events (MATLAB `EventTime`). */
  public readonly EventTime: number[];
  /** Flattened event states aligned with `EventTime` (MATLAB `EventSolution`). */
  public readonly EventSolution: number[][];
  /** Event index (0-based) for each entry in `EventTime` (MATLAB `EventIndex`). */
  public readonly EventIndex: number[];
  /** Solver method used. */
  public readonly Solver: string;
  /** Termination status (`0` reached end, `1` terminal event, `-1` failed). */
  public readonly Status: 0 | 1 | -1;
  /** Termination message. */
  public readonly Message: string;
  /** Execution statistics. */
  public readonly Stats: OdeStats;
  /** Continuous dense-output solution (compatible with `deval`). */
  public readonly sol?: IvpSolutionLike;
  /** Underlying raw `SolveIvpResult`. */
  private readonly raw: SolveIvpResult;

  constructor(result: SolveIvpResult) {
    this.raw = result;
    this.Time = result.t.slice();
    this.Solution = result.y.map((r) => r.slice());
    this.Solver = result.method;
    this.Status = result.status;
    this.Message = result.message;
    this.sol = result.sol;
    this.Stats = {
      nfev: result.nfev,
      njev: result.njev,
      nlu: result.nlu,
      nsteps: Math.max(0, result.t.length - 1),
      nrejected: 0,
      methodHistory: result.methodHistory,
    };

    // Flatten SciPy-grouped tEvents/yEvents into MATLAB chronological EventTime/EventSolution/EventIndex
    const records: Array<{ t: number; y: number[]; idx: number }> = [];
    if (result.tEvents && result.yEvents) {
      for (let e = 0; e < result.tEvents.length; e++) {
        const ts = result.tEvents[e];
        const ys = result.yEvents[e];
        for (let k = 0; k < ts.length; k++) {
          records.push({ t: ts[k], y: ys[k].slice(), idx: e });
        }
      }
    }
    const dir = result.t.length >= 2 && result.t[result.t.length - 1] < result.t[0] ? -1 : 1;
    records.sort((a, b) => (dir >= 0 ? a.t - b.t : b.t - a.t));
    this.EventTime = records.map((r) => r.t);
    this.EventSolution = records.map((r) => r.y);
    this.EventIndex = records.map((r) => r.idx);
  }

  /** Alias for `Time`. */
  public get t(): number[] {
    return this.Time;
  }

  /** Alias for `Solution`. */
  public get y(): number[][] {
    return this.Solution;
  }

  /** Evaluate the continuous solution at scalar or array time(s). */
  public evaluate(tQuery: number): number[];
  public evaluate(tQuery: readonly number[]): number[][];
  public evaluate(tQuery: number | readonly number[]): number[] | number[][] {
    if (!this.sol) {
      throw new Error('ODEResults: dense output was not enabled for this solution');
    }
    return typeof tQuery === 'number' ? this.sol.eval(tQuery) : this.sol.evalMany(tQuery);
  }

  /** Alias for `evaluate` (single scalar query). */
  public eval(tQuery: number): number[] {
    return this.evaluate(tQuery);
  }

  /** Evaluate the first derivative `y'(t)` via the continuous interpolant. */
  public evalDerivative(tQuery: number): number[] {
    if (!this.sol) {
      throw new Error('ODEResults: dense output was not enabled for this solution');
    }
    return this.sol.evalDerivative(tQuery);
  }

  /** Extend this solution to a new final time `tfinal` using `odextend`. */
  public extend(
    odefun: OdeRhs,
    tfinal: number,
    initval?: number | readonly number[],
    options?: SolveIvpOptions
  ): ODEResults {
    return new ODEResults(odextend(this.raw, odefun, tfinal, initval, options));
  }
}

// =============================================================================
// SciPy Stateful OdeSolver
// =============================================================================

/** Options accepted by {@link OdeSolver}. */
export interface OdeSolverOptions {
  /** Integration method (default `'RK45'`). */
  method?: OdeMethod;
  /** Relative tolerance (default `1e-3`). */
  rtol?: number;
  /** Absolute tolerance (default `1e-6`). */
  atol?: number | number[];
  /** Initial step size magnitude. */
  firstStep?: number;
  /** Maximum step size magnitude (default `Infinity`). */
  maxStep?: number;
  /** Analytic Jacobian function or matrix (for stiff methods). */
  jac?: SolveIvpOptions['jac'];
  /** Extra positional arguments forwarded to `fun`. */
  args?: unknown[];
}

/**
 * SciPy-compatible stateful step-by-step `OdeSolver` class (`scipy.integrate.OdeSolver` parity).
 *
 * Advances an ODE integration one adaptive step at a time via {@link step}, exposes
 * per-step continuous interpolation via {@link denseOutput}, and tracks live state
 * (`t`, `y`, `tOld`, `stepSize`, `status`, `nfev`, `njev`, `nlu`).
 */
export class OdeSolver {
  /** State dimension. */
  public readonly n: number;
  /** Integration direction (`+1` forward, `-1` backward). */
  public readonly direction: 1 | -1;
  /** Target boundary time. */
  public readonly tBound: number;
  /** Method name. */
  public readonly method: string;
  /** Current time. */
  public t: number;
  /** Previous accepted time (`null` before first step). */
  public tOld: number | null = null;
  /** Current state vector. */
  public y: number[];
  /** Lifecycle status: `'running'`, `'finished'`, or `'failed'`. */
  public status: 'running' | 'finished' | 'failed' = 'running';
  /** Number of RHS evaluations. */
  public nfev = 0;
  /** Number of Jacobian evaluations. */
  public njev = 0;
  /** Number of LU factorizations. */
  public nlu = 0;

  private readonly f: (t: number, y: number[]) => number[];
  private readonly canonical: ReturnType<typeof normalizeOdeMethod>;
  private readonly rtol: number;
  private readonly atol: number[];
  private readonly maxStep: number;
  private readonly jacSpec: ReturnType<typeof normalizeJacobianSpec>;
  private hAbs: number;
  private fCurr: number[];
  private lastInterp: StepInterpolant | null = null;
  private bdfStepper: BdfStepper | null = null;
  private adamsStepper: AdamsStepper | null = null;

  constructor(
    fun: OdeRhs,
    t0: number,
    y0: number | readonly number[],
    tBound: number,
    options: OdeSolverOptions = {}
  ) {
    if (typeof fun !== 'function') throw new TypeError('OdeSolver: fun must be a function');
    if (typeof t0 !== 'number' || !Number.isFinite(t0)) {
      throw new RangeError('OdeSolver: t0 must be a finite number');
    }
    if (typeof tBound !== 'number' || !Number.isFinite(tBound)) {
      throw new RangeError('OdeSolver: tBound must be a finite number');
    }
    const y0Vec = validateY0('OdeSolver', y0);
    this.n = y0Vec.length;
    this.t = t0;
    this.y = y0Vec;
    this.tBound = tBound;
    this.direction = tBound >= t0 ? 1 : -1;
    this.canonical = normalizeOdeMethod(options.method);
    this.method = options.method ?? this.canonical;
    const tols = resolveTolerances(
      'OdeSolver',
      this.n,
      options.rtol,
      options.atol,
      undefined,
      1e-3,
      1e-6
    );
    this.rtol = tols.rtol;
    this.atol = tols.atol;
    this.maxStep = options.maxStep ?? Infinity;
    this.jacSpec = normalizeJacobianSpec(options.jac);
    this.f = wrapOdeRhs(fun, this.n, options.args ?? []);

    this.fCurr = this.f(this.t, this.y);
    this.nfev += 1;
    if (!this.fCurr.every(Number.isFinite)) {
      this.status = 'failed';
      throw new RangeError(`OdeSolver: derivative is not finite at t0=${t0}`);
    }

    if (t0 === tBound) {
      this.hAbs = 0;
      this.status = 'finished';
    } else if (options.firstStep !== undefined) {
      this.hAbs = Math.min(Math.abs(options.firstStep), Math.abs(tBound - t0), this.maxStep);
    } else {
      const orderGuess = this.canonical === 'DOP853' ? 8 : this.canonical === 'RK45' ? 4 : 2;
      const init = selectInitialStep(
        this.f,
        t0,
        this.y,
        this.fCurr,
        tBound,
        orderGuess,
        this.rtol,
        this.atol,
        this.maxStep
      );
      this.hAbs = init.hAbs;
      this.nfev += init.nfev;
    }

    if (this.canonical === 'BDF') {
      this.bdfStepper = new BdfStepper(t0, this.y, this.fCurr, this.hAbs, this.direction);
    } else if (this.canonical === 'ADAMS') {
      this.adamsStepper = new AdamsStepper(t0, this.y, this.fCurr, this.hAbs, this.direction);
    }
  }

  /** Size of the last accepted step (`null` before the first step). */
  public get stepSize(): number | null {
    return this.tOld === null ? null : Math.abs(this.t - this.tOld);
  }

  /**
   * Perform one adaptive integration step.
   *
   * @returns `null` if the step succeeded, or an error message string if the solver failed.
   */
  public step(): string | null {
    if (this.status !== 'running') {
      return `Attempt to step on a ${this.status} solver.`;
    }
    if (this.t === this.tBound) {
      this.status = 'finished';
      return null;
    }

    const minStep = 10 * Number.EPSILON * Math.max(Math.abs(this.t), Math.abs(this.tBound));
    const tPrev = this.t;
    const yPrev = this.y.slice();
    const fPrev = this.fCurr.slice();

    // Fast native steppers for BDF and Adams
    if (this.bdfStepper) {
      for (let tries = 0; tries < 50; tries++) {
        const res = this.bdfStepper.step(
          this.f,
          this.tBound,
          this.rtol,
          this.atol,
          this.maxStep,
          minStep,
          this.jacSpec,
          null,
          true
        );
        this.nfev += res.nfev;
        this.njev += res.njev;
        this.nlu += res.nlu;
        if (res.accepted) {
          this.tOld = tPrev;
          this.t = res.tNew;
          this.y = res.yNew;
          this.fCurr = res.fNew;
          this.hAbs = this.bdfStepper.hAbs;
          this.lastInterp =
            res.interp ?? makeHermiteInterpolant(tPrev, this.t, yPrev, this.y, fPrev, this.fCurr);
          if (this.direction * (this.t - this.tBound) >= 0) {
            this.t = this.tBound;
            this.status = 'finished';
          }
          return null;
        }
        if (this.bdfStepper.hAbs < minStep) {
          this.status = 'failed';
          return `Required step size is less than spacing between numbers at t=${this.t}.`;
        }
      }
      this.status = 'failed';
      return `BDF step failed to converge at t=${this.t}.`;
    }

    if (this.adamsStepper) {
      for (let tries = 0; tries < 50; tries++) {
        const res = this.adamsStepper.tryStep(
          this.f,
          this.tBound,
          this.rtol,
          this.atol,
          this.maxStep,
          minStep
        );
        this.nfev += res.nfev;
        if (res.accepted) {
          this.tOld = tPrev;
          this.t = res.tNew;
          this.y = res.yNew;
          this.fCurr = res.fNew;
          this.hAbs = this.adamsStepper.hAbs;
          this.lastInterp = makeHermiteInterpolant(tPrev, this.t, yPrev, this.y, fPrev, this.fCurr);
          if (this.direction * (this.t - this.tBound) >= 0) {
            this.t = this.tBound;
            this.status = 'finished';
          }
          return null;
        }
        if (this.adamsStepper.hAbs < minStep) {
          this.status = 'failed';
          return `Required step size is less than spacing between numbers at t=${this.t}.`;
        }
      }
      this.status = 'failed';
      return `Adams step failed to converge at t=${this.t}.`;
    }

    // General single-step advance using solveIvp on a single target slice of size hAbs
    const h = Math.min(this.hAbs, this.maxStep, Math.abs(this.tBound - this.t)) * this.direction;
    const tTarget = this.direction * (this.t + h - this.tBound) > 0 ? this.tBound : this.t + h;
    if (this.t + h === this.t && tTarget !== this.tBound) {
      this.status = 'failed';
      return `Step size underflow at t=${this.t}.`;
    }
    try {
      const sub = solveIvp(this.f, [this.t, tTarget], this.y, {
        method: this.method as OdeMethod,
        rtol: this.rtol,
        atol: this.atol,
        firstStep: Math.abs(tTarget - this.t),
        maxStep: this.maxStep,
        jac: this.jacSpec,
        denseOutput: true,
      });
      this.nfev += sub.nfev;
      this.njev += sub.njev;
      this.nlu += sub.nlu;
      this.tOld = tPrev;
      this.t = sub.t[sub.t.length - 1];
      this.y = sub.y[sub.y.length - 1].slice();
      this.fCurr = this.f(this.t, this.y);
      this.nfev += 1;
      const subIvp = sub.sol instanceof IvpSolution ? sub.sol : null;
      this.lastInterp =
        subIvp && subIvp.interpolants.length === 1
          ? subIvp.interpolants[0]
          : makeHermiteInterpolant(tPrev, this.t, yPrev, this.y, fPrev, this.fCurr);
      // Grow step gently if sub-call succeeded in a single step
      if (sub.t.length === 2) {
        this.hAbs = Math.min(this.maxStep, Math.abs(this.t - tPrev) * 1.5);
      } else {
        this.hAbs = Math.abs(sub.t[sub.t.length - 1] - sub.t[sub.t.length - 2]);
      }
      if (this.direction * (this.t - this.tBound) >= 0) {
        this.t = this.tBound;
        this.status = 'finished';
      }
      return null;
    } catch (err) {
      this.status = 'failed';
      return err instanceof Error ? err.message : String(err);
    }
  }

  /** Return the continuous interpolant covering the most recent accepted step `[tOld, t]`. */
  public denseOutput(): StepInterpolant {
    if (!this.lastInterp) {
      throw new Error(
        'OdeSolver: denseOutput() is only available after at least one accepted step'
      );
    }
    return this.lastInterp;
  }

  /** Step to `tBound` and collect the full trajectory and dense solution. */
  public solve(): SolveIvpResult {
    const ts: number[] = [this.t];
    const ys: number[][] = [this.y.slice()];
    const interps: StepInterpolant[] = [];
    while (this.status === 'running') {
      const msg = this.step();
      if (msg !== null) {
        return {
          t: ts,
          y: ys,
          nfev: this.nfev,
          njev: this.njev,
          nlu: this.nlu,
          status: -1,
          message: msg,
          success: false,
          method: this.method,
        };
      }
      ts.push(this.t);
      ys.push(this.y.slice());
      if (this.lastInterp) interps.push(this.lastInterp);
    }
    return {
      t: ts,
      y: ys,
      sol: new IvpSolution(ts, interps, ys[0]),
      nfev: this.nfev,
      njev: this.njev,
      nlu: this.nlu,
      status: 0,
      message: 'The solver successfully reached the end of the integration interval.',
      success: true,
      method: this.method,
    };
  }
}

// =============================================================================
// MATLAB `ode(...)` & SciPy `scipy.integrate.ode(...)` dual-mode object
// =============================================================================

/**
 * Automatic solver selection heuristic for MATLAB `ode({ Solver: 'auto', ... })`.
 *
 * Inspects mass matrix singularity, requested tolerances, and local stiffness
 * (estimated via Jacobian infinity-norm times span `‖J(t0, y0)‖_∞ · |tf - t0|`).
 */
function selectAutomaticMethod(
  f: (t: number, y: number[]) => number[],
  t0: number,
  tf: number,
  y0: readonly number[],
  rtol: number,
  hasMassMatrix: boolean,
  singularMass: boolean,
  jacSpec: ReturnType<typeof normalizeJacobianSpec>
): OdeMethod {
  if (singularMass) return 'BDF';
  if (hasMassMatrix) return 'TRBDF2';
  const span = Math.abs(tf - t0);
  if (span === 0) return 'RK45';
  const f0 = f(t0, y0.slice());
  if (!f0.every(Number.isFinite)) return 'BDF';
  const { J } = computeOdeJacobian(f, t0, y0, f0, jacSpec);
  let jInf = 0;
  for (let i = 0; i < J.length; i++) {
    let rowSum = 0;
    for (let j = 0; j < J[i].length; j++) rowSum += Math.abs(J[i][j]);
    if (rowSum > jInf) jInf = rowSum;
  }
  const stiffnessIndex = jInf * span;
  if (stiffnessIndex > 50) return 'BDF';
  if (stiffnessIndex > 10) return 'LSODA';
  if (rtol <= 1e-8) return 'DOP853';
  return 'RK45';
}

/** MATLAB-mode `ode` problem handle with automatic solver selection. */
export interface MatlabOdeProblem {
  /** Selected or configured solver (`'auto'` or explicit method). */
  Solver: 'auto' | OdeMethod;
  /** Most recently chosen concrete method (when `Solver === 'auto'`). */
  SelectedSolver: OdeMethod | null;
  /** Initial time. */
  InitialTime: number;
  /** Initial state vector. */
  InitialValue: number[];
  /** Relative tolerance. */
  RelativeTolerance: number;
  /** Absolute tolerance. */
  AbsoluteTolerance: number | number[];
  /** Solve on `[t0, tf]` (or `[InitialTime, tEnd]` when a single number is passed). */
  solve(tStartOrEnd: number, tEnd?: number): ODEResults;
}

/** SciPy-mode `ode(f, jac?)` stateful integrator handle. */
export interface ScipyOdeIntegrator {
  /** Current time `t`. */
  readonly t: number;
  /** Current state `y`. */
  readonly y: number[];
  /** Select backend integrator (`'dopri5'`, `'dop853'`, `'vode'`, `'lsoda'`, `'bdf'`, `'adams'`, `'radau'`, `'rk45'`, `'rk23'`). */
  setIntegrator(
    name: string,
    params?: {
      method?: string;
      rtol?: number;
      atol?: number | number[];
      firstStep?: number;
      maxStep?: number;
      nsteps?: number;
    }
  ): ScipyOdeIntegrator;
  /** Set initial state `y0` and initial time `t0` (default `0`). */
  setInitialValue(y: number | readonly number[], t?: number): ScipyOdeIntegrator;
  /** Set extra positional arguments passed to `f`. */
  setFParams(...args: unknown[]): ScipyOdeIntegrator;
  /** Set extra positional arguments passed to `jac`. */
  setJacParams(...args: unknown[]): ScipyOdeIntegrator;
  /** Integrate from current `t` to `t1` and return `y(t1)`. */
  integrate(t1: number): number[];
  /** True if the last `integrate()` call succeeded. */
  successful(): boolean;
}

/** Map SciPy `ode.set_integrator` names to MathTS {@link OdeMethod}. */
function mapScipyIntegratorName(name: string, methodParam?: string): OdeMethod {
  const key = name.toLowerCase();
  if (key === 'dopri5' || key === 'rk45') return 'RK45';
  if (key === 'rk23' || key === 'bogacki_shampine') return 'RK23';
  if (key === 'dop853') return 'DOP853';
  if (key === 'lsoda') return 'LSODA';
  if (key === 'radau') return 'Radau';
  if (key === 'bdf') return 'BDF';
  if (key === 'adams') return 'Adams';
  if (key === 'vode' || key === 'zvode') {
    const m = (methodParam ?? 'adams').toLowerCase();
    return m === 'bdf' ? 'BDF' : 'Adams';
  }
  throw new RangeError(
    `ode.setIntegrator: unknown integrator "${name}". Supported: dopri5, dop853, vode, lsoda, bdf, adams, radau, rk45, rk23.`
  );
}

/**
 * Dual-mode MATLAB `ode({...})` / SciPy `scipy.integrate.ode(f, jac?)` constructor.
 *
 * - Pass a MATLAB options object `{ ODEFcn, InitialTime, InitialValue, Solver: 'auto', ... }`
 *   to obtain a {@link MatlabOdeProblem} with automatic stiffness-aware solver selection
 *   whose `.solve(t0, tf)` returns an {@link ODEResults} object.
 * - Pass a function `(f, jac?)` to obtain a SciPy-style stateful {@link ScipyOdeIntegrator}
 *   supporting `.setIntegrator(...).setInitialValue(y0, t0).integrate(t1)`.
 */
export function ode(spec: OdeObjectOptions): MatlabOdeProblem;
export function ode(fun: OdeRhs, jac?: OdeJacobianFn): ScipyOdeIntegrator;
export function ode(
  specOrFun: OdeObjectOptions | OdeRhs,
  jac?: OdeJacobianFn
): MatlabOdeProblem | ScipyOdeIntegrator {
  if (typeof specOrFun === 'function') {
    let curT = 0;
    let curY: number[] = [];
    let method: OdeMethod = 'RK45';
    let rtol = 1e-6;
    let atol: number | number[] = 1e-12;
    let firstStep: number | undefined;
    let maxStep: number | undefined;
    let maxIter: number | undefined;
    let fParams: unknown[] = [];
    let jacParams: unknown[] = [];
    let ok = true;

    const integrator: ScipyOdeIntegrator = {
      get t(): number {
        return curT;
      },
      get y(): number[] {
        return curY.slice();
      },
      setIntegrator(name, params = {}) {
        method = mapScipyIntegratorName(name, params.method);
        if (params.rtol !== undefined) rtol = params.rtol;
        if (params.atol !== undefined) atol = params.atol;
        if (params.firstStep !== undefined) firstStep = params.firstStep;
        if (params.maxStep !== undefined) maxStep = params.maxStep;
        if (params.nsteps !== undefined) maxIter = params.nsteps;
        return integrator;
      },
      setInitialValue(y0, t0 = 0) {
        curY = validateY0('ode.setInitialValue', y0);
        if (typeof t0 !== 'number' || !Number.isFinite(t0)) {
          throw new RangeError('ode.setInitialValue: t must be a finite number');
        }
        curT = t0;
        ok = true;
        return integrator;
      },
      setFParams(...args) {
        fParams = args;
        return integrator;
      },
      setJacParams(...args) {
        jacParams = args;
        return integrator;
      },
      integrate(t1: number): number[] {
        if (curY.length === 0) {
          throw new Error('ode.integrate: call setInitialValue(y0, t0) before integrate(t1)');
        }
        if (typeof t1 !== 'number' || !Number.isFinite(t1)) {
          throw new RangeError('ode.integrate: t1 must be a finite number');
        }
        try {
          const res = solveIvp(
            (ti: number, yi: number[]) => specOrFun(ti, yi, ...fParams),
            [curT, t1],
            curY,
            {
              method,
              rtol,
              atol,
              firstStep,
              maxStep,
              maxIter,
              jac: jac ? (ti, yi) => jac(ti, yi, ...jacParams) : undefined,
            }
          );
          curT = res.t[res.t.length - 1];
          curY = res.y[res.y.length - 1].slice();
          ok = res.success;
          return curY.slice();
        } catch {
          ok = false;
          return curY.slice();
        }
      },
      successful(): boolean {
        return ok;
      },
    };
    return integrator;
  }

  if (!specOrFun || typeof specOrFun !== 'object' || typeof specOrFun.ODEFcn !== 'function') {
    throw new TypeError('ode: expected an ODE function or an OdeObjectOptions object with ODEFcn');
  }
  const y0Vec = validateY0('ode', specOrFun.InitialValue);
  const t0Init = specOrFun.InitialTime ?? 0;
  if (typeof t0Init !== 'number' || !Number.isFinite(t0Init)) {
    throw new RangeError('ode: InitialTime must be a finite number');
  }
  const problem: MatlabOdeProblem = {
    Solver: specOrFun.Solver ?? 'auto',
    SelectedSolver: null,
    InitialTime: t0Init,
    InitialValue: y0Vec,
    RelativeTolerance: specOrFun.RelativeTolerance ?? 1e-3,
    AbsoluteTolerance: specOrFun.AbsoluteTolerance ?? 1e-6,
    solve(tStartOrEnd: number, tEnd?: number): ODEResults {
      const t0 = tEnd === undefined ? problem.InitialTime : tStartOrEnd;
      const tf = tEnd === undefined ? tStartOrEnd : tEnd;
      const fWrapped: OdeRhs =
        specOrFun.Parameters !== undefined
          ? (ti, yi) => specOrFun.ODEFcn(ti, yi, specOrFun.Parameters)
          : (ti, yi) => specOrFun.ODEFcn(ti, yi);
      const jacSpec = normalizeJacobianSpec(specOrFun.Jacobian);
      const massSpec = normalizeMassMatrix(specOrFun.MassMatrix);
      const chosen: OdeMethod =
        problem.Solver === 'auto'
          ? selectAutomaticMethod(
              wrapOdeRhs(fWrapped, problem.InitialValue.length),
              t0,
              tf,
              problem.InitialValue,
              problem.RelativeTolerance,
              massSpec !== null,
              massSpec?.singular === 'yes',
              jacSpec
            )
          : problem.Solver;
      problem.SelectedSolver = chosen;
      const res = solveIvp(fWrapped, [t0, tf], problem.InitialValue, {
        method: chosen,
        rtol: problem.RelativeTolerance,
        atol: problem.AbsoluteTolerance,
        jac: specOrFun.Jacobian,
        massMatrix: specOrFun.MassMatrix,
        events: specOrFun.EventDefinition,
        evaluationMonitor: specOrFun.EvaluationMonitor,
        denseOutput: true,
      });
      return new ODEResults(res);
    },
  };
  return problem;
}

// =============================================================================
// SciPy complex_ode -> complexOde
// =============================================================================

/** Convert any Complex-like value to a `{ re, im }` pair. */
function toComplexPair(v: OdeComplexInput): { re: number; im: number } {
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new RangeError('complexOde: state components must be finite');
    return { re: v, im: 0 };
  }
  if (v && typeof v === 'object' && typeof v.re === 'number' && typeof v.im === 'number') {
    if (!Number.isFinite(v.re) || !Number.isFinite(v.im)) {
      throw new RangeError('complexOde: complex state components must be finite');
    }
    return { re: v.re, im: v.im };
  }
  throw new TypeError('complexOde: state entries must be numbers or Complex objects { re, im }');
}

/** Pack `Complex[]` of length `n` into a real `number[]` of length `2n` (`[re_0, im_0, ...]`). */
function packComplex(zs: readonly OdeComplexInput[]): number[] {
  const out = new Array<number>(2 * zs.length);
  for (let i = 0; i < zs.length; i++) {
    const p = toComplexPair(zs[i]);
    out[2 * i] = p.re;
    out[2 * i + 1] = p.im;
  }
  return out;
}

/** Unpack real `number[]` of length `2n` into `Complex[]` of length `n`. */
function unpackComplex(r: readonly number[]): Complex[] {
  const n = r.length / 2;
  const out = new Array<Complex>(n);
  for (let i = 0; i < n; i++) {
    out[i] = new Complex(r[2 * i], r[2 * i + 1]);
  }
  return out;
}

/** Stateful complex ODE integrator returned by {@link complexOde}. */
export interface ComplexOdeIntegrator {
  /** Current time `t`. */
  readonly t: number;
  /** Current complex state `z` as `Complex[]`. */
  readonly y: Complex[];
  /** Choose underlying solver method and tolerances. */
  setIntegrator(
    name: string,
    params?: {
      method?: string;
      rtol?: number;
      atol?: number;
      firstStep?: number;
      maxStep?: number;
      nsteps?: number;
    }
  ): ComplexOdeIntegrator;
  /** Set initial complex state `z0` and initial time `t0` (default `0`). */
  setInitialValue(
    z0: OdeComplexInput | readonly OdeComplexInput[],
    t0?: number
  ): ComplexOdeIntegrator;
  /** Set extra parameters forwarded to `f`. */
  setFParams(...args: unknown[]): ComplexOdeIntegrator;
  /** Advance from current `t` to `t1`, returning the new `Complex[]` state. */
  integrate(t1: number): Complex[];
  /** True if the last integration step succeeded. */
  successful(): boolean;
  /** Convenience full-trajectory solve on `[t0, tf]`. */
  solve(
    tSpan: readonly number[],
    z0?: OdeComplexInput | readonly OdeComplexInput[],
    options?: { method?: OdeMethod; rtol?: number; atol?: number; tEval?: number[] }
  ): { t: number[]; y: Complex[][]; success: boolean; nfev: number };
}

/**
 * Complex-valued ODE integrator (`scipy.integrate.complex_ode` parity).
 *
 * Integrates `dz/dt = f(t, z)` for complex state vectors `z` by splitting real and
 * imaginary parts into a `2n`-dimensional real system, allowing any real explicit or
 * stiff solver (`RK45`, `DOP853`, `BDF`, `Radau`, `LSODA`, `Adams`) to integrate complex ODEs.
 *
 * @param fun - Complex RHS `(t, z: Complex[], ...args) => Complex[] | Complex`.
 * @returns Stateful {@link ComplexOdeIntegrator} supporting both SciPy's `.setIntegrator()/.setInitialValue()/.integrate()`
 *          API and direct `.solve(tSpan, z0, opts?)`.
 */
export function complexOde(
  fun: (t: number, z: Complex[], ...args: unknown[]) => OdeComplexInput[] | OdeComplexInput
): ComplexOdeIntegrator {
  if (typeof fun !== 'function') {
    throw new TypeError('complexOde: fun must be a function');
  }

  let curT = 0;
  let curReal: number[] = [];
  let method: OdeMethod = 'RK45';
  let rtol = 1e-6;
  let atol = 1e-12;
  let firstStep: number | undefined;
  let maxStep: number | undefined;
  let maxIter: number | undefined;
  let fParams: unknown[] = [];
  let ok = true;

  const makeRealRhs = (dim: number): OdeRhs => {
    return (t: number, rState: number[]): number[] => {
      const zIn = unpackComplex(rState);
      const raw = fun(t, zIn, ...fParams);
      const zOut = Array.isArray(raw) ? raw : [raw];
      if (zOut.length !== dim) {
        throw new RangeError(`complexOde: RHS returned length ${zOut.length}, expected ${dim}`);
      }
      return packComplex(zOut);
    };
  };

  const handle: ComplexOdeIntegrator = {
    get t(): number {
      return curT;
    },
    get y(): Complex[] {
      return unpackComplex(curReal);
    },
    setIntegrator(name, params = {}) {
      method = mapScipyIntegratorName(name, params.method);
      if (params.rtol !== undefined) rtol = params.rtol;
      if (params.atol !== undefined) atol = params.atol;
      if (params.firstStep !== undefined) firstStep = params.firstStep;
      if (params.maxStep !== undefined) maxStep = params.maxStep;
      if (params.nsteps !== undefined) maxIter = params.nsteps;
      return handle;
    },
    setInitialValue(z0, t0 = 0) {
      const arr = Array.isArray(z0) ? z0 : [z0];
      if (arr.length === 0) throw new RangeError('complexOde: z0 must be non-empty');
      curReal = packComplex(arr);
      if (typeof t0 !== 'number' || !Number.isFinite(t0)) {
        throw new RangeError('complexOde: t0 must be a finite number');
      }
      curT = t0;
      ok = true;
      return handle;
    },
    setFParams(...args) {
      fParams = args;
      return handle;
    },
    integrate(t1: number): Complex[] {
      if (curReal.length === 0) {
        throw new Error('complexOde.integrate: call setInitialValue(z0, t0) first');
      }
      if (typeof t1 !== 'number' || !Number.isFinite(t1)) {
        throw new RangeError('complexOde.integrate: t1 must be a finite number');
      }
      try {
        const res = solveIvp(makeRealRhs(curReal.length / 2), [curT, t1], curReal, {
          method,
          rtol,
          atol,
          firstStep,
          maxStep,
          maxIter,
        });
        curT = res.t[res.t.length - 1];
        curReal = res.y[res.y.length - 1].slice();
        ok = res.success;
        return unpackComplex(curReal);
      } catch {
        ok = false;
        return unpackComplex(curReal);
      }
    },
    successful(): boolean {
      return ok;
    },
    solve(tSpan, z0, opts = {}) {
      const zInit =
        z0 !== undefined
          ? packComplex(Array.isArray(z0) ? z0 : [z0])
          : curReal.length > 0
            ? curReal.slice()
            : (() => {
                throw new Error('complexOde.solve: provide z0 or call setInitialValue first');
              })();
      const res = solveIvp(makeRealRhs(zInit.length / 2), tSpan, zInit, {
        method: opts.method ?? method,
        rtol: opts.rtol ?? rtol,
        atol: opts.atol ?? atol,
        tEval: opts.tEval,
      });
      return {
        t: res.t,
        y: res.y.map(unpackComplex),
        success: res.success,
        nfev: res.nfev,
      };
    },
  };

  return handle;
}
