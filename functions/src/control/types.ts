/**
 * Public type definitions for LTI control systems, frequency/time responses,
 * interconnection, and classical/modern controller design.
 *
 * @packageDocumentation
 */

import type { Complex } from '@danielsimonjr/mathts-core';
import type { NativeMatrixInput } from '../matrix-functions/acceleration/native-matrix-rows.js';
import type { DiscretizeMethod, StateSpace } from '@danielsimonjr/mathts-signal/internal';

export type { DiscretizeMethod, StateSpace };

/** Plain complex number `{ re, im }` used for poles, zeros, and frequency responses. */
export interface ComplexPoint {
  /** Real part. */
  re: number;
  /** Imaginary part. */
  im: number;
}

/** Input accepted as a real or complex root/scalar value. */
export type ControlComplexInput = number | Complex | ComplexPoint;

/** Matrix input accepted by control functions (nested array or MathTS matrix). */
export type ControlMatrixInput = NativeMatrixInput<readonly (readonly number[])[]>;

/** Vector input accepted by control functions (array or typed array). */
export type ControlVectorInput = readonly number[] | Float64Array;

/** Supported LTI model representation tags. */
export type LtiModelType = 'tf' | 'ss' | 'zpk';

/** Metadata and timing options shared by all LTI model constructors and factories. */
export interface LtiSystemOptions {
  /**
   * Sample period (`0` or `null` for continuous-time; positive finite number for discrete-time).
   * Alias: `Ts`.
   */
  dt?: number | null;
  /** MATLAB-style alias for {@link dt}. */
  Ts?: number | null;
  /** Optional system name. */
  name?: string;
  /** Optional input channel names. */
  inputName?: readonly string[];
  /** Optional output channel names. */
  outputName?: readonly string[];
  /** Optional state names (for state-space models). */
  stateName?: readonly string[];
  /** Optional per-input transport delays (seconds for continuous, samples for discrete). */
  inputDelay?: readonly number[];
  /** Optional per-output transport delays (seconds for continuous, samples for discrete). */
  outputDelay?: readonly number[];
  /** Optional I/O delay matrix (`outputs x inputs`). */
  ioDelay?: readonly (readonly number[])[];
}

/** Plain continuous-time SciPy-style system tuple: `(num, den)`, `(z, p, k)`, or `(A, B, C, D)`. */
export type ContinuousLtiTuple =
  | readonly [ControlVectorInput, ControlVectorInput]
  | readonly [readonly ControlComplexInput[], readonly ControlComplexInput[], number]
  | readonly [ControlMatrixInput, ControlMatrixInput, ControlMatrixInput, ControlMatrixInput];

/** Plain discrete-time SciPy-style system tuple with trailing `dt`. */
export type DiscreteLtiTuple =
  | readonly [ControlVectorInput, ControlVectorInput, number]
  | readonly [readonly ControlComplexInput[], readonly ControlComplexInput[], number, number]
  | readonly [
      ControlMatrixInput,
      ControlMatrixInput,
      ControlMatrixInput,
      ControlMatrixInput,
      number,
    ];

/** Plain state-space record with optional sample period `dt`. */
export interface StateSpaceRecord {
  /** State matrix (`n x n`). */
  A: ControlMatrixInput;
  /** Input matrix (`n x m`). */
  B: ControlMatrixInput;
  /** Output matrix (`p x n`). */
  C: ControlMatrixInput;
  /** Feedthrough matrix (`p x m`). */
  D: ControlMatrixInput;
  /** Optional sample period (`0` for continuous, `> 0` for discrete). */
  dt?: number | null;
}

/** Result of {@link abcdNormalize} / {@link abcd_normalize}. */
export interface NormalizedStateSpace {
  /** State matrix (`n x n`). */
  A: number[][];
  /** Input matrix (`n x m`). */
  B: number[][];
  /** Output matrix (`p x n`). */
  C: number[][];
  /** Feedthrough matrix (`p x m`). */
  D: number[][];
}

/** Result of {@link ss2zpk}. */
export interface ZpkRecord {
  /** System zeros. */
  z: ComplexPoint[];
  /** System poles. */
  p: ComplexPoint[];
  /** System gain. */
  k: number;
}

/** Result of {@link freqresp}, {@link dfreqresp}, and {@link freqs}. */
export interface FreqRespResult {
  /** Frequencies (`rad/s` for continuous `freqresp`/`freqs`, `rad/sample` for discrete `dfreqresp`). */
  w: number[];
  /** Complex frequency response values `H(jw)` or `H(e^{jw})`. */
  H: ComplexPoint[];
}

