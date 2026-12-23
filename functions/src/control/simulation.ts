/**
 * Time-domain simulation and response metrics for continuous- and discrete-time LTI systems:
 * `step`, `dstep`, `impulse`, `dimpulse`, `initial`, `lsim`, `dlsim`, `stateResponse`,
 * `stepinfo`, and `lsiminfo`.
 *
 * @packageDocumentation
 */

import type {
  ControlVectorInput,
  LsimInfoOptions,
  LsimInfoResult,
  LsimOptions,
  StepInfoOptions,
  StepInfoResult,
  TimeResponseOptions,
  ControlTimeResponseResult,
} from './types.js';
import { toFiniteVector } from './linalg-helpers.js';
import {
  defaultContinuousTimeGrid,
  dimpulseRaw,
  dstepRaw,
  impulseContinuousRaw,
  controlLinspace,
  stepContinuousRaw,
} from './kernels-response.js';
import { type LtiModelInput, isLtiModel, toLtiModel } from './models.js';
import {
  delayedDlsim,
  delayedImpulse,
  delayedLsim,
  delayedStep,
  delayedTimeGrid,
  hasDelay,
  longestDelay,
} from './system-kernels/delay-channels.js';

/** Input signal callback for {@link stateResponse} (evaluates `u(t)` at each sample time). */
export type InputSignalFunction = (t: number) => number | readonly number[];

/**
 * Simulate the linear time-domain response of a continuous- or discrete-time LTI system
 * to an arbitrary input trajectory `u`, matching `scipy.signal.lsim` and MATLAB `lsim`.
 *
 * Transport delays are exact: the input is zero and the state is held at `x0` before `t[0]`.
 *
 * Continuous-time simulation uses exact first-order hold (`interp: true`, default) or
 * exact zero-order hold (`interp: false`) via Padé-13 matrix exponentials.
 *
 * @param system - LTI model, `{ A, B, C, D }`, or tuple
 * @param u - Input trajectory (`number[]` for SISO, `number[][]` of shape `N x inputs` for MIMO)
 * @param t - Time vector (required for continuous-time systems; optional for discrete-time)
 * @param x0 - Optional initial state vector (defaults to zero)
 * @param opts - Optional `{ interp?: boolean }` (default `true` = FOH)
 * @returns `{ t, y, x }` time, output, and state trajectories
 *
 * @example
 * lsim(tf([1], [1, 1]), [0, 0.25, 0.5, 0.75, 1], [0, 0.25, 0.5, 0.75, 1]);
 */
export function lsim(
  system: LtiModelInput,
  u: ControlVectorInput | readonly (readonly number[])[],
  t?: ControlVectorInput,
  x0?: ControlVectorInput,
  opts?: LsimOptions
): ControlTimeResponseResult {
  const model = toLtiModel(system, 'any', 'lsim');
  if (!model.isProper) {
    throw new RangeError('lsim: transfer function must be proper');
  }
  const ssModel = model.toSs();
  if (ssModel.isDiscrete) {
    return delayedDlsim(ssModel, ssModel.dt, u, t, x0);
  }
  if (t === undefined) {
    throw new RangeError('lsim: time vector t is required for continuous-time systems');
  }
  return delayedLsim(ssModel, u, t, x0, opts?.interp ?? true);
}

/**
 * Simulate the discrete-time linear response `x[k+1] = A x[k] + B u[k]`,
 * `y[k] = C x[k] + D u[k]`, matching `scipy.signal.dlsim`.
 *
 * Throws `RangeError` if given a continuous-time system.
 *
 * @param system - Discrete LTI model or discrete tuple `(..., dt)`
 * @param u - Input trajectory (`number[]` for SISO, `number[][]` of shape `N x inputs` for MIMO)
 * @param t - Optional time vector (defaults to `[0, dt, ..., (N-1)*dt]`)
 * @param x0 - Optional initial state vector (defaults to zero)
 * @returns `{ t, y, x }` time, output, and state trajectories
 */
