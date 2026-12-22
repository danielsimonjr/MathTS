/**
 * Internal pure frequency-response (`freqs`, `freqresp`, `dfreqresp`, `bode`,
 * `dbode`) and time-domain simulation (`lsim`, `dlsim`, `step`, `dstep`,
 * `impulse`, `dimpulse`, `initial`) kernels shared by LTI models and public
 * functions.
 *
 * @packageDocumentation
 */

import type {
  BodeResult,
  ComplexPoint,
  ControlVectorInput,
  FreqRespResult,
  NormalizedStateSpace,
  ControlTimeResponseResult,
} from './types.js';
import {
  cAbs,
  cArg,
  matrixEigvals,
  matrixExp,
  toFiniteVector,
  unwrapRadians,
  zerosMat,
} from './linalg-helpers.js';
import { evalRationalComplex, evalZpkComplex, evalfrSsRaw } from './kernels-analysis.js';

// ---------------------------------------------------------------------------
// Default frequency and time grids (matching SciPy 1.18.1)
// ---------------------------------------------------------------------------

/** Linearly spaced grid matching `numpy.controlLinspace`. */
export function controlLinspace(
  start: number,
  stop: number,
  num: number,
  endpoint = true
): number[] {
  if (!Number.isInteger(num) || num < 0) {
    throw new RangeError(`controlLinspace: num must be a non-negative integer, got ${num}`);
  }
  if (num === 0) return [];
  if (num === 1) return [start];
  const div = endpoint ? num - 1 : num;
  const step = (stop - start) / div;
  const out = new Array<number>(num);
  for (let i = 0; i < num; i++) out[i] = start + step * i;
  if (endpoint) out[num - 1] = stop;
  return out;
}

/** Logarithmically spaced grid `10^start..10^stop` matching `numpy.controlLogspace`. */
export function controlLogspace(startExp: number, stopExp: number, num: number): number[] {
  return controlLinspace(startExp, stopExp, num, true).map((e) => Math.pow(10, e));
}

/**
 * Default continuous-time frequency grid matching SciPy `scipy.signal.freqs` / `freqresp` / `bode`:
 * spans one decade below the smallest nonzero finite root magnitude to one decade above the largest.
 */
export function defaultContinuousFreqGrid(
  zeros: readonly ComplexPoint[],
  poles: readonly ComplexPoint[],
  n: number
): number[] {
  if (!Number.isInteger(n) || n <= 0) {
    throw new RangeError(`frequency grid: n must be a positive integer, got ${n}`);
  }
  const mags: number[] = [];
  for (const r of zeros) {
    const m = cAbs(r);
    if (m > 0 && Number.isFinite(m)) mags.push(m);
  }
  for (const r of poles) {
    const m = cAbs(r);
    if (m > 0 && Number.isFinite(m)) mags.push(m);
  }
  if (mags.length === 0) {
    return controlLogspace(-1, 1, n);
  }
  const minMag = Math.min(...mags);
  const maxMag = Math.max(...mags);
  const lo = Math.floor(Math.log10(minMag)) - 1;
  const hi = Math.ceil(Math.log10(maxMag)) + 1;
  return controlLogspace(lo, hi, n);
}

/**
 * Default continuous-time simulation grid matching `scipy.signal._ltisys._default_response_times`.
 */
export function defaultContinuousTimeGrid(A: readonly (readonly number[])[], n = 100): number[] {
  if (!Number.isInteger(n) || n <= 0) {
    throw new RangeError(`time grid: n must be a positive integer, got ${n}`);
  }
  if (A.length === 0) {
    return controlLinspace(0, 7, n, true);
  }
  const vals = matrixEigvals(A);
  let r = Number.POSITIVE_INFINITY;
  for (const v of vals) {
    const ar = Math.abs(v.re);
    if (ar < r) r = ar;
  }
  if (!Number.isFinite(r) || r === 0) {
    r = 1;
  }
  const tc = 1 / r;
  return controlLinspace(0, 7 * tc, n, true);
}

// ---------------------------------------------------------------------------
// Frequency-response kernels
// ---------------------------------------------------------------------------

