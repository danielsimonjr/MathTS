/**
 * Optimal regulators and Kalman estimators: `lqry`, `lqi`, `lqrd`, `kalman`, `kalmd`,
 * `estim`, `reg`, `lqg`, `lqgreg`, `lqgtrack`.
 *
 * @packageDocumentation
 */

import {
  addMat,
  assertSquareMat,
  eyeMat,
  hcatMat,
  invertMatrix,
  matrixExp,
  mulMat,
  negMat,
  scaleMat,
  solveMatrixSystem,
  subMat,
  symmetrizeMat,
  toFiniteMatrix,
  transposeMat,
  vcatMat,
  zerosMat,
} from '../linalg-helpers.js';
import { discretizeSsRaw } from '../conversions.js';
import { type WeightMatrixInput, assertPositiveDefinite, toWeightMatrix } from '../design.js';
import { type LtiModelInput, StateSpaceModel } from '../models.js';
import type { ControlMatrixInput, LqrResult } from '../types.js';
import {
  sliceMat,
  solveGeneralizedCare,
  solveGeneralizedDare,
} from '../system-kernels/equations.js';
import { toDesignModel } from '../system-kernels/model-access.js';

/** Estimator structure in discrete time. */
export type EstimatorType = 'current' | 'delayed';

/** Options of {@link kalman}. */
export interface KalmanOptions {
  /** Zero-based outputs that are measured (default: all). */
  sensors?: readonly number[];
  /** Zero-based inputs that are known; the others are process noise (default: see {@link kalman}). */
  known?: readonly number[];
  /** Discrete time only: output `x[n|n]` (`'current'`, default) or `x[n|n-1]` (`'delayed'`). */
  type?: EstimatorType;
}

/** Result of {@link kalman}. */
export interface KalmanDesignResult {
  /** Estimator with inputs `[u; y]` and outputs `[yhat; xhat]`. */
  kest: StateSpaceModel;
  /** Estimator gain (`n x p`). */
  L: number[][];
  /** Steady-state error covariance (`x[n] - x[n|n-1]` in discrete time). */
  P: number[][];
  /** Discrete time: innovation gain of the state estimate. */
  Mx?: number[][];
  /** Discrete time: error covariance of `x[n|n]`. */
  Z?: number[][];
  /** Discrete time: innovation gain of the output estimate. */
  My?: number[][];
}

/** Options of {@link estim} and {@link reg}. */
export interface EstimatorOptions {
  /** Zero-based outputs that are measured (default: all). */
  sensors?: readonly number[];
  /** Zero-based inputs that are known to the estimator (default: none). */
  known?: readonly number[];
}

/** Options of {@link reg}. */
export interface RegulatorOptions extends EstimatorOptions {
  /** Zero-based inputs driven by the regulator (default: all inputs that are not `known`). */
  controls?: readonly number[];
}

/** Degrees of freedom of a servo controller: input `r - y` or `[r; y]`. */
export type ServoStructure = '1dof' | '2dof';

/** Options of {@link lqg}. */
export interface LqgOptions {
  /** Weight on the integral of `r - y`; gives a servo controller with integral action. */
  QI?: WeightMatrixInput;
  /** Servo structure (default `'2dof'`); needs `QI`. */
  structure?: ServoStructure;
}

/** Check a list of zero-based channel indices. */
export function channelIndices(
  list: readonly number[] | undefined,
  count: number,
  fallback: readonly number[],
  label: string,
  name: string
): number[] {
  if (list === undefined) return [...fallback];
  if (!Array.isArray(list)) throw new TypeError(`${name}: ${label} must be an array of indices`);
  if (
    new Set(list).size !== list.length ||
    list.some((i) => !Number.isInteger(i) || i < 0 || i >= count)
  ) {
    throw new RangeError(`${name}: ${label} must hold distinct indices in 0..${count - 1}`);
  }
  return [...list];
}

const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
const columns = (M: number[][], idx: readonly number[]): number[][] =>
  M.map((r) => idx.map((j) => r[j]));
const rows = (M: number[][], idx: readonly number[]): number[][] => idx.map((i) => M[i].slice());

function sizedWeight(W: WeightMatrixInput, n: number, label: string, name: string): number[][] {
  const M = toWeightMatrix(W, name);
  if (M.length !== n || M[0].length !== n) {
    if (typeof W === 'number') return scaleMat(eyeMat(n), W);
    throw new RangeError(`${name}: ${label} must be ${n} x ${n}`);
  }
  return symmetrizeMat(M);
}

