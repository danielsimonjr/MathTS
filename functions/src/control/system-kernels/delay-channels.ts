/**
 * Transport-delay kernels shared by the LTI model classes: per-channel delays, their
 * effect on frequency and time responses, and the delays of interconnected models.
 *
 * The kernels work on plain records, so the model classes can use them without an
 * import cycle.
 *
 * @packageDocumentation
 */

import {
  addMat,
  cAbs,
  cExp,
  ctrlCDiv,
  ctrlCMul,
  mulMat,
  toFiniteVector,
  zerosMat,
} from '../linalg-helpers.js';
import { discretizeSsRaw } from '../conversions.js';
import { seriesSsRaw } from '../kernels-analysis.js';
import {
  controlLinspace,
  defaultContinuousTimeGrid,
  dlsimRaw,
  freqRespToBode,
  lsimContinuousRaw,
  normalizeInputTrajectory,
  normalizeX0,
} from '../kernels-response.js';
import type {
  BodeResult,
  ComplexPoint,
  ControlTimeResponseResult,
  ControlVectorInput,
  FreqRespResult,
  LtiSystemOptions,
  NormalizedStateSpace,
} from '../types.js';

/** Channel counts, sample time and delays of an LTI model. */
export interface DelayCarrier {
  /** Number of inputs. */
  readonly inputs: number;
  /** Number of outputs. */
  readonly outputs: number;
  /** Sample period (`0` for continuous time). */
  readonly dt: number;
  /** Delay of every input. */
  readonly inputDelay: readonly number[];
  /** Delay of every output. */
  readonly outputDelay: readonly number[];
  /** Extra delay of every channel, `outputs x inputs`. */
  readonly ioDelay?: readonly (readonly number[])[];
}

/** State-space matrices with their channel delays. */
export type DelayedStateSpace = NormalizedStateSpace & DelayCarrier;

/** Total transport delay of every channel: `ioDelay(i, j) + outputDelay(i) + inputDelay(j)`. */
export function channelDelays(model: DelayCarrier): number[][] {
  const out = zerosMat(model.outputs, model.inputs);
  for (let i = 0; i < model.outputs; i++) {
    for (let j = 0; j < model.inputs; j++) {
      out[i][j] = model.outputDelay[i] + model.inputDelay[j] + (model.ioDelay?.[i][j] ?? 0);
    }
  }
  return out;
}

/** `true` when any channel carries a transport delay. */
export function hasDelay(model: DelayCarrier): boolean {
  return (
    model.inputDelay.some((d) => d !== 0) ||
    model.outputDelay.some((d) => d !== 0) ||
    (model.ioDelay?.some((row) => row.some((d) => d !== 0)) ?? false)
  );
}

/** Integer power of a complex number by squaring; negative exponents invert. */
export function complexIntPower(z: ComplexPoint, k: number): ComplexPoint {
  let e = Math.abs(k);
  let base = z;
  let acc: ComplexPoint = { re: 1, im: 0 };
  while (e > 0) {
    if (e % 2 === 1) acc = ctrlCMul(acc, base);
    base = ctrlCMul(base, base);
    e = Math.floor(e / 2);
  }
  return k < 0 ? ctrlCDiv({ re: 1, im: 0 }, acc) : acc;
}

/** Delay factor `exp(-s tau)` (continuous) or `z^-tau` (discrete, `tau` in samples). */
export function delayFactor(s: ComplexPoint, tau: number, dt: number): ComplexPoint {
  if (tau === 0) return { re: 1, im: 0 };
  if (dt === 0) return cExp({ re: -s.re * tau, im: -s.im * tau });
  if (Number.isInteger(tau)) return complexIntPower(s, -tau);
  const phase = Math.atan2(s.im, s.re);
  return cExp({ re: -tau * Math.log(cAbs(s)), im: -tau * phase });
}