/** Evaluate continuous frequency response `B(jw)/A(jw)` matching `scipy.signal.freqs`. */
export function freqsRaw(
  b: readonly number[],
  a: readonly number[],
  worN?: number | ControlVectorInput,
  zeros?: readonly ComplexPoint[],
  poles?: readonly ComplexPoint[]
): FreqRespResult {
  let w: number[];
  if (worN === undefined) {
    w = defaultContinuousFreqGrid(zeros ?? [], poles ?? [], 200);
  } else if (typeof worN === 'number') {
    if (!Number.isInteger(worN) || worN <= 0) {
      throw new RangeError(
        `freqs: worN must be a positive integer or frequency array, got ${worN}`
      );
    }
    w = defaultContinuousFreqGrid(zeros ?? [], poles ?? [], worN);
  } else {
    w = toFiniteVector(worN, 'freqs');
  }
  const H = w.map((omega) => evalRationalComplex(b, a, { re: 0, im: omega }));
  return { w, H };
}

/** Evaluate continuous frequency response from a ZPK specification. */
export function freqrespZpkRaw(
  zeros: readonly ComplexPoint[],
  poles: readonly ComplexPoint[],
  gain: number,
  wInput?: ControlVectorInput,
  n = 10000
): FreqRespResult {
  const w =
    wInput !== undefined
      ? toFiniteVector(wInput, 'freqresp')
      : defaultContinuousFreqGrid(zeros, poles, n);
  const H = w.map((omega) => evalZpkComplex(zeros, poles, gain, { re: 0, im: omega }));
  return { w, H };
}

/** Evaluate continuous SISO frequency response from a state-space model. */
export function freqrespSsRaw(
  sys: NormalizedStateSpace,
  wInput?: ControlVectorInput,
  n = 10000
): FreqRespResult {
  const poles = matrixEigvals(sys.A);
  const w =
    wInput !== undefined
      ? toFiniteVector(wInput, 'freqresp')
      : defaultContinuousFreqGrid([], poles, n);
  const H = w.map((omega) => {
    try {
      return evalfrSsRaw(sys, { re: 0, im: omega })[0][0];
    } catch {
      return { re: Number.NaN, im: Number.NaN };
    }
  });
  return { w, H };
}

/** Evaluate discrete frequency response `H(e^{jw})` (with `w` in rad/sample) from TF `(num, den)`. */
export function dfreqrespTfRaw(
  num: readonly number[],
  den: readonly number[],
  wInput?: ControlVectorInput,
  n = 10000,
  whole = false
): FreqRespResult {
  const w =
    wInput !== undefined
      ? toFiniteVector(wInput, 'dfreqresp')
      : controlLinspace(0, whole ? 2 * Math.PI : Math.PI, n, false);
  const H = w.map((omega) =>
    evalRationalComplex(num, den, { re: Math.cos(omega), im: Math.sin(omega) })
  );
  return { w, H };
}

/** Evaluate discrete frequency response `H(e^{jw})` from ZPK `(zeros, poles, gain)`. */
export function dfreqrespZpkRaw(
  zeros: readonly ComplexPoint[],
  poles: readonly ComplexPoint[],
  gain: number,
  wInput?: ControlVectorInput,
  n = 10000,
  whole = false
): FreqRespResult {
  const w =
    wInput !== undefined
      ? toFiniteVector(wInput, 'dfreqresp')
      : controlLinspace(0, whole ? 2 * Math.PI : Math.PI, n, false);
  const H = w.map((omega) =>
    evalZpkComplex(zeros, poles, gain, { re: Math.cos(omega), im: Math.sin(omega) })
  );
  return { w, H };
}

/** Evaluate discrete SISO frequency response `H(e^{jw})` from state space. */
export function dfreqrespSsRaw(
  sys: NormalizedStateSpace,
  wInput?: ControlVectorInput,
  n = 10000,
  whole = false
): FreqRespResult {
  const w =
    wInput !== undefined
      ? toFiniteVector(wInput, 'dfreqresp')
      : controlLinspace(0, whole ? 2 * Math.PI : Math.PI, n, false);
  const H = w.map((omega) => {
    try {
      return evalfrSsRaw(sys, { re: Math.cos(omega), im: Math.sin(omega) })[0][0];
    } catch {
      return { re: Number.NaN, im: Number.NaN };
    }
  });
  return { w, H };
}