/** Result of {@link bode} and {@link dbode}. */
export interface BodeResult {
  /** Frequencies (`rad/s`). */
  w: number[];
  /** Magnitude response in decibels (`20 * log10(|H|)`). */
  mag: number[];
  /** Unwrapped phase response in degrees. */
  phase: number[];
}

/** Result of {@link damp}. */
export interface DampResult {
  /** Poles sorted by ascending natural frequency. */
  poles: ComplexPoint[];
  /** Undamped natural frequencies (`rad/s`). */
  wn: number[];
  /** Damping ratios (dimensionless). */
  zeta: number[];
  /** Time constants (`-1 / Re(s)` in seconds; `Infinity` for zero damping). */
  timeConstant: number[];
}

/** Result of {@link hinfNorm}. */
export interface HinfNormResult {
  /** Peak gain `||G||_inf` (`Infinity` if unstable or pole on stability boundary). */
  norm: number;
  /** Frequency (`rad/s`) where the peak gain is attained (`NaN` if unstable). */
  frequency: number;
}

/** Supported norm orders for {@link ltiNorm}. */
export type LtiNormType = 2 | typeof Infinity | 'inf' | 'Inf' | 'H2' | 'Hinf';

/** Result of {@link allmargin}. */
export interface AllMarginResult {
  /** Linear gain margins at each phase-crossover frequency. */
  gainMargin: number[];
  /** Phase-crossover frequencies (`rad/s`) where phase crosses `-180° (mod 360°)`. */
  gmFrequency: number[];
  /** Phase margins (degrees) at each gain-crossover frequency. */
  phaseMargin: number[];
  /** Gain-crossover frequencies (`rad/s`) where `|L| = 1`. */
  pmFrequency: number[];
  /** Delay margins (`seconds` continuous, `samples` discrete) at each gain crossover. */
  delayMargin: number[];
  /** Frequencies (`rad/s`) corresponding to each delay margin. */
  dmFrequency: number[];
  /** Whether the unity-negative-feedback closed loop `L / (1 + L)` is stable. */
  stable: boolean;
}

/** Result of {@link margin}. */
export interface MarginResult {
  /** Minimum gain margin (linear ratio; `Infinity` if no phase crossover). */
  gm: number;
  /** Minimum gain margin in decibels (`20 * log10(gm)`). */
  gmDb: number;
  /** Minimum phase margin in degrees (`Infinity` if no gain crossover). */
  pm: number;
  /** Phase-crossover frequency (`rad/s`) corresponding to `gm` (`NaN` if none). */
  wcg: number;
  /** Gain-crossover frequency (`rad/s`) corresponding to `pm` (`NaN` if none). */
  wcp: number;
  /** Whether the unity-negative-feedback closed loop is stable. */
  stable: boolean;
}

/** Options for {@link step}, {@link impulse}, {@link dstep}, {@link dimpulse}, and {@link initial}. */
export interface TimeResponseOptions {
  /** Explicit time vector. */
  t?: ControlVectorInput;
  /** Number of samples when `t` is omitted (default `100`). */
  n?: number;
  /** Initial state vector (default zero). */
  x0?: ControlVectorInput;
  /** Input channel index for multi-input systems (default `0`). */
  input?: number;
}

/** Options for {@link lsim}. */
export interface LsimOptions {
  /** Whether to use first-order hold (`true`, default) or zero-order hold (`false`) for continuous systems. */
  interp?: boolean;
}

/** Output of time-domain simulation functions (`step`, `impulse`, `initial`, `lsim`, `dstep`, `dimpulse`, `dlsim`, `stateResponse`). */
export interface ControlTimeResponseResult {
  /** Time vector. */
  t: number[];
  /** Output trajectory: `number[]` for SISO (or single-output), `number[][]` (`N x outputs`) for multi-output. */
  y: number[] | number[][];
  /** State trajectory (`N x states`). */
  x: number[][];
}

/** SISO-specialized time-domain response result. */
export interface SisoTimeResponseResult {
  /** Time vector. */
  t: number[];
  /** Output trajectory (`length N`). */
  y: number[];
  /** State trajectory (`N x states`). */
  x: number[][];
}

/** Options for {@link stepinfo}. */
export interface StepInfoOptions {
  /** Fractional settling-time tolerance around `yfinal` (default `0.02`, i.e., 2%). */
  settlingTimeThreshold?: number;
  /** Lower and upper fractional levels for rise time (default `[0.1, 0.9]`). */
  riseTimeLimits?: readonly [number, number];
  /** Final steady-state value override. */
  yfinal?: number;
  /** Initial value override. */
  yinit?: number;
}

