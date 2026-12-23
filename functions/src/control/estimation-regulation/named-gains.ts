/**
 * Gain and regulator functions with Mathematica names, built on the MATLAB-style solvers:
 * `estimatorGains`, `lqEstimatorGains`, `discreteLQEstimatorGains`,
 * `discreteLQRegulatorGains`, `lqOutputRegulatorGains`, `stateOutputEstimator`,
 * `estimatorRegulator`, `lqgRegulator`, `fullInformationOutputRegulator`.
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import {
  addMat,
  eyeMat,
  hcatMat,
  matrixEigvals,
  mulMat,
  scaleMat,
  solveMatrixSystem,
  subMat,
  toFiniteMatrix,
  transposeMat,
  vcatMat,
  zerosMat,
} from '../linalg-helpers.js';
import { type WeightMatrixInput, placePoles, toWeightMatrix } from '../design.js';
import { type LtiModelInput, StateSpaceModel } from '../models.js';
import type { ComplexPoint, ControlComplexInput, ControlMatrixInput } from '../types.js';
import { toDesignModel } from '../system-kernels/model-access.js';
import {
  type EstimatorOptions,
  type KalmanOptions,
  type RegulatorOptions,
  channelIndices,
  estim,
  kalman,
  kalmd,
  lqrd,
  lqry,
  optimalRegulator,
  reg,
} from './regulators.js';

/** Weights `[Q, R]` or `[Q, R, P]` with the cross weight `P`. */
export type RegulatorWeights =
  | readonly [WeightMatrixInput, WeightMatrixInput]
  | readonly [WeightMatrixInput, WeightMatrixInput, ControlMatrixInput];

/** Noise covariances `[W, V]` or `[W, V, H]` with the cross covariance `H`. */
export type NoiseCovariances = RegulatorWeights;

/** Options of {@link lqEstimatorGains}. */
export interface LqEstimatorOptions extends Omit<KalmanOptions, 'type'> {
  /**
   * Discrete time only: gain of the one-step prediction `x[n+1|n]` (`'prediction'`, default) or
   * of the filtered estimate `x[n|n]` (`'current'`).
   */
  method?: 'prediction' | 'current';
}

/** Regulator with its closed loop. */
export interface RegulatorDesign {
  /** Regulator from `[u_known; y]` to `u`; close the loop with positive feedback. */
  regulator: StateSpaceModel;
  /** Closed loop with the states of plant and estimator. */
  closedLoopSystem: StateSpaceModel;
  /** Poles of the closed loop. */
  closedLoopPoles: ComplexPoint[];
}

/** Result of {@link lqgRegulator}. */
export interface LqgRegulatorDesign extends RegulatorDesign {
  /** Optimal state-feedback gain. */
  regulatorGains: number[][];
  /** Optimal estimator gain. */
  estimatorGains: number[][];
}

/** How {@link fullInformationOutputRegulator} finds its stabilizing gain. */
export type OutputRegulatorSpec =
  | { poles: readonly ControlComplexInput[] }
  | { weights: RegulatorWeights }
  | { gains: ControlMatrixInput };

/** Options of {@link fullInformationOutputRegulator}. */
export interface OutputRegulatorOptions {
  /** Zero-based control inputs; the other inputs carry the exogenous signals (default: the first ones). */
  controls?: readonly number[];
}

/** Result of {@link fullInformationOutputRegulator}. */
export interface OutputRegulatorResult {
  /** Stabilizing state-feedback gain `K`. */
  K: number[][];
  /** Exogenous feedforward gain `L = Gamma + K Pi`: `u = -K x + L w`. */
  L: number[][];
  /** Steady-state map `x = Pi w`. */
  Pi: number[][];
  /** Steady-state control `u = Gamma w`. */
  Gamma: number[][];
  /** Poles of `A - B K`. */
  poles: ComplexPoint[];
}