/** Convert complex frequency response `{ w, H }` to Bode `{ w, mag (dB), phase (deg unwrapped) }`. */
export function freqRespToBode(w: readonly number[], H: readonly ComplexPoint[]): BodeResult {
  const mag = H.map((h) => {
    const r = cAbs(h);
    return r === 0 ? Number.NEGATIVE_INFINITY : 20 * Math.log10(r);
  });
  const rawAngles = H.map((h) => cArg(h));
  const unwrapped = unwrapRadians(rawAngles);
  const radToDeg = 180 / Math.PI;
  const phase = unwrapped.map((a) => a * radToDeg);
  return { w: w.slice(), mag, phase };
}

// ---------------------------------------------------------------------------
// Time-domain simulation kernels (FOH/ZOH continuous + exact discrete)
// ---------------------------------------------------------------------------

/** Normalize input trajectory `u` into `N x m` matrix (`u` can be 1D for SISO or 2D `N x m`). */
export function normalizeInputTrajectory(
  u: ControlVectorInput | readonly (readonly number[])[],
  expectedSteps: number,
  expectedInputs: number,
  name: string
): number[][] {
  if (u instanceof Float64Array) {
    if (expectedInputs !== 1) {
      throw new RangeError(
        `${name}: 1D input trajectory requires 1 system input (got ${expectedInputs})`
      );
    }
    const vec = toFiniteVector(u, name);
    if (vec.length !== expectedSteps) {
      throw new RangeError(
        `${name}: u length (${vec.length}) must match t length (${expectedSteps})`
      );
    }
    return vec.map((v) => [v]);
  }
  if (!Array.isArray(u)) {
    throw new TypeError(`${name}: input u must be an array or Float64Array`);
  }
  if (u.length === 0) {
    if (expectedSteps !== 0) {
      throw new RangeError(`${name}: u length (0) must match t length (${expectedSteps})`);
    }
    return [];
  }
  const first = u[0];
  if (typeof first === 'number') {
    if (expectedInputs !== 1) {
      throw new RangeError(
        `${name}: 1D input trajectory requires 1 system input (got ${expectedInputs})`
      );
    }
    const vec = toFiniteVector(u as readonly number[], name);
    if (vec.length !== expectedSteps) {
      throw new RangeError(
        `${name}: u length (${vec.length}) must match t length (${expectedSteps})`
      );
    }
    return vec.map((v) => [v]);
  }
  if (Array.isArray(first)) {
    if (u.length !== expectedSteps) {
      throw new RangeError(
        `${name}: u row count (${u.length}) must match t length (${expectedSteps})`
      );
    }
    const out: number[][] = new Array(u.length);
    for (let k = 0; k < u.length; k++) {
      const row = u[k];
      if (!Array.isArray(row) || row.length !== expectedInputs) {
        throw new RangeError(
          `${name}: u row ${k} must have length ${expectedInputs} (matching system inputs)`
        );
      }
      const copy = new Array<number>(expectedInputs);
      for (let j = 0; j < expectedInputs; j++) {
        const v = row[j];
        if (typeof v !== 'number') {
          throw new TypeError(`${name}: u entries must be numbers`);
        }
        if (!Number.isFinite(v)) {
          throw new RangeError(`${name}: u contains non-finite value at (${k}, ${j})`);
        }
        copy[j] = v;
      }
      out[k] = copy;
    }
    return out;
  }
  throw new TypeError(`${name}: input u must be a 1D or 2D numeric array`);
}

/** Validate and normalize initial state `x0` (defaulting to all zeros of length `n`). */
export function normalizeX0(x0: ControlVectorInput | undefined, n: number, name: string): number[] {
  if (x0 === undefined) return new Array<number>(n).fill(0);
  const vec = toFiniteVector(x0, name);
  if (vec.length !== n) {
    throw new RangeError(`${name}: x0 length (${vec.length}) must match state dimension (${n})`);
  }
  return vec;
}