function crossWeight(
  N: ControlMatrixInput | undefined,
  r: number,
  c: number,
  label: string,
  name: string
): number[][] {
  if (N === undefined) return zerosMat(r, c);
  const M = toFiniteMatrix(N, name);
  if (M.length !== r || M[0].length !== c) {
    throw new RangeError(`${name}: ${label} must be ${r} x ${c}`);
  }
  return M;
}

/** Optimal state feedback for either time domain. */
export function optimalRegulator(
  A: number[][],
  B: number[][],
  Q: number[][],
  R: number[][],
  N: number[][],
  dt: number,
  name: string
): LqrResult {
  assertPositiveDefinite(R, name, 'R');
  const problem = { A, B, Q: symmetrizeMat(Q), R: symmetrizeMat(R), S: N, E: eyeMat(A.length) };
  const { X, K, L } =
    dt === 0 ? solveGeneralizedCare(problem, name) : solveGeneralizedDare(problem, name);
  return { K, S: X, E: L };
}

/**
 * Linear-quadratic regulator with weights on the outputs (MATLAB `lqry`).
 *
 * Minimizes the integral (or sum) of `y^T Qy y + u^T R u + 2 y^T N u`, with
 * `y = C x + D u`, for continuous- and discrete-time plants.
 *
 * @param sys - LTI plant
 * @param Qy - Output weight (`p x p`, or a scalar times `I`)
 * @param R - Input weight (`m x m`, or a scalar times `I`)
 * @param N - Cross weight (`p x m`, default 0)
 * @returns `{ K, S, E }` with `u = -K x`
 *
 * @example
 * lqry(ss([[-1]], [[1]], [[1]], [[0]]), 1, 1).K; // => [[sqrt(2) - 1]]
 */
export function lqry(
  sys: LtiModelInput,
  Qy: WeightMatrixInput,
  R: WeightMatrixInput,
  N?: ControlMatrixInput
): LqrResult {
  const g = toDesignModel(sys, 'lqry');
  const { states: n, inputs: m, outputs: p, C, D } = g;
  if (n === 0) throw new RangeError('lqry: the plant must have states');
  const q = sizedWeight(Qy, p, 'Qy', 'lqry');
  const r = sizedWeight(R, m, 'R', 'lqry');
  const s = crossWeight(N, p, m, 'N', 'lqry');
  const Ct = transposeMat(C);
  const Dt = transposeMat(D);
  const QD = addMat(mulMat(q, D), s);
  const DtN = mulMat(Dt, s);
  return optimalRegulator(
    g.A,
    g.B,
    mulMat(mulMat(Ct, q), C),
    addMat(addMat(r, mulMat(mulMat(Dt, q), D)), addMat(DtN, transposeMat(DtN))),
    mulMat(Ct, QD),
    g.dt,
    'lqry'
  );
}

/**
 * Linear-quadratic regulator with integral action (MATLAB `lqi`).
 *
 * The state is augmented with the integral `xi` of the tracking error `r - y`
 * (`xi[n+1] = xi[n] + Ts (r - y)` in discrete time). The control law is
 * `u = -K [x; xi]`.
 *
 * @param sys - LTI plant
 * @param Q - Weight of `[x; xi]` (`(n + p) x (n + p)`)
 * @param R - Input weight (`m x m`)
 * @param N - Cross weight (`(n + p) x m`, default 0)
 * @returns `{ K, S, E }` of the augmented problem
 *
 * @example
 * lqi(ss([[-1]], [[1]], [[1]], [[0]]), [[1, 0], [0, 1]], 1).K; // 1 x 2 gain
 */
export function lqi(
  sys: LtiModelInput,
  Q: WeightMatrixInput,
  R: WeightMatrixInput,
  N?: ControlMatrixInput
): LqrResult {
  const g = toDesignModel(sys, 'lqi');
  const { states: n, inputs: m, outputs: p, dt } = g;
  const h = dt === 0 ? 1 : dt;
  const A = zerosMat(n + p, n + p);
  const B = zerosMat(n + p, m);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) A[i][j] = g.A[i][j];
    for (let j = 0; j < m; j++) B[i][j] = g.B[i][j];
  }
  for (let i = 0; i < p; i++) {
    for (let j = 0; j < n; j++) A[n + i][j] = -h * g.C[i][j];
    if (dt > 0) A[n + i][n + i] = 1;
    for (let j = 0; j < m; j++) B[n + i][j] = -h * g.D[i][j];
  }
  return optimalRegulator(
    A,
    B,
    sizedWeight(Q, n + p, 'Q', 'lqi'),
    sizedWeight(R, m, 'R', 'lqi'),
    crossWeight(N, n + p, m, 'N', 'lqi'),
    dt,
    'lqi'
  );
}