export function dlsim(
  system: LtiModelInput,
  u: ControlVectorInput | readonly (readonly number[])[],
  t?: ControlVectorInput,
  x0?: ControlVectorInput
): ControlTimeResponseResult {
  const model = toLtiModel(system, 'discrete', 'dlsim');
  if (!model.isProper) {
    throw new RangeError('dlsim: transfer function must be proper');
  }
  const ssModel = model.toSs();
  return delayedDlsim(ssModel, ssModel.dt, u, t, x0);
}

/**
 * Compute the unit step response of a continuous- or discrete-time LTI system,
 * matching `scipy.signal.step` and MATLAB `step`.
 *
 * @param system - LTI model, `{ A, B, C, D }`, or tuple
 * @param opts - Optional `{ t?, n?, x0?, input? }` (default `n = 100`, `input = 0`)
 * @returns `{ t, y, x }` time, output, and state trajectories
 *
 * @example
 * step(tf([1], [1, 1]), { t: [0, 1, 2, 5] });
 */
export function step(
  system: LtiModelInput,
  opts: TimeResponseOptions = {}
): ControlTimeResponseResult {
  const model = toLtiModel(system, 'any', 'step');
  if (!model.isProper) {
    throw new RangeError('step: transfer function must be proper');
  }
  const ssModel = model.toSs();
  const n = opts.n ?? 100;
  const inputIdx = opts.input ?? 0;
  if (hasDelay(ssModel)) return delayedStep(ssModel, opts.t, n, opts.x0, inputIdx);
  if (ssModel.isDiscrete) {
    return dstepRaw(ssModel, ssModel.dt, opts.t, n, opts.x0, inputIdx);
  }
  return stepContinuousRaw(ssModel, opts.t, n, opts.x0, inputIdx);
}

/**
 * Compute the unit step response of a discrete-time LTI system, matching `scipy.signal.dstep`.
 *
 * Throws `RangeError` if given a continuous-time system.
 *
 * @param system - Discrete LTI model or discrete tuple `(..., dt)`
 * @param opts - Optional `{ t?, n?, x0?, input? }` (default `n = 100`, `input = 0`)
 * @returns `{ t, y, x }` time, output, and state trajectories
 */
export function dstep(
  system: LtiModelInput,
  opts: TimeResponseOptions = {}
): ControlTimeResponseResult {
  const model = toLtiModel(system, 'discrete', 'dstep');
  if (!model.isProper) {
    throw new RangeError('dstep: transfer function must be proper');
  }
  const ssModel = model.toSs();
  if (hasDelay(ssModel)) return ssModel.step(opts);
  return dstepRaw(ssModel, ssModel.dt, opts.t, opts.n ?? 100, opts.x0, opts.input ?? 0);
}

/**
 * Compute the unit impulse response of a continuous- or discrete-time LTI system,
 * matching `scipy.signal.impulse` and MATLAB `impulse`.
 *
 * @param system - LTI model, `{ A, B, C, D }`, or tuple
 * @param opts - Optional `{ t?, n?, x0?, input? }` (default `n = 100`, `input = 0`)
 * @returns `{ t, y, x }` time, output, and state trajectories
 *
 * @example
 * impulse(tf([1], [1, 1]), { t: [0, 1, 2] });
 */
export function impulse(
  system: LtiModelInput,
  opts: TimeResponseOptions = {}
): ControlTimeResponseResult {
  const model = toLtiModel(system, 'any', 'impulse');
  if (!model.isProper) {
    throw new RangeError('impulse: transfer function must be proper');
  }
  const ssModel = model.toSs();
  const n = opts.n ?? 100;
  const inputIdx = opts.input ?? 0;
  if (hasDelay(ssModel)) return delayedImpulse(ssModel, opts.t, n, opts.x0, inputIdx);
  if (ssModel.isDiscrete) {
    return dimpulseRaw(ssModel, ssModel.dt, opts.t, n, opts.x0, inputIdx);
  }
  return impulseContinuousRaw(ssModel, opts.t, n, opts.x0, inputIdx);
}