function readPair(
  value: RegulatorWeights,
  label: string,
  name: string
): [WeightMatrixInput, WeightMatrixInput, ControlMatrixInput | undefined] {
  if (!Array.isArray(value) || (value.length !== 2 && value.length !== 3)) {
    throw new TypeError(`${name}: ${label} must be [first, second] or [first, second, cross]`);
  }
  return [value[0], value[1], value[2]];
}

/**
 * Estimator gain by pole placement (Mathematica `EstimatorGains`).
 *
 * Returns `L` such that `A - L C` has the given poles.
 *
 * @param sys - Observable plant
 * @param poles - Desired estimator poles
 * @param sensors - Zero-based measured outputs (default: all)
 * @returns Gain (`n x sensors`)
 *
 * @example
 * estimatorGains(ss([[0, 1], [0, 0]], [[0], [1]], [[1, 0]], [[0]]), [-1, -2]); // => [[3], [2]]
 */
export function estimatorGains(
  sys: LtiModelInput,
  poles: readonly ControlComplexInput[],
  sensors?: readonly number[]
): number[][] {
  const name = 'estimatorGains';
  const g = toDesignModel(sys, name);
  const all = Array.from({ length: g.outputs }, (_, i) => i);
  const idx = channelIndices(sensors, g.outputs, all, 'sensors', name);
  if (g.states === 0 || idx.length === 0) {
    throw new RangeError('estimatorGains: the plant needs states and at least one sensor');
  }
  const Ct = transposeMat(idx.map((i) => g.C[i]));
  return transposeMat(placePoles(transposeMat(g.A), Ct, poles).gainMatrix);
}

/**
 * Optimal estimator gain (Mathematica `LQEstimatorGains`).
 *
 * The plant is `x' = A x + B u + G w`, `y = C x + D u + H w + v`. By default every input is
 * process noise; `known` lists the deterministic inputs.
 *
 * @param sys - Plant with inputs `u` and `w`
 * @param noise - Covariances `[W, V]` or `[W, V, H]` of `w`, `v` and their cross covariance
 * @param options - `{ sensors, known, method }`
 * @returns Gain (`n x sensors`)
 *
 * @example
 * lqEstimatorGains(ss([[-1]], [[1]], [[1]], [[0]]), [[[1]], [[1]]]); // => [[sqrt(2) - 1]]
 */
export function lqEstimatorGains(
  sys: LtiModelInput,
  noise: NoiseCovariances,
  options: LqEstimatorOptions = {}
): number[][] {
  const name = 'lqEstimatorGains';
  const g = toDesignModel(sys, name);
  const [W, V, H] = readPair(noise, 'the noise covariances', name);
  const method = options.method ?? 'prediction';
  if (method !== 'prediction' && method !== 'current') {
    throw new RangeError(
      `${name}: method must be 'prediction' or 'current', got '${String(method)}'`
    );
  }
  const res = kalman(g, W, V, H, { sensors: options.sensors, known: options.known ?? [] });
  if (method === 'prediction') return res.L;
  if (res.Mx === undefined) {
    throw new RangeError(`${name}: method 'current' applies to discrete-time systems only`);
  }
  return res.Mx;
}

/**
 * Estimator gain of the sampled system for continuous noise (Mathematica
 * `DiscreteLQEstimatorGains`).
 *
 * @param sys - Continuous plant with inputs `u` and `w`
 * @param noise - Noise intensities `[W, V]` of the continuous signals
 * @param Ts - Sampling period
 * @param options - `{ known, method }`; see {@link lqEstimatorGains}
 * @returns Gain (`n x p`)
 *
 * @example
 * discreteLQEstimatorGains(ss([[-1]], [[1]], [[1]], [[0]]), [[[1]], [[1]]], 0.1);
 */