/** Format raw `N x p` output matrix as `number[]` for single-output or `number[][]` for multi-output. */
function formatOutput(yMat: number[][], outputs: number): number[] | number[][] {
  if (outputs === 1) {
    return yMat.map((row) => row[0]);
  }
  return yMat;
}

/** Compute output `y = C x + D u` at a single time step. */
function evalOutputStep(
  C: readonly (readonly number[])[],
  D: readonly (readonly number[])[],
  x: readonly number[],
  u: readonly number[],
  outputs: number,
  states: number,
  inputs: number
): number[] {
  const y = new Array<number>(outputs).fill(0);
  for (let i = 0; i < outputs; i++) {
    let acc = 0;
    for (let j = 0; j < states; j++) acc += C[i][j] * x[j];
    for (let j = 0; j < inputs; j++) acc += D[i][j] * u[j];
    y[i] = acc;
  }
  return y;
}

/**
 * Continuous-time linear simulation using exact First-Order Hold (`interp = true`)
 * or exact Zero-Order Hold (`interp = false`) via Padé-13 matrix exponential,
 * matching `scipy.signal.lsim`.
 */
export function lsimContinuousRaw(
  sys: NormalizedStateSpace,
  uInput: ControlVectorInput | readonly (readonly number[])[],
  tInput: ControlVectorInput,
  x0Input?: ControlVectorInput,
  interp = true
): ControlTimeResponseResult {
  const t = toFiniteVector(tInput, 'lsim');
  const N = t.length;
  for (let k = 1; k < N; k++) {
    if (t[k] < t[k - 1]) {
      throw new RangeError('lsim: time vector t must be non-decreasing');
    }
  }
  const n = sys.A.length;
  const p = sys.D.length;
  const m = p > 0 ? sys.D[0].length : 0;
  const U = normalizeInputTrajectory(uInput, N, m, 'lsim');
  const x0 = normalizeX0(x0Input, n, 'lsim');

  if (N === 0) {
    return { t: [], y: p === 1 ? [] : [], x: [] };
  }

  const X: number[][] = new Array(N);
  const Y: number[][] = new Array(N);
  let xCur = x0.slice();
  X[0] = xCur.slice();
  Y[0] = evalOutputStep(sys.C, sys.D, xCur, U[0], p, n, m);

  if (n === 0) {
    for (let k = 1; k < N; k++) {
      X[k] = [];
      Y[k] = evalOutputStep(sys.C, sys.D, [], U[k], p, 0, m);
    }
    return { t, y: formatOutput(Y, p), x: X };
  }

  let cachedDt = Number.NaN;
  let E00: number[][] = [];
  let E01: number[][] = [];
  let E02: number[][] = [];

  for (let k = 0; k < N - 1; k++) {
    const dt = t[k + 1] - t[k];
    if (dt === 0) {
      X[k + 1] = xCur.slice();
      Y[k + 1] = evalOutputStep(sys.C, sys.D, xCur, U[k + 1], p, n, m);
      continue;
    }

    if (!(Math.abs(dt - cachedDt) <= 1e-12 * Math.max(1, Math.abs(dt)))) {
      cachedDt = dt;
      if (interp) {
        // Augmented (n + 2m) x (n + 2m) matrix:
        // d/ds [x; u; du] = [[A*dt, B*dt, 0], [0, 0, I_m], [0, 0, 0]] [x; u; du]
        const dim = n + 2 * m;
        const M = zerosMat(dim, dim);
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < n; j++) M[i][j] = sys.A[i][j] * dt;
          for (let j = 0; j < m; j++) M[i][n + j] = sys.B[i][j] * dt;
        }
        for (let j = 0; j < m; j++) M[n + j][n + m + j] = 1;
        const E = matrixExp(M);
        E00 = E.slice(0, n).map((r) => r.slice(0, n));
        E01 = E.slice(0, n).map((r) => r.slice(n, n + m));
        E02 = E.slice(0, n).map((r) => r.slice(n + m, n + 2 * m));
      } else {
        const dim = n + m;
        const M = zerosMat(dim, dim);
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < n; j++) M[i][j] = sys.A[i][j] * dt;
          for (let j = 0; j < m; j++) M[i][n + j] = sys.B[i][j] * dt;
        }
        const E = matrixExp(M);
        E00 = E.slice(0, n).map((r) => r.slice(0, n));
        E01 = E.slice(0, n).map((r) => r.slice(n, n + m));
        E02 = [];
      }
    }

    const xNext = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i++) {
      let acc = 0;
      for (let j = 0; j < n; j++) acc += E00[i][j] * xCur[j];
      for (let j = 0; j < m; j++) acc += E01[i][j] * U[k][j];
      if (interp) {
        for (let j = 0; j < m; j++) acc += E02[i][j] * (U[k + 1][j] - U[k][j]);
      }
      xNext[i] = acc;
    }
    xCur = xNext;
    X[k + 1] = xCur.slice();
    Y[k + 1] = evalOutputStep(sys.C, sys.D, xCur, U[k + 1], p, n, m);
  }

  return { t, y: formatOutput(Y, p), x: X };
}