/**
 * Compute the discrete-time unit pulse response (`u[0] = 1`, `u[k > 0] = 0`),
 * matching `scipy.signal.dimpulse`.
 *
 * Throws `RangeError` if given a continuous-time system.
 *
 * @param system - Discrete LTI model or discrete tuple `(..., dt)`
 * @param opts - Optional `{ t?, n?, x0?, input? }` (default `n = 100`, `input = 0`)
 * @returns `{ t, y, x }` time, output, and state trajectories
 */
export function dimpulse(
  system: LtiModelInput,
  opts: TimeResponseOptions = {}
): ControlTimeResponseResult {
  const model = toLtiModel(system, 'discrete', 'dimpulse');
  if (!model.isProper) {
    throw new RangeError('dimpulse: transfer function must be proper');
  }
  const ssModel = model.toSs();
  if (hasDelay(ssModel)) return ssModel.impulse(opts);
  return dimpulseRaw(ssModel, ssModel.dt, opts.t, opts.n ?? 100, opts.x0, opts.input ?? 0);
}

function isControlVectorInput(v: unknown): v is ControlVectorInput {
  return Array.isArray(v) || v instanceof Float64Array;
}

/**
 * Compute the zero-input initial-condition response of an LTI state-space system,
 * matching MATLAB `initial(sys, x0, t?)`.
 *
 * @param system - LTI model or `{ A, B, C, D }` record
 * @param x0 - Initial state vector (length must match `sys.states`)
 * @param optsOrT - Optional time vector `t` or `{ t?, n? }` options
 * @returns `{ t, y, x }` time, output, and state trajectories
 *
 * @example
 * initial(ss([[-1, 0], [0, -2]], [[1], [1]], [[1, 1]], [[0]]), [1, 2], [0, 1, 2]);
 */
export function initial(
  system: LtiModelInput,
  x0: ControlVectorInput,
  optsOrT?: ControlVectorInput | Omit<TimeResponseOptions, 'x0' | 'input'>
): ControlTimeResponseResult {
  const model = toLtiModel(system, 'any', 'initial');
  if (!model.isProper) {
    throw new RangeError('initial: transfer function must be proper');
  }
  const ssModel = model.toSs();
  const opts =
    optsOrT === undefined ? {} : isControlVectorInput(optsOrT) ? { t: optsOrT } : optsOrT;
  return ssModel.initial(x0, opts);
}

/**
 * Compute the full state trajectory `x(t)` (and output `y(t)`) of a continuous- or
 * discrete-time LTI system, matching Mathematica `StateResponse[sys, u, t]`.
 *
 * Accepts either sampled input arrays `u` or a time callback `(t: number) => number | number[]`.
 *
 * @param system - LTI model, `{ A, B, C, D }`, or tuple
 * @param u - Input trajectory array or callback `(t) => u(t)`
 * @param t - Time vector (optional for discrete systems when `u` is an array; required for continuous callbacks)
 * @param x0 - Optional initial state vector (defaults to zero)
 * @param opts - Optional `{ interp?: boolean }` for continuous-time interpolation
 * @returns `{ t, x, y }` time, state trajectory (`N x states`), and output trajectory
 *
 * @example
 * stateResponse(ss([[-1]], [[1]], [[1]], [[0]]), (t) => 1, [0, 0.5, 1]);
 */