export function discreteLQEstimatorGains(
  sys: LtiModelInput,
  noise: readonly [WeightMatrixInput, WeightMatrixInput],
  Ts: number,
  options: Omit<LqEstimatorOptions, 'sensors'> = {}
): number[][] {
  const [W, V, H] = readPair(noise, 'the noise covariances', 'discreteLQEstimatorGains');
  if (H !== undefined) {
    throw new RangeError('discreteLQEstimatorGains: cross covariances are not supported');
  }
  const res = kalmd(sys, W, V, Ts, { known: options.known ?? [] });
  return options.method === 'current' && res.Mx !== undefined ? res.Mx : res.L;
}

/**
 * State-feedback gain of the sampled system for a continuous cost (Mathematica
 * `DiscreteLQRegulatorGains`); see {@link lqrd}.
 *
 * @param sys - Continuous plant
 * @param weights - `[Q, R]` or `[Q, R, P]` of `int x^T Q x + u^T R u + 2 x^T P u dt`
 * @param Ts - Sampling period
 * @returns Gain `K` with `u = -K x`
 *
 * @example
 * discreteLQRegulatorGains(ss([[0]], [[1]], [[1]], [[0]]), [1, 1], 0.1);
 */
export function discreteLQRegulatorGains(
  sys: LtiModelInput,
  weights: RegulatorWeights,
  Ts: number
): number[][] {
  const name = 'discreteLQRegulatorGains';
  const g = toDesignModel(sys, name, 'continuous');
  const [Q, R, P] = readPair(weights, 'the weights', name);
  return lqrd(g.A, g.B, Q, R, Ts, P).K;
}

/**
 * State-feedback gain for a cost on the outputs (Mathematica `LQOutputRegulatorGains`); see
 * {@link lqry}.
 *
 * @param sys - Plant in either time domain
 * @param weights - `[Q, R]` or `[Q, R, P]` of `y^T Q y + u^T R u + 2 y^T P u`
 * @returns Gain `K` with `u = -K x`
 *
 * @example
 * lqOutputRegulatorGains(ss([[-1]], [[1]], [[1]], [[0]]), [1, 1]); // => [[sqrt(2) - 1]]
 */
export function lqOutputRegulatorGains(sys: LtiModelInput, weights: RegulatorWeights): number[][] {
  const [Q, R, P] = readPair(weights, 'the weights', 'lqOutputRegulatorGains');
  return lqry(sys, Q, R, P).K;
}

/**
 * Estimator of outputs and states for a gain (Mathematica `StateOutputEstimator`).
 *
 * Unlike {@link estim}, every input counts as known unless `known` says otherwise, so the
 * estimator inputs are `[u; y]`; the outputs are `[yhat; xhat]`.
 *
 * @param sys - Plant
 * @param L - Estimator gain (`n x sensors`)
 * @param options - `{ sensors, known }`
 * @returns Estimator
 *
 * @example
 * stateOutputEstimator(ss([[-1]], [[1]], [[1]], [[0]]), [[2]]).inputs; // => 2
 */
export function stateOutputEstimator(
  sys: LtiModelInput,
  L: ControlMatrixInput,
  options: EstimatorOptions = {}
): StateSpaceModel {
  const g = toDesignModel(sys, 'stateOutputEstimator');
  const known = options.known ?? Array.from({ length: g.inputs }, (_, i) => i);
  return estim(g, L, { ...options, known });
}

