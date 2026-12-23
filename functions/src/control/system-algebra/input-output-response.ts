/**
 * Simulation of any system model, linear or not, with callback or sampled inputs, and the
 * finite input-output model `DiscreteInputOutputModel`.
 *
 * @packageDocumentation
 */

import { solveIvp } from '../../numeric/ode-1634/solve-ivp.js';
import { toFiniteVector } from '../linalg-helpers.js';
import { type LtiModelInput, toLtiModel } from '../models.js';
import type { ControlVectorInput } from '../types.js';
import { DelayStateSpaceModel, toDelayModel } from '../model-data/delays.js';
import { DescriptorStateSpaceModel } from '../model-data/descriptor.js';

/** Input signals: one function per system or per input, or samples at the response times. */
export type ResponseInput =
  | ((t: number) => number | readonly number[])
  | readonly ((t: number) => number)[]
  | readonly number[]
  | readonly (readonly number[])[];

/** A system given by its state equations; nonlinear models implement this interface. */
export interface SimulatableSystem {
  /** Sample period (0 for continuous time). */
  readonly dt: number;
  /** Number of states. */
  readonly states: number;
  /** Number of inputs. */
  readonly inputs: number;
  /** Number of outputs. */
  readonly outputs: number;
  /** `x'` (or the next state in discrete time). */
  dynamics(x: readonly number[], u: readonly number[], t: number): number[];
  /** Output vector. */
  output(x: readonly number[], u: readonly number[], t: number): number[];
  /** Initial state used when none is given. */
  readonly initialState?: readonly number[];
}

/** Options of {@link inputOutputResponse}. */
export interface InputOutputResponseOptions {
  /** Initial state (default: the operating point of a nonlinear model, else 0). */
  x0?: ControlVectorInput;
  /** Relative tolerance of the integrator (default `1e-9`). */
  rtol?: number;
  /** Absolute tolerance of the integrator (default `1e-11`). */
  atol?: number;
}

/** Result of {@link inputOutputResponse}. */
export interface InputOutputResponseResult {
  /** Time points. */
  t: number[];
  /** Outputs: `y[k]` is the output vector at `t[k]`. */
  y: number[][];
  /** States: `x[k]` is the state vector at `t[k]`. */
  x: number[][];
  /** Inputs at `t[k]`. */
  u: number[][];
}

/** Output of one step of a {@link DiscreteInputOutputModel}: a function of present and past inputs. */
export type InputOutputStep = (
  u: readonly number[],
  past: readonly (readonly number[])[]
) => number | readonly number[];

/**
 * Finite discrete-time model given by one output function per step; create it with
 * {@link discreteInputOutputModel}.
 */
export class DiscreteInputOutputModel {
  /** Number of steps for which the model is defined. */
  readonly length: number;

  /** See {@link discreteInputOutputModel}. */
  constructor(
    private readonly steps: readonly InputOutputStep[],
    /** Number of inputs. */
    readonly inputs: number,
    /** Sample period. */
    readonly dt: number
  ) {
    if (!Array.isArray(steps) || steps.length === 0 || steps.some((s) => typeof s !== 'function')) {
      throw new TypeError('discreteInputOutputModel: expected a non-empty array of step functions');
    }
    if (!Number.isInteger(inputs) || inputs < 1) {
      throw new RangeError(
        `discreteInputOutputModel: the number of inputs must be a positive integer, got ${String(inputs)}`
      );
    }
    if (typeof dt !== 'number' || !Number.isFinite(dt) || dt <= 0) {
      throw new RangeError(
        `discreteInputOutputModel: dt must be finite and positive, got ${String(dt)}`
      );
    }
    this.length = steps.length;
  }

  /**
   * Outputs of every step for an input sequence.
   *
   * @param u - Inputs per step (numbers for a single input), at most `length` steps
   * @returns One output vector per input sample
   */
  respond(u: readonly number[] | readonly (readonly number[])[]): number[][] {
    const name = 'discreteInputOutputModel';
    const us = u.map((v) => toFiniteVector(typeof v === 'number' ? [v] : v, name));
    if (us.length > this.length) {
      throw new RangeError(`${name}: the model has ${this.length} steps, the input ${us.length}`);
    }
    return us.map((now, k) => {
      if (now.length !== this.inputs) {
        throw new RangeError(`${name}: expected ${this.inputs} input value(s), got ${now.length}`);
      }
      const y = this.steps[k](now, us.slice(0, k));
      return toFiniteVector(typeof y === 'number' ? [y] : y, name);
    });
  }
}

