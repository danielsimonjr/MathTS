/**
 * Model-free training of a linear-quadratic regulator by Q-learning: `lqRegulatorTrain`.
 *
 * @packageDocumentation
 */

import {
  matrixQr,
  matVec,
  solveMatrixSystem,
  toFiniteMatrix,
  toFiniteVector,
} from '../linalg-helpers.js';
import { createRng } from '@danielsimonjr/mathts-statistics/internal/analysis';
import { discretizeSsRaw } from '../conversions.js';
import { type LtiModelInput } from '../models.js';
import { toWeightMatrix } from '../design.js';
import type { ControlMatrixInput, ControlVectorInput } from '../types.js';
import { toDesignModel } from '../system-kernels/model-access.js';
import {
  type SimulatableSystem,
  inputOutputResponse,
  isSimulatableSystem,
} from '../system-algebra/input-output-response.js';
import type { RegulatorWeights } from './named-gains.js';

/** One step of an environment: next state for a state and an input held over the step. */
export type EnvironmentStep = (x: number[], u: number[]) => readonly number[];

/** Environment of {@link lqRegulatorTrain}: a step function with its sizes, or a system model. */
export type TrainingEnvironment =
  { step: EnvironmentStep; states: number; inputs: number } | LtiModelInput | SimulatableSystem;

/** Options of {@link lqRegulatorTrain}. */
export interface RegulatorTrainOptions {
  /** Sampling period; required for a continuous model. */
  samplingPeriod?: number;
  /** Stabilizing initial gain; with it the training uses policy iteration, else value iteration. */
  feedbackGains?: ControlMatrixInput;
  /** Initial state of the environment (default: all ones). */
  initialState?: ControlVectorInput;
  /** Standard deviation of the exploration signal (default 1). */
  perturbationSize?: number;
  /** Transitions per iteration (default: twice the number of unknowns). */
  batchLength?: number;
  /** Largest number of iterations (default 500). */
  maxIterations?: number;
  /** Relative change of the kernel at convergence (default `1e-12`). */
  tolerance?: number;
  /** Seed of the exploration signal (default 0). */
  seed?: number | string;
}

/** Result of {@link lqRegulatorTrain}. */
export interface RegulatorTrainResult {
  /** Trained gain, `u = -K x`. */
  feedbackGains: number[][];
  /** Kernel `H` of the action value `Q(x, u) = [x; u]^T H [x; u]`. */
  kernelMatrix: number[][];
  /** Whether the kernel converged. */
  converged: boolean;
  /** Gains after each iteration. */
  feedbackGainsSequence: number[][][];
  /** Visited states, one row per transition. */
  stateResponse: number[][];
  /** Transitions per iteration. */
  batchLength: number;
}

interface Environment {
  step: EnvironmentStep;
  n: number;
  m: number;
}

function environment(env: TrainingEnvironment, Ts: number | undefined, name: string): Environment {
  if (
    typeof env === 'object' &&
    env !== null &&
    'step' in env &&
    typeof env.step === 'function' &&
    'states' in env &&
    !('A' in env)
  ) {
    const e = env as { step: EnvironmentStep; states: number; inputs: number };
    if (
      !Number.isInteger(e.states) ||
      !Number.isInteger(e.inputs) ||
      e.states < 1 ||
      e.inputs < 1
    ) {
      throw new RangeError(`${name}: states and inputs must be positive integers`);
    }
    return { step: e.step, n: e.states, m: e.inputs };
  }
  const period = (dt: number): number => {
    if (dt > 0) return dt;
    if (typeof Ts !== 'number' || !Number.isFinite(Ts) || Ts <= 0) {
      throw new RangeError(`${name}: a continuous model needs a positive samplingPeriod`);
    }
    return Ts;
  };
  if (isSimulatableSystem(env)) {
    const h = period(env.dt);
    return {
      n: env.states,
      m: env.inputs,
      step: (x, u) =>
        env.dt > 0
          ? env.dynamics(x, u, 0)
          : inputOutputResponse(env, () => u, [0, h], { x0: x, rtol: 1e-12, atol: 1e-14 }).x[1],
    };
  }
  const g = toDesignModel(env as LtiModelInput, name);
  const h = period(g.dt);
  const { A, B } = g.dt > 0 ? g : discretizeSsRaw(g, h, 'zoh');
  return {
    n: g.states,
    m: g.inputs,
    step: (x, u) => {
      const bu = matVec(B, u);
      return matVec(A, x).map((v, i) => v + bu[i]);
    },
  };
}