/** Multiply a transfer matrix, evaluated without delays at `s` (or `z`), by its delay factors. */
export function delayTransferMatrix(
  model: DelayCarrier,
  H: ComplexPoint[][],
  s: ComplexPoint
): ComplexPoint[][] {
  if (!hasDelay(model)) return H;
  const tau = channelDelays(model);
  return H.map((row, i) => row.map((h, j) => ctrlCMul(h, delayFactor(s, tau[i][j], model.dt))));
}

/**
 * Apply the delay of a SISO model to its frequency response. The frequencies are rad/s in
 * continuous time and rad/sample in discrete time, so the phase of the delay is `-w tau`.
 */
export function delayFrequencyResponse(model: DelayCarrier, fr: FreqRespResult): FreqRespResult {
  const tau = channelDelays(model)[0][0];
  if (tau === 0) return fr;
  return {
    w: fr.w,
    H: fr.H.map((h, k) =>
      ctrlCMul(h, { re: Math.cos(fr.w[k] * tau), im: -Math.sin(fr.w[k] * tau) })
    ),
  };
}

/**
 * Bode data of a SISO model from its response without delays.
 *
 * The phase is unwrapped before the exact phase `-w tau` of the delay is added, so a long
 * delay on a coarse grid is not aliased.
 */
export function delayedBode(model: DelayCarrier, fr: FreqRespResult, w: number[]): BodeResult {
  const out = freqRespToBode(w, fr.H);
  const tau = channelDelays(model)[0][0];
  if (tau === 0) return out;
  return { ...out, phase: out.phase.map((p, k) => p - (fr.w[k] * tau * 180) / Math.PI) };
}

// ---------------------------------------------------------------------------
// Interconnections
// ---------------------------------------------------------------------------

/** Return the common sample time of two systems or throw. */
export function assertSameDt(dt1: number, dt2: number, op: string): number {
  if (dt1 === dt2) return dt1;
  if (dt1 > 0 && dt2 > 0 && Math.abs(dt1 - dt2) <= 1e-12 * Math.max(dt1, dt2)) {
    return dt1;
  }
  throw new RangeError(`${op}: incompatible sample times (${dt1} vs ${dt2})`);
}

const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-12 * Math.max(1, a, b);

/** Delays `{ inputDelay, outputDelay }` with `tau(i, j) = outputDelay(i) + inputDelay(j)`, or `undefined`. */
export function separateDelays(
  tau: readonly (readonly number[])[]
): { inputDelay: number[]; outputDelay: number[] } | undefined {
  if (tau.length === 0 || tau[0].length === 0) return { inputDelay: [], outputDelay: [] };
  const first = tau.map((row) => row[0]);
  const low = Math.min(...first);
  const outputDelay = first.map((v) => v - low);
  const inputDelay = tau[0].map((v) => v - outputDelay[0]);
  const fits =
    inputDelay.every((v) => v >= 0) &&
    tau.every((row, i) => row.every((v, j) => near(v, outputDelay[i] + inputDelay[j])));
  return fits ? { inputDelay, outputDelay } : undefined;
}

/**
 * Delays of the cascade `second * first`, or `undefined` when the cascade is not an LTI
 * model with input and output delays (the joined signals have different delays).
 */
export function seriesDelays(
  first: DelayCarrier,
  second: DelayCarrier,
  outputs?: readonly number[],
  inputs?: readonly number[]
): LtiSystemOptions | undefined {
  if (!hasDelay(first) && !hasDelay(second)) return {};
  const outs = outputs ?? Array.from({ length: first.outputs }, (_, i) => i);
  const ins = inputs ?? Array.from({ length: second.inputs }, (_, i) => i);
  const fits = (list: readonly number[], count: number): boolean =>
    list.length > 0 && list.every((i) => Number.isInteger(i) && i >= 0 && i < count);
  // The matrix kernel reports channels that do not match.
  if (outs.length !== ins.length || !fits(outs, first.outputs) || !fits(ins, second.inputs)) {
    return {};
  }
  const a = channelDelays(first);
  const b = channelDelays(second);
  const left = separateDelays(outs.map((o) => a[o]));
  const right = separateDelays(b.map((row) => ins.map((i) => row[i])));
  if (left === undefined || right === undefined) return undefined;
  const middle = left.outputDelay.map((d, k) => d + right.inputDelay[k]);
  if (middle.some((d) => !near(d, middle[0]))) return undefined;
  return {
    inputDelay: left.inputDelay.map((d) => d + middle[0]),
    outputDelay: right.outputDelay,
  };
}