/** Step-response performance characteristics returned by {@link stepinfo}. */
export interface StepInfoResult {
  /** Time to rise from the lower to upper fraction of `yfinal - yinit` (default 10% to 90%). */
  riseTime: number;
  /** Time after which `|y(t) - yfinal|` stays within threshold of `max(|y - yinit|)`. */
  transientTime: number;
  /** Time after which `|y(t) - yfinal|` stays within threshold of `|yfinal - yinit|`. */
  settlingTime: number;
  /** Minimum value of `y(t)` after the response has risen past the upper rise threshold. */
  settlingMin: number;
  /** Maximum value of `y(t)` after the response has risen past the upper rise threshold. */
  settlingMax: number;
  /** Percentage overshoot relative to `|yfinal - yinit|`. */
  overshoot: number;
  /** Percentage undershoot in the opposite direction of the step. */
  undershoot: number;
  /** Peak absolute value `max(|y(t)|)`. */
  peak: number;
  /** First time at which `peak` occurs. */
  peakTime: number;
}

/** Options for {@link lsiminfo}. */
export interface LsimInfoOptions {
  /** Fractional settling-time tolerance (default `0.02`, i.e., 2%). */
  settlingTimeThreshold?: number;
  /** Final steady-state value override (defaults to `y[y.length - 1]`). */
  yfinal?: number;
}

/** Linear-simulation characteristics returned by {@link lsiminfo}. */
export interface LsimInfoResult {
  /** Time after which `|y(t) - yfinal|` stays within `threshold * max(|y - yfinal|)`. */
  settlingTime: number;
  /** Minimum response value. */
  min: number;
  /** First time at which `min` occurs. */
  minTime: number;
  /** Maximum response value. */
  max: number;
  /** First time at which `max` occurs. */
  maxTime: number;
}

/** Result of {@link lqr} and {@link dlqr}. */
export interface LqrResult {
  /** Optimal state-feedback gain matrix `K` (`m x n`), with control law `u = -K x`. */
  K: number[][];
  /** Unique symmetric stabilizing solution `S` (`n x n`) of the algebraic Riccati equation. */
  S: number[][];
  /** Closed-loop eigenvalues of `A - B K`. */
  E: ComplexPoint[];
}

/** Method selection for {@link placePoles} / {@link place_poles}. */
export type PlacePolesMethod = 'YT' | 'KNV0';

/** Options for {@link placePoles} / {@link place_poles}. */
export interface PlacePolesOptions {
  /** Algorithm: `'YT'` (Yang-Tits, default) or `'KNV0'` (Kautsky-Nichols-Van Dooren). */
  method?: PlacePolesMethod;
  /** Relative convergence tolerance on determinant/conditioning improvement (default `1e-3`). */
  rtol?: number;
  /** Maximum number of optimization sweeps (default `30`). */
  maxiter?: number;
}

/** Result of {@link placePoles} / {@link place_poles}. */
export interface PlacePolesResult {
  /** State-feedback gain matrix `K` (`m x n`) such that `eig(A - B K) ≈ requestedPoles`. */
  gainMatrix: number[][];
  /** Actual eigenvalues of `A - B K`. */
  computedPoles: ComplexPoint[];
  /** Requested target poles. */
  requestedPoles: ComplexPoint[];
  /** Real eigenvector / block-eigenvector basis matrix `X` (`n x n`). */
  X: number[][];
  /** Achieved relative tolerance / stopping criterion value. */
  rtol: number;
  /** Number of optimization iterations performed. */
  nbIter: number;
}

/** Options for {@link systemsModelFeedbackConnect}. */
export interface FeedbackConnectOptions {
  /** Feedback sign: `-1` for negative feedback (default), `+1` for positive feedback. */
  sign?: 1 | -1;
}

/** Explicit index-based connection specification for {@link connect}. */
export interface ConnectIndexSpec {
  /**
   * Connection rows: each row `[inputIndex, ...signedOutputIndices]` uses 1-based indices
   * matching MATLAB `connect(sys, Q, inputs, outputs)` (e.g., `[1, -2]` sets `u_1 = -y_2`).
   */
  Q: readonly (readonly number[])[];
  /** 1-based indices of external input channels to retain. */
  inputs: readonly number[];
  /** 1-based indices of external output channels to retain. */
  outputs: readonly number[];
}

/** Explicit named-signal specification for {@link connect}. */
export interface ConnectNamedSpec {
  /** External input signal names to retain. */
  inputs: readonly string[];
  /** External output signal names to retain. */
  outputs: readonly string[];
  /**
   * Optional summing junction definitions such as `{ output: 'e', terms: [{ name: 'r', sign: 1 }, { name: 'y', sign: -1 }] }`.
   */
  sumBlocks?: readonly {
    /** Output signal name produced by the summing junction. */
    output: string;
    /** Signed input signals summed into `output`. */
    terms: readonly { name: string; sign: 1 | -1 }[];
  }[];
}