/**
 * Train a linear-quadratic regulator from transitions of an environment (Mathematica
 * `LQRegulatorTrain`).
 *
 * The regulator minimizes `sum x^T Q x + u^T R u + 2 x^T P u` without use of the model
 * matrices: each iteration applies the present gain with an exploration signal, and fits the
 * quadratic action value `Q(x, u)` to the Bellman equation by least squares. For a linear
 * environment the gain converges to that of the discrete LQR design.
 *
 * @param env - Discrete or sampled continuous model, or `{ step, states, inputs }`
 * @param weights - `[Q, R]` or `[Q, R, P]`; scalars mean a multiple of `I`
 * @param options - Sampling, initial gain, exploration and stopping options
 * @returns Gain, kernel, convergence flag and history
 *
 * @example
 * lqRegulatorTrain(ss([[1.1]], [[1]], [[1]], [[0]], 1), [1, 1]).feedbackGains; // = dlqr gain
 */
export function lqRegulatorTrain(
  env: TrainingEnvironment,
  weights: RegulatorWeights,
  options: RegulatorTrainOptions = {}
): RegulatorTrainResult {
  const name = 'lqRegulatorTrain';
  const { step, n, m } = environment(env, options.samplingPeriod, name);
  if (!Array.isArray(weights) || (weights.length !== 2 && weights.length !== 3)) {
    throw new TypeError(`${name}: the weights must be [Q, R] or [Q, R, P]`);
  }
  const size = n + m;
  const W = stageCost(weights as RegulatorWeights, n, m, name);
  const unknowns = (size * (size + 1)) / 2;
  const batch = options.batchLength ?? 2 * unknowns;
  if (!Number.isInteger(batch) || batch < unknowns) {
    throw new RangeError(`${name}: batchLength must be an integer >= ${unknowns}`);
  }
  const limit = options.maxIterations ?? 500;
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError(`${name}: maxIterations must be a positive integer`);
  }
  const sigma = options.perturbationSize ?? 1;
  if (typeof sigma !== 'number' || !Number.isFinite(sigma) || sigma <= 0) {
    throw new RangeError(`${name}: perturbationSize must be finite and positive`);
  }
  const tol = options.tolerance ?? 1e-12;
  const start = toFiniteVector(options.initialState ?? new Array<number>(n).fill(1), name);
  if (start.length !== n) throw new RangeError(`${name}: initialState must have ${n} value(s)`);
  let K = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  const policyIteration = options.feedbackGains !== undefined;
  if (options.feedbackGains !== undefined) {
    K = toFiniteMatrix(options.feedbackGains, name);
    if (K.length !== m || K[0].length !== n) {
      throw new RangeError(`${name}: feedbackGains must be ${m} x ${n}`);
    }
  }
  const rng = createRng(options.seed ?? 0);
  const normal = (): number => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
  const features = (z: readonly number[]): number[] => {
    const f: number[] = [];
    for (let i = 0; i < size; i++)
      for (let j = i; j < size; j++) f.push(i === j ? z[i] * z[i] : 2 * z[i] * z[j]);
    return f;
  };
  const quad = (M: number[][], z: readonly number[]): number =>
    matVec(M, z).reduce((s, v, i) => s + v * z[i], 0);
  const greedy = (x: readonly number[]): number[] => matVec(K, x).map((v) => -v);
  let H = Array.from({ length: size }, () => new Array<number>(size).fill(0));
  let x = start.slice();
  const visited: number[][] = [];
  const history: number[][][] = [];
  let converged = false;
  for (let k = 0; k < limit && !converged; k++) {
    const rows: number[][] = [];
    const rhs: number[][] = [];
    for (let s = 0; s < batch; s++) {
      const norm = Math.hypot(...x);
      // A decayed or diverging trajectory excites nothing useful: start again near x0.
      if (norm < 1e-3 * sigma || norm > 1e6 * Math.max(1, sigma)) {
        x = start.map((v) => v + sigma * normal());
      }
      const u = greedy(x).map((v) => v + sigma * normal());
      const next = toFiniteVector(step(x.slice(), u.slice()), name);
      if (next.length !== n)
        throw new RangeError(`${name}: the environment must return ${n} states`);
      visited.push(x.slice());
      const z = [...x, ...u];
      const zNext = [...next, ...greedy(next)];
      const scale =
        1 /
        Math.max(
          1e-300,
          z.reduce((a, v) => a + v * v, 0)
        );
      const cost = quad(W, z);
      if (policyIteration) {
        const f1 = features(zNext);
        rows.push(features(z).map((v, i) => scale * (v - f1[i])));
        rhs.push([scale * cost]);
      } else {
        rows.push(features(z).map((v) => scale * v));
        rhs.push([scale * (cost + quad(H, zNext))]);
      }
      x = next;
    }
    const theta = leastSquares(rows, rhs, name);
    const nextH = H.map((r) => r.slice());
    let at = 0;
    for (let i = 0; i < size; i++) {
      for (let j = i; j < size; j++) {
        nextH[i][j] = theta[at];
        nextH[j][i] = theta[at++];
      }
    }
    const change = maxDifference(nextH, H);
    H = nextH;
    K = solveMatrixSystem(
      H.slice(n).map((r) => r.slice(n)),
      H.slice(n).map((r) => r.slice(0, n)),
      name
    );
    history.push(K.map((r) => r.slice()));
    converged =
      change <=
      tol *
        maxDifference(
          H,
          H.map((r) => r.map(() => 0))
        );
  }
  return {
    feedbackGains: K,
    kernelMatrix: H,
    converged,
    feedbackGainsSequence: history,
    stateResponse: visited,
    batchLength: batch,
  };
}