/** Close a regulator around its plant; inputs of the result are the plant inputs. */
function closeLoop(
  g: StateSpaceModel,
  regulator: StateSpaceModel,
  controls: readonly number[],
  sensors: readonly number[],
  known: readonly number[],
  name: string
): RegulatorDesign {
  // u = v + S_c r, r = C_r x_r + D_r [u_known; y]; the regulator has no feedthrough.
  if (regulator.D.some((r) => r.some((v) => v !== 0))) {
    throw new RangeError(`${name}: the regulator must be strictly proper`);
  }
  const n = g.states;
  const nr = regulator.states;
  const Sc = zerosMat(g.inputs, controls.length);
  controls.forEach((i, j) => {
    Sc[i][j] = 1;
  });
  const k = known.length;
  const Bk = regulator.B.map((r) => r.slice(0, k));
  const By = regulator.B.map((r) => r.slice(k));
  const Cs = sensors.map((i) => g.C[i]);
  const Ds = sensors.map((i) => g.D[i]);
  const U = mulMat(Sc, regulator.C);
  const picks = zerosMat(k, g.inputs);
  known.forEach((i, j) => {
    picks[j][i] = 1;
  });
  const drive = k > 0 ? addMat(mulMat(Bk, picks), mulMat(By, Ds)) : mulMat(By, Ds);
  const A = vcatMat(
    hcatMat(g.A, mulMat(g.B, U)),
    hcatMat(mulMat(By, Cs), addMat(regulator.A, mulMat(mulMat(By, Ds), U)))
  );
  const closedLoopSystem = new StateSpaceModel(
    A,
    vcatMat(g.B, drive),
    hcatMat(g.C, mulMat(g.D, U)),
    g.D,
    {
      dt: g.dt,
      inputName: g.inputName,
      outputName: g.outputName,
      stateName: [...g.stateName, ...regulator.stateName.slice(0, nr)],
    }
  );
  if (closedLoopSystem.states !== n + nr) throw new RangeError(`${name}: inconsistent sizes`);
  return { regulator, closedLoopSystem, closedLoopPoles: matrixEigvals(A) };
}

/**
 * Output-feedback regulator from an estimator gain and a state-feedback gain (Mathematica
 * `EstimatorRegulator`); see {@link reg}.
 *
 * @param sys - Plant
 * @param gains - `[L, K]`: estimator gain (`n x sensors`) and feedback gain (`controls x n`)
 * @param options - `{ sensors, known, controls }`
 * @returns `{ regulator, closedLoopSystem, closedLoopPoles }`; the closed-loop poles are those
 *   of `A - B K` and `A - L C`
 *
 * @example
 * estimatorRegulator(ss([[-1]], [[1]], [[1]], [[0]]), [[[2]], [[3]]]).closedLoopPoles; // -3, -4
 */
export function estimatorRegulator(
  sys: LtiModelInput,
  gains: readonly [ControlMatrixInput, ControlMatrixInput],
  options: RegulatorOptions = {}
): RegulatorDesign {
  const name = 'estimatorRegulator';
  if (!Array.isArray(gains) || gains.length !== 2) {
    throw new TypeError(`${name}: the gains must be [L, K]`);
  }
  const g = toDesignModel(sys, name);
  const all = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
  const known = channelIndices(options.known, g.inputs, [], 'known', name);
  const sensors = channelIndices(options.sensors, g.outputs, all(g.outputs), 'sensors', name);
  const controls = channelIndices(
    options.controls,
    g.inputs,
    all(g.inputs).filter((i) => !known.includes(i)),
    'controls',
    name
  );
  const regulator = reg(g, gains[1], gains[0], { sensors, known, controls });
  return closeLoop(g, regulator, controls, sensors, known, name);
}

/**
 * Linear-quadratic-Gaussian regulator (Mathematica `LQGRegulator`).
 *
 * The plant inputs hold the controls `u` and the process noise `w`; by default the last
 * `size(W)` inputs are noise and `controls` selects others. The regulator combines the
 * optimal estimator and the optimal state feedback (`u = -K xhat`, with the one-step
 * prediction in discrete time).
 *
 * @param sys - Plant with inputs `[u; w]`
 * @param noise - Covariances `[W, V]` or `[W, V, H]`
 * @param weights - Cost weights `[Q, R]` or `[Q, R, P]` on states and controls
 * @param options - `{ sensors, controls }`
 * @returns Regulator, gains and closed loop
 *
 * @example
 * lqgRegulator(ss([[1]], [[1, 1]], [[1]], [[0, 0]]), [[[1]], [[1]]], [[[1]], [[1]]]);
 */