/** Discrete-time linear simulation `x[k+1] = A x[k] + B u[k]`, `y[k] = C x[k] + D u[k]`. */
export function dlsimRaw(
  sys: NormalizedStateSpace,
  dt: number,
  uInput: ControlVectorInput | readonly (readonly number[])[],
  tInput?: ControlVectorInput,
  x0Input?: ControlVectorInput
): ControlTimeResponseResult {
  const n = sys.A.length;
  const p = sys.D.length;
  const m = p > 0 ? sys.D[0].length : 0;
  const steps =
    uInput instanceof Float64Array ? uInput.length : Array.isArray(uInput) ? uInput.length : -1;
  if (steps < 0) {
    throw new TypeError('dlsim: input u must be an array or Float64Array');
  }
  const t =
    tInput !== undefined
      ? toFiniteVector(tInput, 'dlsim')
      : controlLinspace(0, steps * dt, steps, false);
  const U = normalizeInputTrajectory(uInput, t.length, m, 'dlsim');
  const x0 = normalizeX0(x0Input, n, 'dlsim');
  const N = t.length;

  const X: number[][] = new Array(N);
  const Y: number[][] = new Array(N);
  let xCur = x0.slice();

  for (let k = 0; k < N; k++) {
    X[k] = xCur.slice();
    Y[k] = evalOutputStep(sys.C, sys.D, xCur, U[k], p, n, m);
    if (k + 1 < N && n > 0) {
      const xNext = new Array<number>(n).fill(0);
      for (let i = 0; i < n; i++) {
        let acc = 0;
        for (let j = 0; j < n; j++) acc += sys.A[i][j] * xCur[j];
        for (let j = 0; j < m; j++) acc += sys.B[i][j] * U[k][j];
        xNext[i] = acc;
      }
      xCur = xNext;
    }
  }

  return { t, y: formatOutput(Y, p), x: X };
}

/** Continuous-time unit step response for a selected input channel (default `0`). */
export function stepContinuousRaw(
  sys: NormalizedStateSpace,
  tInput?: ControlVectorInput,
  n = 100,
  x0Input?: ControlVectorInput,
  inputIndex = 0
): ControlTimeResponseResult {
  const m = sys.D.length > 0 ? sys.D[0].length : 0;
  if (!Number.isInteger(inputIndex) || inputIndex < 0 || inputIndex >= m) {
    throw new RangeError(`step: input index ${inputIndex} out of range [0, ${m - 1}]`);
  }
  const t =
    tInput !== undefined ? toFiniteVector(tInput, 'step') : defaultContinuousTimeGrid(sys.A, n);
  const U: number[][] = Array.from({ length: t.length }, () => {
    const row = new Array<number>(m).fill(0);
    row[inputIndex] = 1;
    return row;
  });
  return lsimContinuousRaw(sys, U, t, x0Input, false);
}