/**
 * Discrete-time model with one output function per step (Mathematica
 * `DiscreteInputOutputModel`).
 *
 * Step `k` maps the present input `u[k]` and the past inputs `u[0..k-1]` to the output
 * `y[k]`; the model is defined for as many steps as there are functions. Use
 * {@link inputOutputResponse} or `.respond(u)` to simulate it.
 *
 * @param steps - Output functions `(u, past) => y`
 * @param options - `{ inputs, dt }`: number of inputs and sample period (both default 1)
 * @returns Model
 *
 * @example
 * discreteInputOutputModel([(u) => u[0], (u, past) => u[0] + past[0][0]]).respond([1, 2]);
 * // => [[1], [3]]
 */
export function discreteInputOutputModel(
  steps: readonly InputOutputStep[],
  options: { inputs?: number; dt?: number } = {}
): DiscreteInputOutputModel {
  return new DiscreteInputOutputModel(steps, options.inputs ?? 1, options.dt ?? 1);
}

/** Whether a value implements {@link SimulatableSystem}. */
export function isSimulatableSystem(value: unknown): value is SimulatableSystem {
  const v = value as Partial<SimulatableSystem> | null;
  return (
    typeof v === 'object' &&
    v !== null &&
    typeof v.dynamics === 'function' &&
    typeof v.output === 'function' &&
    typeof v.dt === 'number'
  );
}

/** Turn any input specification into a function of time; samples are interpolated linearly, or held in discrete time. */
function inputSignal(
  u: ResponseInput,
  inputs: number,
  ts: readonly number[],
  dt: number,
  name: string
): (t: number) => number[] {
  const check = (v: number | readonly number[]): number[] => {
    const row = typeof v === 'number' ? [v] : [...v];
    if (row.length !== inputs) {
      throw new RangeError(`${name}: expected ${inputs} input value(s), got ${row.length}`);
    }
    if (row.some((e) => typeof e !== 'number' || !Number.isFinite(e))) {
      throw new RangeError(`${name}: the input must be finite`);
    }
    return row;
  };
  if (typeof u === 'function') return (t) => check(u(t));
  if (!Array.isArray(u)) throw new TypeError(`${name}: the input must be a function or an array`);
  if (u.length > 0 && u.every((f) => typeof f === 'function')) {
    const fs = u as readonly ((t: number) => number)[];
    return (t) => check(fs.map((f) => f(t)));
  }
  const rows = (u as readonly (number | readonly number[])[]).map(check);
  if (rows.length !== ts.length) {
    throw new RangeError(`${name}: ${rows.length} input samples for ${ts.length} time points`);
  }
  return (t) => {
    let lo = 0;
    let hi = ts.length - 1;
    if (t >= ts[hi]) return rows[hi];
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (ts[mid] <= t + 1e-12 * Math.max(1, Math.abs(t))) lo = mid;
      else hi = mid;
    }
    if (dt > 0) return rows[lo];
    const s = (t - ts[lo]) / (ts[hi] - ts[lo]);
    return rows[lo].map((v, i) => v + s * (rows[hi][i] - v));
  };
}

/**
 * Simulate a system for given inputs (Mathematica `InputOutputResponse`).
 *
 * Accepts LTI, delay, descriptor, nonlinear and {@link DiscreteInputOutputModel} models.
 * Continuous nonlinear models are integrated with the DOP853 method between the requested
 * times, so an input may jump at a time point of `t`.
 *
 * @param sys - System model
 * @param u - Input function(s) of time, or samples at the times `t`
 * @param t - Increasing time points that start at 0
 * @param options - `{ x0, rtol, atol }`
 * @returns `{ t, y, x, u }`
 *
 * @example
 * inputOutputResponse(tf([1], [1, 1]), () => 1, [0, 1]).y[1]; // => [1 - exp(-1)]
 */