/** Van Loan integral `W = int_0^Ts exp(A t) V exp(A^T t) dt` together with `exp(A Ts)`. */
function noiseIntegral(
  A: number[][],
  V: number[][],
  Ts: number
): { Phi: number[][]; W: number[][] } {
  const n = A.length;
  const big = vcatMat(
    hcatMat(scaleMat(A, -Ts), scaleMat(V, Ts)),
    hcatMat(zerosMat(n, n), scaleMat(transposeMat(A), Ts))
  );
  const E = matrixExp(big);
  const Phi = transposeMat(sliceMat(E, n, 2 * n, n, 2 * n));
  return { Phi, W: symmetrizeMat(mulMat(Phi, sliceMat(E, 0, n, n, 2 * n))) };
}

function checkPeriod(Ts: unknown, name: string): number {
  if (typeof Ts !== 'number' || !Number.isFinite(Ts) || Ts <= 0) {
    throw new RangeError(`${name}: the sample time must be finite and positive, got ${String(Ts)}`);
  }
  return Ts;
}

/**
 * Discrete regulator from a continuous cost (MATLAB `lqrd`).
 *
 * Designs `u[k] = -K x[k]` for the zero-order-hold plant so that the continuous cost
 * `int x^T Q x + u^T R u + 2 x^T N u dt` is minimal. The equivalent discrete weights
 * come from Van Loan's matrix exponential.
 *
 * @param A - Continuous state matrix
 * @param B - Continuous input matrix
 * @param Q - Continuous state weight
 * @param R - Continuous input weight
 * @param Ts - Sample time in seconds
 * @param N - Continuous cross weight (default 0)
 * @returns `{ K, S, E }` with discrete-time closed-loop poles `E`
 *
 * @example
 * lqrd([[0, 1], [0, 0]], [[0], [1]], [[1, 0], [0, 1]], 1, 0.1).K;
 */
export function lqrd(
  A: ControlMatrixInput,
  B: ControlMatrixInput,
  Q: WeightMatrixInput,
  R: WeightMatrixInput,
  Ts: number,
  N?: ControlMatrixInput
): LqrResult {
  const a = toFiniteMatrix(A, 'lqrd');
  const n = assertSquareMat(a, 'lqrd');
  const b = toFiniteMatrix(B, 'lqrd');
  if (n === 0 || b.length !== n || b[0].length === 0) {
    throw new RangeError(`lqrd: B must be ${n} x m with m > 0`);
  }
  const m = b[0].length;
  const h = checkPeriod(Ts, 'lqrd');
  const q = sizedWeight(Q, n, 'Q', 'lqrd');
  const r = sizedWeight(R, m, 'R', 'lqrd');
  assertPositiveDefinite(r, 'lqrd', 'R');
  const s = crossWeight(N, n, m, 'N', 'lqrd');
  // d/dt [x; u] = F [x; u] between samples, so the cost integrand is a quadratic in exp(F t).
  const F = vcatMat(hcatMat(a, b), zerosMat(m, n + m));
  const W = vcatMat(hcatMat(q, s), hcatMat(transposeMat(s), r));
  const { Phi, W: Wd } = noiseIntegral(transposeMat(F), W, h);
  const M = transposeMat(Phi);
  return optimalRegulator(
    sliceMat(M, 0, n, 0, n),
    sliceMat(M, 0, n, n, n + m),
    sliceMat(Wd, 0, n, 0, n),
    sliceMat(Wd, n, n + m, n, n + m),
    sliceMat(Wd, 0, n, n, n + m),
    h,
    'lqrd'
  );
}

/** Dual Riccati solution of the estimation problem with state noise `Qx`, output noise `Ry`, cross `Nxy`. */
export function optimalEstimator(
  A: number[][],
  C: number[][],
  Qx: number[][],
  Ry: number[][],
  Nxy: number[][],
  dt: number,
  name: string
): { L: number[][]; P: number[][] } {
  const res = optimalRegulator(transposeMat(A), transposeMat(C), Qx, Ry, Nxy, dt, name);
  return { L: transposeMat(res.K), P: res.S };
}