export function lqgRegulator(
  sys: LtiModelInput,
  noise: NoiseCovariances,
  weights: RegulatorWeights,
  options: Omit<RegulatorOptions, 'known'> = {}
): LqgRegulatorDesign {
  const name = 'lqgRegulator';
  const g = toDesignModel(sys, name);
  const [W, V, H] = readPair(noise, 'the noise covariances', name);
  const [Q, R, P] = readPair(weights, 'the weights', name);
  const q = typeof W === 'number' ? 1 : toWeightMatrix(W, name).length;
  const all = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
  const controls = channelIndices(
    options.controls,
    g.inputs,
    all(Math.max(0, g.inputs - q)),
    'controls',
    name
  );
  const m = controls.length;
  if (m === 0) throw new RangeError(`${name}: the plant must have control inputs`);
  const sensors = channelIndices(options.sensors, g.outputs, all(g.outputs), 'sensors', name);
  const weight = (M: WeightMatrixInput, size: number, label: string): number[][] => {
    if (typeof M === 'number') return scaleMat(eyeMat(size), toWeightMatrix(M, name)[0][0]);
    const v = toWeightMatrix(M, name);
    if (v.length !== size || v[0].length !== size) {
      throw new RangeError(`${name}: ${label} must be ${size} x ${size}`);
    }
    return v;
  };
  const n = g.states;
  let cross = zerosMat(n, m);
  if (P !== undefined) {
    cross = toFiniteMatrix(P, name);
    if (cross.length !== n || cross[0].length !== m) {
      throw new RangeError(`${name}: the cross weight must be ${n} x ${m}`);
    }
  }
  const { L } = kalman(g, W, V, H, { sensors, known: controls });
  const { K } = optimalRegulator(
    g.A,
    g.B.map((r) => controls.map((j) => r[j])),
    weight(Q, n, 'Q'),
    weight(R, m, 'R'),
    cross,
    g.dt,
    name
  );
  const regulator = reg(g, K, L, { sensors, controls });
  return {
    ...closeLoop(g, regulator, controls, sensors, [], name),
    regulatorGains: K,
    estimatorGains: L,
  };
}

/**
 * Full-information output regulator (Mathematica `FullInformationOutputRegulator`).
 *
 * The plant is `x' = A x + B u + P w`, `e = C x + D u + Q w` (inputs `[u; w]`), and the
 * exogenous signals satisfy `w' = S w` (`w[n+1] = S w[n]` in discrete time). The law
 * `u = -K x + L w` keeps `A - B K` stable and drives `e` to zero for every `w`. `Pi` and
 * `Gamma` solve the Francis equations `Pi S = A Pi + B Gamma + P`, `0 = C Pi + D Gamma + Q`.
 *
 * @param plant - Plant with inputs `[u; w]` and the regulated error as its output
 * @param exosystem - Exosystem matrix `S`
 * @param spec - `{ poles }`, `{ weights: [Q, R] }` or `{ gains: K }`
 * @param options - `{ controls }`
 * @returns `{ K, L, Pi, Gamma, poles }`
 *
 * @example
 * // Track the constant reference w: e = x - w
 * fullInformationOutputRegulator(ss([[-1]], [[1, 0]], [[1]], [[0, -1]]), [[0]], { poles: [-3] });
 * // => K = [[2]], L = [[3]]
 */