export function stateResponse(
  system: LtiModelInput,
  u: ControlVectorInput | readonly (readonly number[])[] | InputSignalFunction,
  t?: ControlVectorInput,
  x0?: ControlVectorInput,
  opts?: LsimOptions
): ControlTimeResponseResult {
  const model = toLtiModel(system, 'any', 'stateResponse');
  if (!model.isProper) {
    throw new RangeError('stateResponse: transfer function must be proper');
  }
  const ssModel = model.toSs();

  if (typeof u === 'function') {
    const tVec =
      t !== undefined
        ? toFiniteVector(t, 'stateResponse')
        : ssModel.isDiscrete
          ? controlLinspace(0, 100 * ssModel.dt, 100, false)
          : delayedTimeGrid(ssModel, 100);
    const sampled: number[][] = tVec.map((tk) => {
      const val = u(tk);
      if (typeof val === 'number') {
        if (!Number.isFinite(val)) {
          throw new RangeError(`stateResponse: callback returned non-finite value at t=${tk}`);
        }
        return [val];
      }
      return toFiniteVector(val, 'stateResponse');
    });
    const uFormatted = ssModel.inputs === 1 ? sampled.map((r) => r[0]) : sampled;
    return lsim(ssModel, uFormatted, tVec, x0, opts);
  }

  return lsim(ssModel, u, t, x0, opts);
}

// ---------------------------------------------------------------------------
// Response characterization: stepinfo and lsiminfo (MATLAB definitions)
// ---------------------------------------------------------------------------

/** Linearly interpolate the first time `y` crosses `target` in direction `dir` (+1 upward, -1 downward). */
function firstCrossingTime(
  y: readonly number[],
  t: readonly number[],
  target: number,
  dir: 1 | -1
): { time: number; index: number } {
  const n = y.length;
  for (let i = 0; i < n; i++) {
    const reached = dir > 0 ? y[i] >= target : y[i] <= target;
    if (reached) {
      if (i === 0) return { time: t[0], index: 0 };
      const dy = y[i] - y[i - 1];
      if (dy === 0) return { time: t[i], index: i };
      const frac = (target - y[i - 1]) / dy;
      return { time: t[i - 1] + frac * (t[i] - t[i - 1]), index: i };
    }
  }
  return { time: Number.NaN, index: -1 };
}

/**
 * Compute last time `t_s` where `|y(t) - yfinal| > band` (with linear boundary interpolation).
 * Returns `NaN` if the final sample itself exceeds `band`, or `0` if it never exceeds `band`.
 */
function lastOutsideBandTime(
  y: readonly number[],
  t: readonly number[],
  yfinal: number,
  band: number
): number {
  const n = y.length;
  if (n === 0 || !Number.isFinite(yfinal)) return Number.NaN;
  if (band === 0) {
    return y.every((v) => v === yfinal) ? t[0] : Number.NaN;
  }
  if (Math.abs(y[n - 1] - yfinal) > band) {
    return Number.NaN;
  }
  let lastOut = -1;
  for (let i = n - 1; i >= 0; i--) {
    if (Math.abs(y[i] - yfinal) > band) {
      lastOut = i;
      break;
    }
  }
  if (lastOut < 0) return t[0];
  // Interpolate crossing between lastOut (outside) and lastOut + 1 (inside).
  const e0 = Math.abs(y[lastOut] - yfinal);
  const e1 = Math.abs(y[lastOut + 1] - yfinal);
  if (e0 === e1) return t[lastOut + 1];
  const frac = (e0 - band) / (e0 - e1);
  return t[lastOut] + frac * (t[lastOut + 1] - t[lastOut]);
}

function isStepInfoOptions(v: unknown): v is StepInfoOptions {
  return typeof v === 'object' && v !== null && !Array.isArray(v) && !(v instanceof Float64Array);
}