/**
 * Kalman estimator for a plant with process and measurement noise (MATLAB `kalman`).
 *
 * The plant is `x' = A x + B u + G w`, `y = C x + D u + H w + v` with
 * `E[w w^T] = Qn`, `E[v v^T] = Rn`, `E[w v^T] = Nn`. Its inputs hold the known inputs
 * `u` and the noise inputs `w`: by default the last `size(Qn)` inputs are noise, and
 * `known` selects others. The estimator `kest` maps `[u; y]` to `[yhat; xhat]`.
 *
 * @param sys - Plant with inputs `[u; w]`
 * @param Qn - Process noise covariance
 * @param Rn - Measurement noise covariance (scalar times `I` accepted)
 * @param Nn - Cross covariance (default 0)
 * @param options - `{ sensors, known, type }`
 * @returns `{ kest, L, P }`, plus `Mx`, `Z`, `My` in discrete time
 *
 * @example
 * kalman(ss([[-1]], [[1, 1]], [[1]], [[0, 0]]), [[1]], [[1]]).L; // => [[sqrt(2) - 1]]
 */
export function kalman(
  sys: LtiModelInput,
  Qn: WeightMatrixInput,
  Rn: WeightMatrixInput,
  Nn?: ControlMatrixInput,
  options: KalmanOptions = {}
): KalmanDesignResult {
  const name = 'kalman';
  const g = toDesignModel(sys, name);
  const n = g.states;
  if (n === 0) throw new RangeError('kalman: the plant must have states');
  const sensors = channelIndices(options.sensors, g.outputs, range(g.outputs), 'sensors', name);
  if (sensors.length === 0) throw new RangeError('kalman: at least one sensor is required');
  const qSize = typeof Qn === 'number' ? undefined : toWeightMatrix(Qn, name).length;
  const defaultKnown = range(Math.max(0, g.inputs - (qSize ?? 1)));
  const known = channelIndices(options.known, g.inputs, defaultKnown, 'known', name);
  const noise = range(g.inputs).filter((i) => !known.includes(i));
  if (noise.length === 0) throw new RangeError('kalman: the plant must have noise inputs');
  const Q = sizedWeight(Qn, noise.length, 'Qn', name);
  const R = sizedWeight(Rn, sensors.length, 'Rn', name);
  const N = crossWeight(Nn, noise.length, sensors.length, 'Nn', name);
  const G = columns(g.B, noise);
  const H = columns(rows(g.D, sensors), noise);
  const C = rows(g.C, sensors);
  const D = columns(rows(g.D, sensors), known);
  const B = columns(g.B, known);
  const HN = mulMat(H, N);
  const Rbar = addMat(
    addMat(R, mulMat(mulMat(H, Q), transposeMat(H))),
    addMat(HN, transposeMat(HN))
  );
  const Nbar = mulMat(G, addMat(mulMat(Q, transposeMat(H)), N));
  const Qbar = mulMat(mulMat(G, Q), transposeMat(G));
  assertPositiveDefinite(symmetrizeMat(Rbar), name, 'Rn + H Nn + Nn^T H^T + H Qn H^T');
  const { L, P } = optimalEstimator(g.A, C, Qbar, Rbar, Nbar, g.dt, name);
  const names = {
    dt: g.dt,
    inputName: [...known.map((i) => g.inputName[i]), ...sensors.map((i) => g.outputName[i])],
    outputName: [
      ...sensors.map((i) => `${g.outputName[i]}_e`),
      ...g.stateName.map((s) => `${s}_e`),
    ],
    stateName: g.stateName.map((s) => `${s}_e`),
  };
  const p = sensors.length;
  const Ae = subMat(g.A, mulMat(L, C));
  const Be = hcatMat(known.length > 0 ? subMat(B, mulMat(L, D)) : [], L);
  const outA = vcatMat(C, eyeMat(n));
  const outD = vcatMat(hcatMat(D, zerosMat(p, p)), zerosMat(n, known.length + p));
  if (g.dt === 0) {
    if (options.type !== undefined) {
      throw new RangeError('kalman: the estimator type applies to discrete-time plants only');
    }
    return { kest: new StateSpaceModel(Ae, Be, outA, outD, names), L, P };
  }
  const type = options.type ?? 'current';
  if (type !== 'current' && type !== 'delayed') {
    throw new RangeError(`kalman: type must be 'current' or 'delayed', got '${String(type)}'`);
  }
  const CP = mulMat(C, P);
  const CPC = mulMat(CP, transposeMat(C));
  const Si = invertMatrix(symmetrizeMat(addMat(CPC, Rbar)), name);
  const Mx = mulMat(transposeMat(CP), Si);
  const HQN = addMat(mulMat(mulMat(H, Q), transposeMat(H)), HN);
  const My = mulMat(addMat(CPC, HQN), Si);
  const IMC = subMat(eyeMat(n), mulMat(Mx, C));
  const Z = symmetrizeMat(
    addMat(mulMat(mulMat(IMC, P), transposeMat(IMC)), mulMat(mulMat(Mx, Rbar), transposeMat(Mx)))
  );
  if (type === 'delayed') {
    return { kest: new StateSpaceModel(Ae, Be, outA, outD, names), L, P, Mx, Z, My };
  }
  const IMy = subMat(eyeMat(p), My);
  const Ce = vcatMat(mulMat(IMy, C), IMC);
  const De = vcatMat(
    hcatMat(mulMat(IMy, D, known.length), My),
    hcatMat(negMat(mulMat(Mx, D, known.length)), Mx)
  );
  return { kest: new StateSpaceModel(Ae, Be, Ce, De, names), L, P, Mx, Z, My };
}