/** Delays of the sum `first + second`, or `undefined` when the summands have different delays. */
export function parallelDelays(
  first: DelayCarrier,
  second: DelayCarrier
): LtiSystemOptions | undefined {
  if (!hasDelay(first) && !hasDelay(second)) return {};
  const a = channelDelays(first);
  const b = channelDelays(second);
  // The matrix kernel reports systems of different size.
  if (first.outputs !== second.outputs || first.inputs !== second.inputs) return {};
  if (!a.every((row, i) => row.every((d, j) => near(d, b[i][j])))) return undefined;
  const split = separateDelays(a);
  return split ?? { ioDelay: a };
}

/** Split delays into whole samples, rejecting fractional ones. */
export function delaysInSamples(values: readonly number[], Ts: number, name: string): number[] {
  return values.map((tau) => {
    const k = Math.round(tau / Ts);
    if (Math.abs(tau / Ts - k) > 1e-9 * Math.max(1, k)) {
      throw new RangeError(
        `${name}: the delay ${tau} is not a multiple of the sample time ${Ts}; ` +
          "only 'zoh' on a single-input single-output model handles fractional delays"
      );
    }
    return k;
  });
}

/**
 * Exact zero-order-hold model `r` with `k` whole delay samples of a SISO realization behind
 * the delay `tau`. A fractional rest of the delay takes one extra state.
 */
export function zohWithDelay(
  sys: NormalizedStateSpace,
  Ts: number,
  tau: number
): { r: NormalizedStateSpace; k: number } {
  let k = Math.floor(tau / Ts);
  let theta = tau - k * Ts;
  if (Ts - theta <= 1e-9 * Ts) {
    k += 1;
    theta = 0;
  }
  if (theta <= 1e-9 * Ts) return { r: discretizeSsRaw(sys, Ts, 'zoh'), k };
  const n = sys.A.length;
  const late = discretizeSsRaw(sys, Ts - theta, 'zoh');
  const early = discretizeSsRaw(sys, theta, 'zoh');
  const d = sys.D[0][0];
  // The extra state holds u[k-1]: it drives the plant for the first theta seconds.
  const A = zerosMat(n + 1, n + 1);
  const B = zerosMat(n + 1, 1);
  if (n > 0) {
    const Phi = mulMat(late.A, early.A);
    const G1 = mulMat(late.A, early.B);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) A[i][j] = Phi[i][j];
      A[i][n] = G1[i][0];
      B[i][0] = late.B[i][0];
    }
  }
  B[n][0] = 1;
  return { r: { A, B, C: [[...(n > 0 ? sys.C[0] : []), d]], D: [[0]] }, k };
}

/** Error for an interconnection of continuous-time delays that has no LTI form. */
export function internalDelayError(name: string): RangeError {
  return new RangeError(
    `${name}: the result has internal delays, which this model type cannot hold; ` +
      'convert a model with delayss(sys) for the exact result, or use pade first'
  );
}

/** Exact shift registers `diag(z^-k)`. */
function shiftBank(delays: readonly number[]): NormalizedStateSpace {
  const n = delays.reduce((s, d) => s + d, 0);
  const m = delays.length;
  const A = zerosMat(n, n);
  const B = zerosMat(n, m);
  const C = zerosMat(m, n);
  const D = zerosMat(m, m);
  let at = 0;
  delays.forEach((k, j) => {
    if (k === 0) {
      D[j][j] = 1;
      return;
    }
    B[at][j] = 1;
    for (let i = 1; i < k; i++) A[at + i][at + i - 1] = 1;
    C[j][at + k - 1] = 1;
    at += k;
  });
  return { A, B, C, D };
}