/**
 * Compute step-response performance metrics (`riseTime`, `transientTime`, `settlingTime`,
 * `settlingMin`, `settlingMax`, `overshoot`, `undershoot`, `peak`, `peakTime`),
 * matching MATLAB `stepinfo`.
 *
 * Conventions (MATLAB defaults):
 * - `riseTimeLimits`: `[0.1, 0.9]` (10% to 90% of `yfinal - yinit`, linearly interpolated)
 * - `settlingTimeThreshold`: `0.02` (2% band around `yfinal`, linearly interpolated)
 *
 * Accepts either a SISO LTI model (`stepinfo(sys, opts?)`) or sampled response arrays
 * (`stepinfo(y, t?, opts?)` / `stepinfo(y, t, yfinal, yinit?, opts?)`).
 *
 * @param yOrSys - SISO LTI model or 1D step-response vector `y`
 * @param tOrOpts - Optional time vector `t` (defaults to `0..N-1`) or {@link StepInfoOptions}
 * @param yfinalOrOpts - Optional steady-state value `yfinal` or {@link StepInfoOptions}
 * @param yinitOrOpts - Optional initial value `yinit` or {@link StepInfoOptions}
 * @param maybeOpts - Optional {@link StepInfoOptions}
 * @returns Step-response metrics ({@link StepInfoResult})
 *
 * @example
 * stepinfo(tf([1], [1, 1])); // riseTime ≈ ln(9) ≈ 2.197, settlingTime ≈ ln(50) ≈ 3.912
 */