/**
 * Discrete Kalman estimator for a continuous plant (MATLAB `kalmd`).
 *
 * The plant and its process noise are discretized with sample time `Ts`
 * (zero-order hold on `u`, Van Loan's integral for the noise), and the sampled
 * measurement noise has covariance `Rn / Ts`.
 *
 * @param sys - Continuous plant with inputs `[u; w]` and no feedthrough from `w`
 * @param Qn - Process noise intensity
 * @param Rn - Measurement noise intensity
 * @param Ts - Sample time in seconds
 * @param options - `{ known, type }`; see {@link kalman}
 * @returns `{ kest, L, P, Mx, Z, My }`
 *
 * @example
 * kalmd(ss([[-1]], [[1, 1]], [[1]], [[0, 0]]), [[1]], [[1]], 0.1).kest.dt; // => 0.1
 */
export function kalmd(
  sys: LtiModelInput,
  Qn: WeightMatrixInput,
  Rn: WeightMatrixInput,
  Ts: number,
  options: Omit<KalmanOptions, 'sensors'> = {}
): KalmanDesignResult {
  const name = 'kalmd';
  const g = toDesignModel(sys, name, 'continuous');
  const h = checkPeriod(Ts, name);
  const n = g.states;
  if (n === 0) throw new RangeError('kalmd: the plant must have states');
  const qSize = typeof Qn === 'number' ? 1 : toWeightMatrix(Qn, name).length;
  const known = channelIndices(
    options.known,
    g.inputs,
    range(Math.max(0, g.inputs - qSize)),
    'known',
    name
  );
  const noise = range(g.inputs).filter((i) => !known.includes(i));
  if (noise.length === 0) throw new RangeError('kalmd: the plant must have noise inputs');
  if (columns(g.D, noise).some((r) => r.some((v) => v !== 0))) {
    throw new RangeError('kalmd: the noise inputs must not feed through to the outputs');
  }
  const Q = sizedWeight(Qn, noise.length, 'Qn', name);
  const G = columns(g.B, noise);
  const { Phi, W } = noiseIntegral(g.A, mulMat(mulMat(G, Q), transposeMat(G)), h);
  const Bu = columns(g.B, known);
  const Du = columns(g.D, known);
  const Bd = known.length > 0 ? discretizeSsRaw({ A: g.A, B: Bu, C: g.C, D: Du }, h, 'zoh').B : [];
  const plant = new StateSpaceModel(
    Phi,
    hcatMat(Bd, eyeMat(n)),
    g.C,
    hcatMat(Du, zerosMat(g.outputs, n)),
    {
      dt: h,
      inputName: [...known.map((i) => g.inputName[i]), ...range(n).map((i) => `w${i + 1}`)],
      outputName: g.outputName,
      stateName: g.stateName,
    }
  );
  return kalman(plant, W, scaleMat(sizedWeight(Rn, g.outputs, 'Rn', name), 1 / h), undefined, {
    known: range(known.length),
    type: options.type,
  });
}

function estimatorGain(L: ControlMatrixInput, n: number, p: number, name: string): number[][] {
  const M = toFiniteMatrix(L, name);
  if (M.length !== n || M[0]?.length !== p) {
    throw new RangeError(`${name}: L must be ${n} x ${p}`);
  }
  return M;
}