export function inputOutputResponse(
  sys:
    | LtiModelInput
    | DelayStateSpaceModel
    | DescriptorStateSpaceModel
    | DiscreteInputOutputModel
    | SimulatableSystem,
  u: ResponseInput,
  t: ControlVectorInput,
  options: InputOutputResponseOptions = {}
): InputOutputResponseResult {
  const name = 'inputOutputResponse';
  const ts = toFiniteVector(t, name);
  if (ts.length === 0) return { t: [], y: [], x: [], u: [] };
  if (ts[0] !== 0 || ts.some((v, i) => i > 0 && !(v > ts[i - 1]))) {
    throw new RangeError(`${name}: t must start at 0 and increase strictly`);
  }
  if (sys instanceof DiscreteInputOutputModel) {
    if (options.x0 !== undefined) throw new RangeError(`${name}: this model has no state`);
    const signal = inputSignal(u, sys.inputs, ts, sys.dt, name);
    const last = steps(ts, sys.dt, name);
    const count = last[last.length - 1] + 1;
    const us = Array.from({ length: count }, (_, k) => signal(k * sys.dt));
    const ys = sys.respond(us);
    return { t: ts, y: last.map((k) => ys[k]), x: ts.map(() => []), u: last.map((k) => us[k]) };
  }
  let model: DelayStateSpaceModel | SimulatableSystem;
  if (isSimulatableSystem(sys)) model = sys;
  else if (sys instanceof DelayStateSpaceModel) model = sys;
  else {
    model = toDelayModel(
      sys instanceof DescriptorStateSpaceModel ? sys.toSs() : toLtiModel(sys, 'any', name)
    );
  }
  const signal = inputSignal(u, model.inputs, ts, model.dt, name);
  const us = ts.map(signal);
  if (!isSimulatableSystem(model)) {
    if (model.terms.length > 0) {
      const r = model.simulate(signal, ts, options.x0);
      return { t: ts, y: r.y, x: r.x, u: us };
    }
    model = linearDynamics(model);
  }
  const x0 = toFiniteVector(
    options.x0 ?? model.initialState ?? new Array<number>(model.states).fill(0),
    name
  );
  if (x0.length !== model.states) {
    throw new RangeError(`${name}: x0 must have ${model.states} value(s), got ${x0.length}`);
  }
  const xs =
    model.dt > 0
      ? discreteStates(model, signal, ts, x0, name)
      : continuousStates(model, signal, ts, x0, options, name);
  const { output } = model;
  return { t: ts, y: ts.map((v, k) => output.call(model, xs[k], us[k], v)), x: xs, u: us };
}

function linearDynamics(g: DelayStateSpaceModel): SimulatableSystem {
  const combine = (
    P: number[][],
    Q: number[][],
    x: readonly number[],
    u: readonly number[],
    n: number
  ): number[] =>
    Array.from({ length: n }, (_, i) => {
      let s = 0;
      for (let j = 0; j < x.length; j++) s += P[i][j] * x[j];
      for (let j = 0; j < u.length; j++) s += Q[i][j] * u[j];
      return s;
    });
  return {
    dt: g.dt,
    states: g.states,
    inputs: g.inputs,
    outputs: g.outputs,
    dynamics: (x, u) => combine(g.A, g.B, x, u, g.states),
    output: (x, u) => combine(g.C, g.D, x, u, g.outputs),
  };
}

/** Whole step numbers of the requested times. */
function steps(ts: readonly number[], dt: number, name: string): number[] {
  return ts.map((v) => {
    const k = Math.round(v / dt);
    if (Math.abs(v / dt - k) > 1e-9 * Math.max(1, k)) {
      throw new RangeError(`${name}: t must hold whole multiples of the sample time`);
    }
    return k;
  });
}

function discreteStates(
  model: SimulatableSystem,
  signal: (t: number) => number[],
  ts: number[],
  x0: number[],
  name: string
): number[][] {
  const at = steps(ts, model.dt, name);
  const xs = [x0];
  for (let k = 0; k < at[at.length - 1]; k++) {
    const time = k * model.dt;
    xs.push(finiteState(model.dynamics(xs[k], signal(time), time), name));
  }
  return at.map((k) => xs[k]);
}

function finiteState(x: number[], name: string): number[] {
  if (x.some((v) => !Number.isFinite(v))) {
    throw new RangeError(`${name}: the state became infinite or undefined`);
  }
  return x;
}

function continuousStates(
  model: SimulatableSystem,
  signal: (t: number) => number[],
  ts: number[],
  x0: number[],
  options: InputOutputResponseOptions,
  name: string
): number[][] {
  const xs = [x0];
  if (model.states === 0) return ts.map(() => []);
  for (let k = 1; k < ts.length; k++) {
    const [a, b] = [ts[k - 1], ts[k]];
    // Keep the input one-sided at both ends, so that a jump at a time point is not smeared.
    const eps = 1e-13 * Math.max(b, 1);
    const inside = (time: number): number => Math.min(Math.max(time, a + eps), b - eps);
    const r = solveIvp(
      (time: number, x: number[]) => model.dynamics(x, signal(inside(time)), time),
      [a, b],
      xs[k - 1],
      { method: 'DOP853', rtol: options.rtol ?? 1e-9, atol: options.atol ?? 1e-11 }
    );
    if (!r.success) throw new RangeError(`${name}: the integration failed: ${r.message}`);
    xs.push(finiteState([...r.y[r.y.length - 1]], name));
  }
  return xs;
}