export function fullInformationOutputRegulator(
  plant: LtiModelInput,
  exosystem: ControlMatrixInput,
  spec: OutputRegulatorSpec,
  options: OutputRegulatorOptions = {}
): OutputRegulatorResult {
  const name = 'fullInformationOutputRegulator';
  const g = toDesignModel(plant, name);
  const S = toFiniteMatrix(exosystem, name);
  const q = S.length;
  if (q === 0 || S[0].length !== q) throw notSquareError(`${name}: the exosystem must be square`);
  const { states: n, inputs, outputs: p } = g;
  const all = Array.from({ length: inputs }, (_, i) => i);
  const controls = channelIndices(
    options.controls,
    inputs,
    all.slice(0, Math.max(0, inputs - q)),
    'controls',
    name
  );
  const exo = all.filter((i) => !controls.includes(i));
  const m = controls.length;
  if (exo.length !== q || m === 0 || n === 0) {
    throw new RangeError(
      `${name}: the plant needs states, controls and one input per exosystem state (${q})`
    );
  }
  const pick = (M: number[][], idx: readonly number[]): number[][] =>
    M.map((r) => idx.map((j) => r[j]));
  const B = pick(g.B, controls);
  const D = pick(g.D, controls);
  const Pw = pick(g.B, exo);
  const Qw = pick(g.D, exo);
  const K = regulatorGain(g, B, spec, name);
  const closed = subMat(g.A, mulMat(B, K));
  const poles = matrixEigvals(closed);
  if (!poles.every((z) => (g.dt === 0 ? z.re < 0 : Math.hypot(z.re, z.im) < 1))) {
    throw new RangeError(`${name}: the state feedback must stabilize the plant`);
  }
  // Linear system for the columns of [Pi; Gamma], coupled through S.
  const size = n + m;
  if (p !== m) throw new RangeError(`${name}: the plant must have as many errors as controls`);
  const M = zerosMat(size * q, size * q);
  const rhs = zerosMat(size * q, 1);
  for (let c = 0; c < q; c++) {
    for (let i = 0; i < n; i++) {
      const row = c * size + i;
      for (let j = 0; j < n; j++) M[row][c * size + j] -= g.A[i][j];
      for (let j = 0; j < m; j++) M[row][c * size + n + j] -= B[i][j];
      for (let k = 0; k < q; k++) M[row][k * size + i] += S[k][c];
      rhs[row][0] = Pw[i][c];
    }
    for (let i = 0; i < p; i++) {
      const row = c * size + n + i;
      for (let j = 0; j < n; j++) M[row][c * size + j] = g.C[i][j];
      for (let j = 0; j < m; j++) M[row][c * size + n + j] = D[i][j];
      rhs[row][0] = -Qw[i][c];
    }
  }
  let sol: number[][];
  try {
    sol = solveMatrixSystem(M, rhs, name);
  } catch {
    throw new RangeError(
      `${name}: an exosystem mode is a transmission zero of the plant; the regulator does not exist`
    );
  }
  const at = (c: number, i: number): number => sol[c * size + i][0];
  const cols = Array.from({ length: q }, (_, c) => c);
  const Pi = Array.from({ length: n }, (_, i) => cols.map((c) => at(c, i)));
  const Gamma = Array.from({ length: m }, (_, i) => cols.map((c) => at(c, n + i)));
  return { K, L: addMat(Gamma, mulMat(K, Pi)), Pi, Gamma, poles };
}

function regulatorGain(
  g: StateSpaceModel,
  B: number[][],
  spec: OutputRegulatorSpec,
  name: string
): number[][] {
  const n = g.states;
  const m = B[0].length;
  if (typeof spec !== 'object' || spec === null) {
    throw new TypeError(`${name}: the specification must be { poles }, { weights } or { gains }`);
  }
  if ('poles' in spec) return placePoles(g.A, B, spec.poles).gainMatrix;
  if ('weights' in spec) {
    const [Q, R, N] = readPair(spec.weights, 'the weights', name);
    const full = (M: WeightMatrixInput, size: number): number[][] =>
      typeof M === 'number' ? scaleMat(eyeMat(size), M) : toWeightMatrix(M, name);
    const cross = N === undefined ? zerosMat(n, m) : toFiniteMatrix(N, name);
    return optimalRegulator(g.A, B, full(Q, n), full(R, m), cross, g.dt, name).K;
  }
  if ('gains' in spec) {
    const K = toFiniteMatrix(spec.gains, name);
    if (K.length !== m || K[0].length !== n) throw new RangeError(`${name}: K must be ${m} x ${n}`);
    return K;
  }
  throw new TypeError(`${name}: the specification must be { poles }, { weights } or { gains }`);
}