/**
 * State estimator for a given gain (MATLAB `estim`).
 *
 * `xhat' = A xhat + B u + L (y - C xhat - D u)` with outputs `[yhat; xhat]`. The inputs
 * are the known inputs, if any, followed by the measured outputs. In discrete time this is
 * the delayed (one-step prediction) estimator.
 *
 * @param sys - Plant
 * @param L - Estimator gain (`n x sensors`)
 * @param options - `{ sensors, known }`
 * @returns Estimator with inputs `[u_known; y]`
 *
 * @example
 * estim(ss([[-1]], [[1]], [[1]], [[0]]), [[2]]).A; // => [[-3]]
 */
export function estim(
  sys: LtiModelInput,
  L: ControlMatrixInput,
  options: EstimatorOptions = {}
): StateSpaceModel {
  const g = toDesignModel(sys, 'estim');
  const n = g.states;
  const sensors = channelIndices(options.sensors, g.outputs, range(g.outputs), 'sensors', 'estim');
  const known = channelIndices(options.known, g.inputs, [], 'known', 'estim');
  const p = sensors.length;
  const gain = estimatorGain(L, n, p, 'estim');
  const C = rows(g.C, sensors);
  const D = columns(rows(g.D, sensors), known);
  const B = known.length > 0 ? subMat(columns(g.B, known), mulMat(gain, D)) : [];
  return new StateSpaceModel(
    subMat(g.A, mulMat(gain, C)),
    hcatMat(B, gain),
    vcatMat(C, eyeMat(n)),
    vcatMat(hcatMat(D, zerosMat(p, p)), zerosMat(n, known.length + p)),
    {
      dt: g.dt,
      inputName: [...known.map((i) => g.inputName[i]), ...sensors.map((i) => g.outputName[i])],
      outputName: [
        ...sensors.map((i) => `${g.outputName[i]}_e`),
        ...g.stateName.map((s) => `${s}_e`),
      ],
      stateName: g.stateName.map((s) => `${s}_e`),
    }
  );
}

/**
 * Dynamic regulator from a state-feedback gain and an estimator gain (MATLAB `reg`).
 *
 * `xhat' = (A - B K - L C + L D K) xhat + L y`, `u = -K xhat`. Close the loop with
 * positive feedback. Known inputs, if any, precede `y` in the regulator inputs.
 *
 * @param sys - Plant
 * @param K - State-feedback gain (`controls x n`)
 * @param L - Estimator gain (`n x sensors`)
 * @param options - `{ sensors, known, controls }`
 * @returns Regulator from `[u_known; y]` to `u`
 *
 * @example
 * reg(ss([[-1]], [[1]], [[1]], [[0]]), [[2]], [[3]]).A; // => [[-6]]
 */
export function reg(
  sys: LtiModelInput,
  K: ControlMatrixInput,
  L: ControlMatrixInput,
  options: RegulatorOptions = {}
): StateSpaceModel {
  const g = toDesignModel(sys, 'reg');
  const n = g.states;
  const sensors = channelIndices(options.sensors, g.outputs, range(g.outputs), 'sensors', 'reg');
  const known = channelIndices(options.known, g.inputs, [], 'known', 'reg');
  const rest = range(g.inputs).filter((i) => !known.includes(i));
  const controls = channelIndices(options.controls, g.inputs, rest, 'controls', 'reg');
  if (controls.some((i) => known.includes(i))) {
    throw new RangeError('reg: known and controls must not share an input');
  }
  const p = sensors.length;
  const gain = estimatorGain(L, n, p, 'reg');
  const k = toFiniteMatrix(K, 'reg');
  if (k.length !== controls.length || k[0]?.length !== n) {
    throw new RangeError(`reg: K must be ${controls.length} x ${n}`);
  }
  const C = rows(g.C, sensors);
  const D = rows(g.D, sensors);
  const Bc = subMat(columns(g.B, controls), mulMat(gain, columns(D, controls)));
  const Bk = known.length > 0 ? subMat(columns(g.B, known), mulMat(gain, columns(D, known))) : [];
  return new StateSpaceModel(
    subMat(subMat(g.A, mulMat(gain, C)), mulMat(Bc, k)),
    hcatMat(Bk, gain),
    negMat(k),
    zerosMat(controls.length, known.length + p),
    {
      dt: g.dt,
      inputName: [...known.map((i) => g.inputName[i]), ...sensors.map((i) => g.outputName[i])],
      outputName: controls.map((i) => g.inputName[i]),
      stateName: g.stateName.map((s) => `${s}_e`),
    }
  );
}