/** Replace the whole-sample delays of a discrete-time model by states (poles at `z = 0`). */
export function absorbSampleDelays(sys: DelayedStateSpace): NormalizedStateSpace {
  const base: NormalizedStateSpace = { A: sys.A, B: sys.B, C: sys.C, D: sys.D };
  if (!hasDelay(sys)) return base;
  const tau = channelDelays(sys);
  const split = separateDelays(tau);
  if (split !== undefined) {
    return seriesSsRaw(
      seriesSsRaw(shiftBank(split.inputDelay), base),
      shiftBank(split.outputDelay)
    );
  }
  // One copy of the states per input gives every channel its own output signal.
  const [n, m, p] = [sys.A.length, sys.inputs, sys.outputs];
  const A = zerosMat(n * m, n * m);
  const B = zerosMat(n * m, m);
  const C = zerosMat(p * m, n * m);
  const D = zerosMat(p * m, m);
  const sum: NormalizedStateSpace = { A: [], B: [], C: zerosMat(p, 0), D: zerosMat(p, p * m) };
  for (let j = 0; j < m; j++) {
    for (let r = 0; r < n; r++) {
      B[j * n + r][j] = sys.B[r][j];
      for (let c = 0; c < n; c++) A[j * n + r][j * n + c] = sys.A[r][c];
    }
    for (let i = 0; i < p; i++) {
      for (let c = 0; c < n; c++) C[i * m + j][j * n + c] = sys.C[i][c];
      D[i * m + j][j] = sys.D[i][j];
      sum.D[i][i * m + j] = 1;
    }
  }
  return seriesSsRaw(seriesSsRaw({ A, B, C, D }, shiftBank(tau.flat())), sum);
}

// ---------------------------------------------------------------------------
// Time responses
// ---------------------------------------------------------------------------

const asRows = (y: readonly number[] | readonly (readonly number[])[]): number[][] =>
  y.map((v: number | readonly number[]) => (typeof v === 'number' ? [v] : v.slice()));

const largest = (tau: readonly (readonly number[])[]): number =>
  tau.reduce((s, row) => row.reduce((a, d) => Math.max(a, d), s), 0);

/** Longest channel delay in units of the time axis (seconds). */
export function longestDelay(model: DelayCarrier): number {
  return largest(channelDelays(model)) * (model.dt === 0 ? 1 : model.dt);
}