function maxDifference(A: number[][], B: number[][]): number {
  return A.reduce((m, r, i) => r.reduce((q, v, j) => Math.max(q, Math.abs(v - B[i][j])), m), 0);
}

/** Least-squares solution by a thin QR factorization. */
function leastSquares(M: number[][], b: number[][], name: string): number[] {
  const { Q, R } = matrixQr(M, 'reduced');
  const cols = M[0].length;
  const peak = Math.max(...R.map((r, i) => Math.abs(r[i])));
  if (R.slice(0, cols).some((r, i) => !(Math.abs(r[i]) > 1e-12 * peak))) {
    throw new RangeError(
      `${name}: the exploration does not identify the regulator; raise batchLength`
    );
  }
  const x = R.slice(0, cols).map((_, i) => Q.reduce((s, r, k) => s + r[i] * b[k][0], 0));
  for (let i = cols - 1; i >= 0; i--) {
    for (let j = i + 1; j < cols; j++) x[i] -= R[i][j] * x[j];
    x[i] /= R[i][i];
  }
  return x;
}

/** Stage-cost matrix `[Q P; P^T R]`. */
function stageCost(weights: RegulatorWeights, n: number, m: number, name: string): number[][] {
  const block = (v: RegulatorWeights[0], size: number, label: string): number[][] => {
    if (typeof v === 'number') {
      const s = toWeightMatrix(v, name)[0][0];
      return Array.from({ length: size }, (_, i) =>
        Array.from({ length: size }, (_2, j) => (i === j ? s : 0))
      );
    }
    const M = toWeightMatrix(v, name);
    if (M.length !== size || M[0].length !== size) {
      throw new RangeError(`${name}: ${label} must be ${size} x ${size}`);
    }
    return M.map((r, i) => r.map((e, j) => (e + M[j][i]) / 2));
  };
  const Q = block(weights[0], n, 'Q');
  const R = block(weights[1], m, 'R');
  const P =
    weights.length === 3
      ? toFiniteMatrix(weights[2], name)
      : Q.map(() => new Array<number>(m).fill(0));
  if (P.length !== n || P[0].length !== m) throw new RangeError(`${name}: P must be ${n} x ${m}`);
  return [...Q.map((r, i) => [...r, ...P[i]]), ...R.map((r, i) => [...P.map((q) => q[i]), ...r])];
}