interface EstimatorBlocks {
  A: number[][];
  Bu: number[][];
  By: number[][];
  Cx: number[][];
  Dxu: number[][];
  Dxy: number[][];
  dt: number;
  measured: number;
}

/** Split `kest` into the parts driven by `u` (first `m` inputs) and `y`, and its last `nx` outputs. */
function estimatorBlocks(
  kest: LtiModelInput,
  m: number,
  nx: number,
  name: string
): EstimatorBlocks {
  const e = toDesignModel(kest, name);
  if (e.inputs <= m)
    throw new RangeError(`${name}: kest must have inputs [u; y] with ${m} controls`);
  if (e.outputs < nx) throw new RangeError(`${name}: kest must output the ${nx} state estimates`);
  const top = e.outputs - nx;
  return {
    A: e.A,
    Bu: e.B.map((r) => r.slice(0, m)),
    By: e.B.map((r) => r.slice(m)),
    Cx: e.C.slice(top),
    Dxu: e.D.slice(top).map((r) => r.slice(0, m)),
    Dxy: e.D.slice(top).map((r) => r.slice(m)),
    dt: e.dt,
    measured: e.inputs - m,
  };
}

/** Factor `-(I + K Dxu)^-1` that resolves `u = -K (Cx x + Dxu u + Dxy y)` for `u`. */
function resolveControl(b: EstimatorBlocks, K: number[][], name: string): number[][] {
  const I = eyeMat(K.length);
  try {
    return negMat(solveMatrixSystem(addMat(I, mulMat(K, b.Dxu)), I, name));
  } catch {
    throw new RangeError(`${name}: the algebraic loop of the regulator is singular`);
  }
}

/**
 * LQG regulator from a Kalman estimator and a state-feedback gain (MATLAB `lqgreg`).
 *
 * @param kest - Estimator with inputs `[u; y]` and state estimates as its last outputs
 * @param K - State-feedback gain (`m x n`)
 * @returns Regulator from `y` to `u = -K xhat`; close the loop with positive feedback
 *
 * @example
 * lqgreg(kalman(plant, Qn, Rn).kest, K);
 */
export function lqgreg(kest: LtiModelInput, K: ControlMatrixInput): StateSpaceModel {
  const k = toFiniteMatrix(K, 'lqgreg');
  if (k.length === 0) throw new RangeError('lqgreg: K must not be empty');
  const b = estimatorBlocks(kest, k.length, k[0].length, 'lqgreg');
  const MK = mulMat(resolveControl(b, k, 'lqgreg'), k);
  const Ku = mulMat(MK, b.Cx);
  const Kd = mulMat(MK, b.Dxy);
  return new StateSpaceModel(
    addMat(b.A, mulMat(b.Bu, Ku)),
    addMat(b.By, mulMat(b.Bu, Kd)),
    Ku,
    Kd,
    b.dt
  );
}

/**
 * LQG servo controller with integral action (MATLAB `lqgtrack`).
 *
 * Combines an estimator with the gain `K = [Kx, Ki]` of {@link lqi}:
 * `u = -Kx xhat - Ki xi`, where `xi` integrates `r - y`. `'2dof'` (default) takes the
 * inputs `[r; y]`; `'1dof'` takes `e = r - y` and feeds the estimator with `-e`.
 * Close the loop with positive feedback on `y`.
 *
 * @param kest - Estimator with inputs `[u; y]` and state estimates as its last outputs
 * @param K - Gain of the augmented state (`m x (n + p)`)
 * @param structure - `'2dof'` or `'1dof'`
 * @returns Servo controller with output `u`
 *
 * @example
 * lqgtrack(kest, lqi(plant, Q, R).K).inputs; // => 2 p
 */