export function stepinfo(
  yOrSys: LtiModelInput | ControlVectorInput,
  tOrOpts?: ControlVectorInput | StepInfoOptions,
  yfinalOrOpts?: number | StepInfoOptions,
  yinitOrOpts?: number | StepInfoOptions,
  maybeOpts?: StepInfoOptions
): StepInfoResult {
  let y: number[];
  let t: number[];
  let opts: StepInfoOptions = {};

  if (
    isLtiModel(yOrSys) ||
    (typeof yOrSys === 'object' &&
      yOrSys !== null &&
      !Array.isArray(yOrSys) &&
      !(yOrSys instanceof Float64Array))
  ) {
    const model = toLtiModel(yOrSys as LtiModelInput, 'any', 'stepinfo');
    if (!model.isSiso) {
      throw new RangeError('stepinfo: requires a SISO system');
    }
    if (isStepInfoOptions(tOrOpts)) opts = tOrOpts;
    // Simulate over a high-resolution grid covering >= 10 time constants so settling is well resolved.
    const ssModel = model.toSs();
    let tGrid: number[];
    if (ssModel.isDiscrete) {
      const horizon = 500 + Math.ceil(longestDelay(ssModel) / ssModel.dt);
      const base = ssModel.step({ n: horizon });
      tGrid = base.t;
      y = base.y as number[];
    } else {
      const def = defaultContinuousTimeGrid(ssModel.A, 100);
      const tEnd = (def[def.length - 1] ?? 7) * 2 + longestDelay(ssModel);
      tGrid = controlLinspace(0, tEnd, 2001, true);
      const sim = ssModel.step({ t: tGrid });
      y = sim.y as number[];
    }
    t = tGrid;
    if (opts.yfinal === undefined) {
      const dc = ssModel.dcgain() as number;
      if (Number.isFinite(dc)) {
        opts = { ...opts, yfinal: dc };
      }
    }
  } else {
    y = toFiniteVector(yOrSys as ControlVectorInput, 'stepinfo');
    if (y.length === 0) {
      throw new RangeError('stepinfo: response vector y must not be empty');
    }
    if (tOrOpts === undefined) {
      t = Array.from({ length: y.length }, (_, i) => i);
    } else if (isStepInfoOptions(tOrOpts)) {
      t = Array.from({ length: y.length }, (_, i) => i);
      opts = tOrOpts;
    } else {
      t = toFiniteVector(tOrOpts, 'stepinfo');
      if (t.length !== y.length) {
        throw new RangeError(`stepinfo: t length (${t.length}) must match y length (${y.length})`);
      }
      if (isStepInfoOptions(yfinalOrOpts)) {
        opts = yfinalOrOpts;
      } else {
        if (typeof yfinalOrOpts === 'number') opts = { ...opts, yfinal: yfinalOrOpts };
        if (isStepInfoOptions(yinitOrOpts)) {
          opts = { ...opts, ...yinitOrOpts };
        } else {
          if (typeof yinitOrOpts === 'number') opts = { ...opts, yinit: yinitOrOpts };
          if (maybeOpts) opts = { ...opts, ...maybeOpts };
        }
      }
    }
  }

  for (let i = 1; i < t.length; i++) {
    if (t[i] < t[i - 1]) {
      throw new RangeError('stepinfo: time vector t must be non-decreasing');
    }
  }

  const st = opts.settlingTimeThreshold ?? 0.02;
  if (!(st > 0 && st < 1 && Number.isFinite(st))) {
    throw new RangeError(`stepinfo: settlingTimeThreshold must be in (0, 1), got ${st}`);
  }
  const rtLimits = opts.riseTimeLimits ?? [0.1, 0.9];
  const [rtLo, rtHi] = rtLimits;
  if (!(rtLo >= 0 && rtHi > rtLo && rtHi <= 1)) {
    throw new RangeError(`stepinfo: riseTimeLimits must satisfy 0 <= low < high <= 1`);
  }

  const yinit = opts.yinit ?? y[0];
  const yfinal = opts.yfinal ?? y[y.length - 1];
  if (!Number.isFinite(yinit)) {
    throw new RangeError(`stepinfo: yinit must be finite, got ${yinit}`);
  }

  // Peak absolute value and peak time.
  let peak = Math.abs(y[0]);
  let peakTime = t[0];
  let maxVal = y[0];
  let minVal = y[0];
  let maxDevFromInit = Math.abs(y[0] - yinit);
  for (let i = 1; i < y.length; i++) {
    const absV = Math.abs(y[i]);
    if (absV > peak) {
      peak = absV;
      peakTime = t[i];
    }
    if (y[i] > maxVal) maxVal = y[i];
    if (y[i] < minVal) minVal = y[i];
    const dInit = Math.abs(y[i] - yinit);
    if (dInit > maxDevFromInit) maxDevFromInit = dInit;
  }

  const delta = yfinal - yinit;
  if (!Number.isFinite(yfinal)) {
    return {
      riseTime: Number.NaN,
      transientTime: Number.NaN,
      settlingTime: Number.NaN,
      settlingMin: Number.NaN,
      settlingMax: Number.NaN,
      overshoot: Number.NaN,
      undershoot: Number.NaN,
      peak,
      peakTime,
    };
  }

  if (delta === 0) {
    const transientTime = lastOutsideBandTime(y, t, yfinal, st * maxDevFromInit);
    return {
      riseTime: Number.NaN,
      transientTime,
      settlingTime: maxDevFromInit === 0 ? t[0] : transientTime,
      settlingMin: minVal,
      settlingMax: maxVal,
      overshoot: maxDevFromInit === 0 ? 0 : Number.POSITIVE_INFINITY,
      undershoot: 0,
      peak,
      peakTime,
    };
  }

  const dir: 1 | -1 = delta > 0 ? 1 : -1;
  const loTarget = yinit + rtLo * delta;
  const hiTarget = yinit + rtHi * delta;
  const cLo = firstCrossingTime(y, t, loTarget, dir);
  const cHi = firstCrossingTime(y, t, hiTarget, dir);
  const riseTime =
    Number.isFinite(cLo.time) && Number.isFinite(cHi.time) ? cHi.time - cLo.time : Number.NaN;

  const settlingTime = lastOutsideBandTime(y, t, yfinal, st * Math.abs(delta));
  const transientTime = lastOutsideBandTime(y, t, yfinal, st * maxDevFromInit);

  let settlingMin = Number.NaN;
  let settlingMax = Number.NaN;
  if (cHi.index >= 0) {
    settlingMin = y[cHi.index];
    settlingMax = y[cHi.index];
    for (let i = cHi.index + 1; i < y.length; i++) {
      if (y[i] < settlingMin) settlingMin = y[i];
      if (y[i] > settlingMax) settlingMax = y[i];
    }
  }

  const overshoot =
    dir > 0
      ? Math.max(0, ((maxVal - yfinal) / delta) * 100)
      : Math.max(0, ((yfinal - minVal) / -delta) * 100);
  const undershoot =
    dir > 0
      ? Math.max(0, ((yinit - minVal) / delta) * 100)
      : Math.max(0, ((maxVal - yinit) / -delta) * 100);

  return {
    riseTime,
    transientTime,
    settlingTime,
    settlingMin,
    settlingMax,
    overshoot,
    undershoot,
    peak,
    peakTime,
  };
}