/** Index of the last time that is not after `s`. */
function lastIndexAt(t: readonly number[], s: number): number {
  let lo = 0;
  let hi = t.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (t[mid] <= s) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/** Samples of an undelayed response at the shifted times. */
interface ShiftedSamples {
  /** Outputs at `t - shift`; `undefined` before the start. */
  y: (number[] | undefined)[];
  /** States at `t - shift`; `undefined` before the start. */
  x: (number[] | undefined)[];
}

/**
 * Simulate the undelayed system once and sample it at `t - d` for every shift `d`.
 *
 * A time that `t` repeats is a jump of the input: `input(s, -1)` is the value before it and
 * `input(s, 1)` the value after it.
 */
function sampleShifted(
  sys: NormalizedStateSpace,
  t: readonly number[],
  shifts: readonly number[],
  input: (s: number, side: 1 | -1) => number[],
  x0: number[],
  interp: boolean
): Map<number, ShiftedSamples> {
  const start = t[0];
  const slack = 1e-12 * Math.max(1, Math.abs(start), Math.abs(t[t.length - 1]));
  // A shifted time that rounding moved off a sample goes back onto it, so jumps stay sharp.
  const snap = (s: number): number => {
    if (Math.abs(s - start) <= slack) return start;
    if (s < start) return s;
    const k = lastIndexAt(t, s);
    if (s - t[k] <= slack) return t[k];
    return k + 1 < t.length && t[k + 1] - s <= slack ? t[k + 1] : s;
  };
  const wanted = shifts.map((d) => t.map((v) => snap(v - d)));
  const jumps = new Set(t.filter((v, k) => k > 0 && v === t[k - 1]));
  const times = [...new Set([start, ...t, ...wanted.flat().filter((s) => s >= start)])].sort(
    (a, b) => a - b
  );
  const grid: number[] = [];
  const values: number[][] = [];
  const at = new Map<number, number>();
  for (const s of times) {
    if (jumps.has(s)) {
      grid.push(s);
      values.push(input(s, -1));
    }
    at.set(s, grid.length);
    grid.push(s);
    values.push(input(s, 1));
  }
  const sim = lsimContinuousRaw(sys, values, grid, x0, interp);
  const rows = asRows(sim.y);
  const result = new Map<number, ShiftedSamples>();
  shifts.forEach((d, q) => {
    const index = wanted[q].map((s, k) => {
      const node = at.get(s);
      const before = node !== undefined && jumps.has(s) && t[k + 1] === t[k];
      return before ? node - 1 : node;
    });
    result.set(d, {
      y: index.map((k) => (k === undefined ? undefined : rows[k])),
      x: index.map((k) => (k === undefined ? undefined : sim.x[k])),
    });
  });
  return result;
}

const packResponse = (t: number[], y: number[][], x: number[][]): ControlTimeResponseResult => ({
  t,
  y: y.length > 0 && y[0].length === 1 ? y.map((row) => row[0]) : y,
  x,
});

/** Response to an initial state alone: the outputs lag by their output delays. */
function freeResponse(
  sys: DelayedStateSpace,
  t: number[],
  x0: number[]
): { y: number[][]; x: number[][] } {
  const [n, p, m] = [sys.A.length, sys.outputs, sys.inputs];
  if (n === 0 || x0.every((v) => v === 0)) {
    return { y: zerosMat(t.length, p), x: zerosMat(t.length, n) };
  }
  const runs = sampleShifted(
    sys,
    t,
    [...new Set([0, ...sys.outputDelay])],
    () => new Array<number>(m).fill(0),
    x0,
    false
  );
  const held = sys.C.map((row) => row.reduce((s, c, k) => s + c * x0[k], 0));
  return {
    y: t.map((_, k) => held.map((h, i) => runs.get(sys.outputDelay[i])?.y[k]?.[i] ?? h)),
    x: t.map((_, k) => (runs.get(0)?.x[k] ?? x0).slice()),
  };
}

/** Add the shifted response of input `j` to `y` and `x`. */
function addShifted(
  sys: DelayedStateSpace,
  tau: readonly (readonly number[])[],
  j: number,
  runs: Map<number, ShiftedSamples>,
  y: number[][],
  x: number[][]
): void {
  y.forEach((row, k) => {
    for (let i = 0; i < row.length; i++) row[i] += runs.get(tau[i][j])?.y[k]?.[i] ?? 0;
    const late = runs.get(sys.inputDelay[j])?.x[k];
    if (late !== undefined) for (let r = 0; r < late.length; r++) x[k][r] += late[r];
  });
}

/** Shifts that the response to input `j` needs. */
const shiftsOf = (sys: DelayCarrier, tau: readonly (readonly number[])[], j: number): number[] => [
  ...new Set([sys.inputDelay[j], ...tau.map((row) => row[j])]),
];

/**
 * Continuous-time response of a model with delays to sampled inputs.
 *
 * Every channel is the exact undelayed response at `t - tau(i, j)`. The input is zero before
 * `t[0]`; the initial state is held there, so an output delay shows `C x0` until the free
 * response arrives. The states see the input delays only.
 */
export function delayedLsim(
  sys: DelayedStateSpace,
  uInput: ControlVectorInput | readonly (readonly number[])[],
  tInput: ControlVectorInput,
  x0Input?: ControlVectorInput,
  interp = true
): ControlTimeResponseResult {
  if (!hasDelay(sys)) return lsimContinuousRaw(sys, uInput, tInput, x0Input, interp);
  const t = toFiniteVector(tInput, 'lsim');
  if (t.some((v, k) => k > 0 && v < t[k - 1])) {
    throw new RangeError('lsim: time vector t must be non-decreasing');
  }
  const U = normalizeInputTrajectory(uInput, t.length, sys.inputs, 'lsim');
  const x0 = normalizeX0(x0Input, sys.A.length, 'lsim');
  if (t.length === 0) return { t: [], y: [], x: [] };
  const { y, x } = freeResponse(sys, t, x0);
  const tau = channelDelays(sys);
  const zero = new Array<number>(sys.A.length).fill(0);
  for (let j = 0; j < sys.inputs; j++) {
    if (U.every((row) => row[j] === 0)) continue;
    const signal = (s: number, side: 1 | -1): number[] => {
      const k = side > 0 ? lastIndexAt(t, s) : t.indexOf(s);
      let v = U[k][j];
      if (interp && s > t[k] && k + 1 < t.length) {
        v += ((s - t[k]) / (t[k + 1] - t[k])) * (U[k + 1][j] - v);
      }
      return Array.from({ length: sys.inputs }, (_, i) => (i === j ? v : 0));
    };
    addShifted(
      sys,
      tau,
      j,
      sampleShifted(sys, t, shiftsOf(sys, tau, j), signal, zero, interp),
      y,
      x
    );
  }
  return packResponse(t, y, x);
}

/** Discrete-time response of a model with whole-sample delays; see {@link delayedLsim}. */
export function delayedDlsim(
  sys: DelayedStateSpace,
  dt: number,
  uInput: ControlVectorInput | readonly (readonly number[])[],
  tInput?: ControlVectorInput,
  x0Input?: ControlVectorInput
): ControlTimeResponseResult {
  if (!hasDelay(sys)) return dlsimRaw(sys, dt, uInput, tInput, x0Input);
  const tau = channelDelays(sys);
  if (tau.some((row) => row.some((d) => !Number.isInteger(d)))) {
    throw new RangeError('dlsim: delays must be whole samples');
  }
  const x0 = normalizeX0(x0Input, sys.A.length, 'dlsim');
  const steps = uInput.length;
  const t =
    tInput !== undefined
      ? toFiniteVector(tInput, 'dlsim')
      : controlLinspace(0, steps * dt, steps, false);
  const U = normalizeInputTrajectory(uInput, t.length, sys.inputs, 'dlsim');
  if (t.length === 0) return { t: [], y: [], x: [] };
  const free = dlsimRaw(sys, dt, zerosMat(t.length, sys.inputs), t, x0);
  const freeRows = asRows(free.y);
  const y = freeRows.map((_, k) => sys.outputDelay.map((d, i) => freeRows[Math.max(0, k - d)][i]));
  let x = free.x.map((row) => row.slice());
  for (let j = 0; j < sys.inputs; j++) {
    if (U.every((row) => row[j] === 0)) continue;
    const only = U.map((row) => row.map((v, i) => (i === j ? v : 0)));
    const sim = dlsimRaw(sys, dt, only, t);
    const rows = asRows(sim.y);
    y.forEach((row, k) => {
      for (let i = 0; i < row.length; i++) if (k >= tau[i][j]) row[i] += rows[k - tau[i][j]][i];
    });
    const late = sim.x.map((row, k) =>
      k >= sys.inputDelay[j] ? sim.x[k - sys.inputDelay[j]] : row.map(() => 0)
    );
    if (sys.A.length > 0) x = addMat(x, late);
  }
  return packResponse(t, y, x);
}

function checkInputIndex(sys: DelayCarrier, index: number, name: string): void {
  if (!Number.isInteger(index) || index < 0 || index >= sys.inputs) {
    throw new RangeError(`${name}: input index ${index} out of range [0, ${sys.inputs - 1}]`);
  }
}

/** Default time grid of a continuous response, extended by the longest delay. */
export function delayedTimeGrid(sys: DelayedStateSpace, n = 100): number[] {
  const base = defaultContinuousTimeGrid(sys.A, n);
  const extra = longestDelay(sys);
  return extra === 0 ? base : controlLinspace(0, base[base.length - 1] + extra, n, true);
}

/** Rows that hold the input `index` at one, everywhere or in the first sample only. */
const unitInput = (count: number, inputs: number, index: number, pulse: boolean): number[][] =>
  Array.from({ length: count }, (_, k) =>
    Array.from({ length: inputs }, (_2, j) => (j === index && (!pulse || k === 0) ? 1 : 0))
  );

/** Unit step response of a model with delays. */
export function delayedStep(
  sys: DelayedStateSpace,
  tInput?: ControlVectorInput,
  n = 100,
  x0?: ControlVectorInput,
  input = 0
): ControlTimeResponseResult {
  checkInputIndex(sys, input, 'step');
  const t =
    tInput !== undefined
      ? toFiniteVector(tInput, 'step')
      : sys.dt === 0
        ? delayedTimeGrid(sys, n)
        : controlLinspace(0, n * sys.dt, n, false);
  const U = unitInput(t.length, sys.inputs, input, false);
  return sys.dt === 0 ? delayedLsim(sys, U, t, x0, false) : delayedDlsim(sys, sys.dt, U, t, x0);
}

/** Unit impulse (continuous) or pulse (discrete) response of a model with delays. */
export function delayedImpulse(
  sys: DelayedStateSpace,
  tInput?: ControlVectorInput,
  n = 100,
  x0Input?: ControlVectorInput,
  input = 0
): ControlTimeResponseResult {
  checkInputIndex(sys, input, 'impulse');
  if (sys.dt > 0) {
    const t =
      tInput !== undefined
        ? toFiniteVector(tInput, 'dimpulse')
        : controlLinspace(0, n * sys.dt, n, false);
    return delayedDlsim(sys, sys.dt, unitInput(t.length, sys.inputs, input, true), t, x0Input);
  }
  const t = tInput !== undefined ? toFiniteVector(tInput, 'impulse') : delayedTimeGrid(sys, n);
  if (t.length === 0) return { t: [], y: [], x: [] };
  const { y, x } = freeResponse(sys, t, normalizeX0(x0Input, sys.A.length, 'impulse'));
  const tau = channelDelays(sys);
  // The impulse sets the state to B(:, input) when it arrives; D gives no finite sample.
  const runs = sampleShifted(
    sys,
    t,
    shiftsOf(sys, tau, input),
    () => new Array<number>(sys.inputs).fill(0),
    sys.B.map((row) => row[input]),
    false
  );
  addShifted(sys, tau, input, runs, y, x);
  return packResponse(t, y, x);
}

/** Zero-input response of a model with delays from the state `x0`. */
export function delayedInitial(
  sys: DelayedStateSpace,
  x0Input: ControlVectorInput,
  tInput?: ControlVectorInput,
  n = 100
): ControlTimeResponseResult {
  const x0 = normalizeX0(x0Input, sys.A.length, 'initial');
  if (sys.dt > 0) {
    const t =
      tInput !== undefined
        ? toFiniteVector(tInput, 'initial')
        : controlLinspace(0, n * sys.dt, n, false);
    return delayedDlsim(sys, sys.dt, zerosMat(t.length, sys.inputs), t, x0);
  }
  const t = tInput !== undefined ? toFiniteVector(tInput, 'initial') : delayedTimeGrid(sys, n);
  if (t.length === 0) return { t: [], y: [], x: [] };
  const { y, x } = freeResponse(sys, t, x0);
  return packResponse(t, y, x);
}