export function lqgtrack(
  kest: LtiModelInput,
  K: ControlMatrixInput,
  structure: ServoStructure = '2dof'
): StateSpaceModel {
  const name = 'lqgtrack';
  if (structure !== '1dof' && structure !== '2dof') {
    throw new RangeError(
      `lqgtrack: structure must be '1dof' or '2dof', got '${String(structure)}'`
    );
  }
  const k = toFiniteMatrix(K, name);
  if (k.length === 0) throw new RangeError('lqgtrack: K must not be empty');
  const m = k.length;
  const e = toDesignModel(kest, name);
  const p = e.inputs - m;
  const nx = k[0].length - p;
  if (p < 1 || nx < 1) {
    throw new RangeError('lqgtrack: K must have one column per state and per measured output');
  }
  const b = estimatorBlocks(e, m, nx, name);
  const Kx = k.map((r) => r.slice(0, nx));
  const Ki = k.map((r) => r.slice(nx));
  const M = resolveControl(b, Kx, name);
  const Ux = mulMat(mulMat(M, Kx), b.Cx);
  const Ui = mulMat(M, Ki);
  const Uy = mulMat(mulMat(M, Kx), b.Dxy);
  const n = b.A.length;
  const h = b.dt === 0 ? 1 : b.dt;
  const A = vcatMat(
    hcatMat(addMat(b.A, mulMat(b.Bu, Ux)), mulMat(b.Bu, Ui)),
    hcatMat(zerosMat(p, n), b.dt === 0 ? zerosMat(p, p) : eyeMat(p))
  );
  const Bxy = addMat(b.By, mulMat(b.Bu, Uy));
  const hI = scaleMat(eyeMat(p), h);
  const C = hcatMat(Ux, Ui);
  if (structure === '2dof') {
    return new StateSpaceModel(
      A,
      vcatMat(hcatMat(zerosMat(n, p), Bxy), hcatMat(hI, negMat(hI))),
      C,
      hcatMat(zerosMat(m, p), Uy),
      b.dt
    );
  }
  return new StateSpaceModel(A, vcatMat(negMat(Bxy), hI), C, negMat(Uy), b.dt);
}

/**
 * Linear-quadratic-Gaussian design (MATLAB `lqg`).
 *
 * The plant is `x' = A x + B u + w`, `y = C x + D u + v`. `QXU` weights `[x; u]` and
 * `QWV` is the covariance of `[w; v]`. With `QI` the controller tracks a reference with
 * integral action ({@link lqgtrack}); otherwise it regulates `y` to zero
 * ({@link lqgreg}). Discrete-time designs use the current estimator.
 *
 * @param sys - Plant
 * @param QXU - Weight of `[x; u]` (`(n + m) x (n + m)`)
 * @param QWV - Covariance of `[w; v]` (`(n + p) x (n + p)`)
 * @param options - `{ QI, structure }`
 * @returns Controller; close the loop with positive feedback
 *
 * @example
 * lqg(ss([[-1]], [[1]], [[1]], [[0]]), [[1, 0], [0, 1]], [[1, 0], [0, 1]]).A;
 */
export function lqg(
  sys: LtiModelInput,
  QXU: ControlMatrixInput,
  QWV: ControlMatrixInput,
  options: LqgOptions = {}
): StateSpaceModel {
  const name = 'lqg';
  const g = toDesignModel(sys, name);
  const { states: n, inputs: m, outputs: p } = g;
  if (n === 0) throw new RangeError('lqg: the plant must have states');
  const W = sizedWeight(QXU, n + m, 'QXU', name);
  const V = sizedWeight(QWV, n + p, 'QWV', name);
  const noisy = new StateSpaceModel(
    g.A,
    hcatMat(g.B, eyeMat(n)),
    g.C,
    hcatMat(g.D, zerosMat(p, n)),
    g.dt
  );
  const { kest } = kalman(
    noisy,
    sliceMat(V, 0, n, 0, n),
    sliceMat(V, n, n + p, n, n + p),
    sliceMat(V, 0, n, n, n + p),
    { known: range(m) }
  );
  const Q = sliceMat(W, 0, n, 0, n);
  const R = sliceMat(W, n, n + m, n, n + m);
  const N = sliceMat(W, 0, n, n, n + m);
  if (options.QI === undefined) {
    if (options.structure !== undefined) {
      throw new RangeError("lqg: 'structure' applies to servo designs with QI only");
    }
    return lqgreg(kest, optimalRegulator(g.A, g.B, Q, R, N, g.dt, name).K);
  }
  const Qi = sizedWeight(options.QI, p, 'QI', name);
  const Qa = vcatMat(hcatMat(Q, zerosMat(n, p)), hcatMat(zerosMat(p, n), Qi));
  const { K } = lqi(g, Qa, R, vcatMat(N, zerosMat(p, m)));
  return lqgtrack(kest, K, options.structure ?? '2dof');
}