function isLsimInfoOptions(v: unknown): v is LsimInfoOptions {
  return typeof v === 'object' && v !== null && !Array.isArray(v) && !(v instanceof Float64Array);
}

/**
 * Compute linear-simulation response characteristics (`settlingTime`, `min`, `minTime`,
 * `max`, `maxTime`), matching MATLAB `lsiminfo(y, t?, yfinal?, opts?)`.
 *
 * @param yInput - 1D response vector `y`
 * @param tOrOpts - Optional time vector `t` (defaults to `0..N-1`) or {@link LsimInfoOptions}
 * @param yfinalOrOpts - Optional steady-state value `yfinal` or {@link LsimInfoOptions}
 * @param maybeOpts - Optional {@link LsimInfoOptions}
 * @returns Linear-simulation metrics ({@link LsimInfoResult})
 *
 * @example
 * lsiminfo([0, 0.5, 0.9, 0.99, 1.0], [0, 1, 2, 3, 4]);
 */
export function lsiminfo(
  yInput: ControlVectorInput,
  tOrOpts?: ControlVectorInput | LsimInfoOptions,
  yfinalOrOpts?: number | LsimInfoOptions,
  maybeOpts?: LsimInfoOptions
): LsimInfoResult {
  const y = toFiniteVector(yInput, 'lsiminfo');
  if (y.length === 0) {
    throw new RangeError('lsiminfo: response vector y must not be empty');
  }

  let t: number[];
  let opts: LsimInfoOptions = {};
  if (tOrOpts === undefined) {
    t = Array.from({ length: y.length }, (_, i) => i);
  } else if (isLsimInfoOptions(tOrOpts)) {
    t = Array.from({ length: y.length }, (_, i) => i);
    opts = tOrOpts;
  } else {
    t = toFiniteVector(tOrOpts, 'lsiminfo');
    if (t.length !== y.length) {
      throw new RangeError(`lsiminfo: t length (${t.length}) must match y length (${y.length})`);
    }
    if (isLsimInfoOptions(yfinalOrOpts)) {
      opts = yfinalOrOpts;
    } else {
      if (typeof yfinalOrOpts === 'number') opts = { ...opts, yfinal: yfinalOrOpts };
      if (maybeOpts) opts = { ...opts, ...maybeOpts };
    }
  }

  for (let i = 1; i < t.length; i++) {
    if (t[i] < t[i - 1]) {
      throw new RangeError('lsiminfo: time vector t must be non-decreasing');
    }
  }

  const st = opts.settlingTimeThreshold ?? 0.02;
  if (!(st > 0 && st < 1 && Number.isFinite(st))) {
    throw new RangeError(`lsiminfo: settlingTimeThreshold must be in (0, 1), got ${st}`);
  }

  const yfinal = opts.yfinal ?? y[y.length - 1];
  let min = y[0];
  let minTime = t[0];
  let max = y[0];
  let maxTime = t[0];
  let maxDev = Math.abs(y[0] - yfinal);

  for (let i = 1; i < y.length; i++) {
    if (y[i] < min) {
      min = y[i];
      minTime = t[i];
    }
    if (y[i] > max) {
      max = y[i];
      maxTime = t[i];
    }
    const dev = Math.abs(y[i] - yfinal);
    if (dev > maxDev) maxDev = dev;
  }

  const settlingTime = Number.isFinite(yfinal)
    ? lastOutsideBandTime(y, t, yfinal, st * maxDev)
    : Number.NaN;

  return {
    settlingTime,
    min,
    minTime,
    max,
    maxTime,
  };
}