/** Discrete-time unit step response for a selected input channel (default `0`). */
export function dstepRaw(
  sys: NormalizedStateSpace,
  dt: number,
  tInput?: ControlVectorInput,
  n = 100,
  x0Input?: ControlVectorInput,
  inputIndex = 0
): ControlTimeResponseResult {
  const m = sys.D.length > 0 ? sys.D[0].length : 0;
  if (!Number.isInteger(inputIndex) || inputIndex < 0 || inputIndex >= m) {
    throw new RangeError(`dstep: input index ${inputIndex} out of range [0, ${m - 1}]`);
  }
  const t =
    tInput !== undefined ? toFiniteVector(tInput, 'dstep') : controlLinspace(0, n * dt, n, false);
  const U: number[][] = Array.from({ length: t.length }, () => {
    const row = new Array<number>(m).fill(0);
    row[inputIndex] = 1;
    return row;
  });
  return dlsimRaw(sys, dt, U, t, x0Input);
}

/** Continuous-time unit impulse response (`x(0+) = B[:, input] + x0`, `u = 0`), matching `scipy.signal.impulse`. */
export function impulseContinuousRaw(
  sys: NormalizedStateSpace,
  tInput?: ControlVectorInput,
  n = 100,
  x0Input?: ControlVectorInput,
  inputIndex = 0
): ControlTimeResponseResult {
  const states = sys.A.length;
  const m = sys.D.length > 0 ? sys.D[0].length : 0;
  if (!Number.isInteger(inputIndex) || inputIndex < 0 || inputIndex >= m) {
    throw new RangeError(`impulse: input index ${inputIndex} out of range [0, ${m - 1}]`);
  }
  const t =
    tInput !== undefined ? toFiniteVector(tInput, 'impulse') : defaultContinuousTimeGrid(sys.A, n);
  const baseX0 = normalizeX0(x0Input, states, 'impulse');
  const xInit = baseX0.map((v, i) => v + (states > 0 ? sys.B[i][inputIndex] : 0));
  const U = zerosMat(t.length, m);
  return lsimContinuousRaw(sys, U, t, xInit, false);
}

/** Discrete-time unit pulse response (`u[0] = 1`, `u[k>0] = 0`), matching `scipy.signal.dimpulse`. */
export function dimpulseRaw(
  sys: NormalizedStateSpace,
  dt: number,
  tInput?: ControlVectorInput,
  n = 100,
  x0Input?: ControlVectorInput,
  inputIndex = 0
): ControlTimeResponseResult {
  const m = sys.D.length > 0 ? sys.D[0].length : 0;
  if (!Number.isInteger(inputIndex) || inputIndex < 0 || inputIndex >= m) {
    throw new RangeError(`dimpulse: input index ${inputIndex} out of range [0, ${m - 1}]`);
  }
  const t =
    tInput !== undefined
      ? toFiniteVector(tInput, 'dimpulse')
      : controlLinspace(0, n * dt, n, false);
  const U = zerosMat(t.length, m);
  if (t.length > 0) U[0][inputIndex] = 1;
  return dlsimRaw(sys, dt, U, t, x0Input);
}

/** Zero-input initial-condition response from initial state `x0` (continuous or discrete). */
export function initialRaw(
  sys: NormalizedStateSpace,
  dt: number,
  x0Input: ControlVectorInput,
  tInput?: ControlVectorInput,
  n = 100
): ControlTimeResponseResult {
  const states = sys.A.length;
  const m = sys.D.length > 0 ? sys.D[0].length : 0;
  const x0 = normalizeX0(x0Input, states, 'initial');
  if (dt === 0) {
    const t =
      tInput !== undefined
        ? toFiniteVector(tInput, 'initial')
        : defaultContinuousTimeGrid(sys.A, n);
    const U = zerosMat(t.length, m);
    return lsimContinuousRaw(sys, U, t, x0, false);
  }
  const t =
    tInput !== undefined ? toFiniteVector(tInput, 'initial') : controlLinspace(0, n * dt, n, false);
  const U = zerosMat(t.length, m);
  return dlsimRaw(sys, dt, U, t, x0);
}
