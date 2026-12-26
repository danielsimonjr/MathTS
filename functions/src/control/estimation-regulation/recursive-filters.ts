/**
 * Recursive state estimators for nonlinear discrete-time models:
 * `extendedKalmanFilter`, `unscentedKalmanFilter`, `particleFilter`.
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import {
  addMat,
  invertMatrix,
  matVec,
  mulMat,
  scaleMat,
  subMat,
  symmetrizeMat,
  toFiniteVector,
  transposeMat,
  eyeMat,
} from '../linalg-helpers.js';
import { createRng } from '@danielsimonjr/mathts-statistics/internal/analysis';
import { type WeightMatrixInput, toWeightMatrix } from '../design.js';
import type { ControlVectorInput } from '../types.js';

/**
 * State transition or measurement function of a Kalman filter: `(x, ...args) => value`, or
 * `(x, noise, ...args) => value` when the noise is not additive.
 */
export type FilterFunction = (
  x: number[],
  ...args: readonly (readonly number[] | number)[]
) => readonly number[] | number;

/**
 * Jacobian of a {@link FilterFunction}: `dF/dx`, or `[dF/dx, dF/dnoise]` when the noise is
 * not additive.
 */
export type FilterJacobian = (
  x: number[],
  ...args: readonly (readonly number[] | number)[]
) =>
  | readonly (readonly number[])[]
  | readonly [readonly (readonly number[])[], readonly (readonly number[])[]];

/** Options shared by both Kalman filters. */
export interface RecursiveFilterOptions {
  /** Process noise covariance; a scalar means a multiple of `I` (default 1). */
  processNoise?: WeightMatrixInput;
  /** Measurement noise covariance; a scalar means a multiple of `I` (default 1). */
  measurementNoise?: WeightMatrixInput;
  /** Covariance of the initial state; a scalar means a multiple of `I` (default 1). */
  stateCovariance?: WeightMatrixInput;
  /** `x[k+1] = f(x[k], u) + w` (default `true`) or `f(x[k], w, u)`. */
  hasAdditiveProcessNoise?: boolean;
  /** `y[k] = h(x[k], u) + v` (default `true`) or `h(x[k], v, u)`. */
  hasAdditiveMeasurementNoise?: boolean;
}

/** Options of {@link extendedKalmanFilter}. */
export interface ExtendedKalmanFilterOptions extends RecursiveFilterOptions {
  /** Jacobian of the state transition function (default: finite differences). */
  stateTransitionJacobian?: FilterJacobian;
  /** Jacobian of the measurement function (default: finite differences). */
  measurementJacobian?: FilterJacobian;
}

/** Options of {@link unscentedKalmanFilter}. */
export interface UnscentedKalmanFilterOptions extends RecursiveFilterOptions {
  /** Spread of the sigma points, in `(0, 1]` (default `1e-3`). */
  alpha?: number;
  /** Prior knowledge of the distribution; 2 is optimal for Gaussians (default 2). */
  beta?: number;
  /** Secondary scaling, at least 0 (default 0). */
  kappa?: number;
}

/** State estimate with its covariance. */
export interface FilterEstimate {
  /** State estimate. */
  state: number[];
  /** Covariance of the estimation error. */
  covariance: number[][];
}

/** Innovation with its covariance. */
export interface FilterResidual {
  /** `y - yhat`. */
  residual: number[];
  /** Covariance of the innovation. */
  covariance: number[][];
}

/** Transposed lower Cholesky factor `U` of a positive semidefinite matrix, `P = U^T U`. */
function covarianceRoot(P: readonly (readonly number[])[], name: string): number[][] {
  const n = P.length;
  const U = P.map((r) => r.map(() => 0));
  const floor = 1e-12 * P.reduce((m, r, i) => Math.max(m, Math.abs(r[i])), 0);
  for (let j = 0; j < n; j++) {
    let d = P[j][j];
    for (let k = 0; k < j; k++) d -= U[k][j] * U[k][j];
    if (d < -floor) throw new RangeError(`${name}: a covariance is not positive semidefinite`);
    if (d <= floor) {
      // A zero pivot of a semidefinite matrix has a zero row.
      for (let i = j + 1; i < n; i++) {
        let v = P[j][i];
        for (let k = 0; k < j; k++) v -= U[k][j] * U[k][i];
        if (Math.abs(v) > 1e-6 * Math.sqrt(Math.abs(P[j][j] * P[i][i])) + floor) {
          throw new RangeError(`${name}: a covariance is not positive semidefinite`);
        }
      }
      continue;
    }
    U[j][j] = Math.sqrt(d);
    for (let i = j + 1; i < n; i++) {
      let v = P[j][i];
      for (let k = 0; k < j; k++) v -= U[k][j] * U[k][i];
      U[j][i] = v / U[j][j];
    }
  }
  return U;
}

type Extra = readonly (readonly number[] | number)[];

interface Moments {
  mean: number[];
  /** Covariance of the function value, additive noise included. */
  cov: number[][];
  /** Cross covariance between state and function value. */
  cross: number[][];
}

function covariance(
  value: WeightMatrixInput | undefined,
  size: number | undefined,
  label: string,
  name: string
): number[][] | number {
  if (value === undefined || typeof value === 'number') {
    const v = value ?? 1;
    if (!Number.isFinite(v) || v < 0) {
      throw new RangeError(`${name}: ${label} must be finite and >= 0, got ${v}`);
    }
    return size === undefined ? v : scaleMat(eyeMat(size), v);
  }
  const M = toWeightMatrix(value, name);
  if (M.length !== M[0].length || (size !== undefined && M.length !== size)) {
    throw notSquareError(
      `${name}: ${label} must be a square matrix${size === undefined ? '' : ` of size ${size}`}`
    );
  }
  if (
    M.some((r, i) =>
      r.some((v, j) => Math.abs(v - M[j][i]) > 1e-10 * (Math.abs(v) + Math.abs(M[j][i])))
    )
  ) {
    throw new RangeError(`${name}: ${label} must be symmetric`);
  }
  covarianceRoot(M, name);
  return symmetrizeMat(M);
}

const sized = (value: number[][] | number, n: number, label: string, name: string): number[][] => {
  if (typeof value === 'number') return scaleMat(eyeMat(n), value);
  if (value.length !== n) throw new RangeError(`${name}: ${label} must be ${n} x ${n}`);
  return value;
};

function outputVector(value: readonly number[] | number, label: string, name: string): number[] {
  const v = typeof value === 'number' ? [value] : value;
  if (!Array.isArray(v) || v.some((e) => typeof e !== 'number')) {
    throw new TypeError(`${name}: ${label} must return a number or an array of numbers`);
  }
  if (v.some((e) => !Number.isFinite(e))) {
    throw new RangeError(`${name}: ${label} returned a value that is not finite`);
  }
  return [...v];
}

/** Common state of the two Kalman filters; the subclasses supply the moment transform. */
abstract class RecursiveKalmanFilter {
  protected x: number[];
  protected P: number[][];
  protected readonly Q: number[][] | number;
  protected readonly R: number[][] | number;
  protected readonly additiveW: boolean;
  protected readonly additiveV: boolean;

  /** Validate the functions, the initial state and the covariances. */
  constructor(
    protected readonly f: FilterFunction,
    protected readonly h: FilterFunction,
    initialState: ControlVectorInput,
    options: RecursiveFilterOptions,
    protected readonly name: string
  ) {
    if (typeof f !== 'function' || typeof h !== 'function') {
      throw new TypeError(`${name}: the state transition and measurement functions are required`);
    }
    if (typeof options !== 'object' || options === null) {
      throw new TypeError(`${name}: options must be an object`);
    }
    this.x = toFiniteVector(initialState, name);
    if (this.x.length === 0) throw new RangeError(`${name}: the initial state must not be empty`);
    const n = this.x.length;
    this.P = sized(
      covariance(options.stateCovariance, n, 'stateCovariance', name),
      n,
      'stateCovariance',
      name
    );
    this.additiveW = options.hasAdditiveProcessNoise ?? true;
    this.additiveV = options.hasAdditiveMeasurementNoise ?? true;
    this.Q = covariance(options.processNoise, this.additiveW ? n : undefined, 'processNoise', name);
    this.R = covariance(options.measurementNoise, undefined, 'measurementNoise', name);
  }

  /** Current state estimate. */
  get state(): number[] {
    return this.x.slice();
  }

  /** Covariance of the current state estimate. */
  get stateCovariance(): number[][] {
    return this.P.map((r) => r.slice());
  }

  protected abstract transform(
    fn: FilterFunction,
    which: 'f' | 'h',
    noise: number[][] | number,
    additive: boolean,
    args: Extra
  ): Moments;

  /**
   * Time update: advance the estimate to the next sample.
   *
   * @param args - Extra arguments of the state transition function
   * @returns Predicted state and covariance
   */
  predict(...args: Extra): FilterEstimate {
    const m = this.transform(this.f, 'f', this.Q, this.additiveW, args);
    if (m.mean.length !== this.x.length) {
      throw new RangeError(
        `${this.name}: the state transition function must return ${this.x.length} values`
      );
    }
    this.x = m.mean;
    this.P = symmetrizeMat(m.cov);
    return { state: this.state, covariance: this.stateCovariance };
  }

  /**
   * Innovation of a measurement without an update of the filter.
   *
   * @param y - Measurement
   * @param args - Extra arguments of the measurement function
   */
  residual(y: ControlVectorInput | number, ...args: Extra): FilterResidual {
    const { residual, cov } = this.innovation(y, args);
    return { residual, covariance: symmetrizeMat(cov) };
  }

  private innovation(
    y: ControlVectorInput | number,
    args: Extra
  ): Moments & { residual: number[] } {
    const z = toFiniteVector(typeof y === 'number' ? [y] : y, this.name);
    const m = this.transform(this.h, 'h', this.R, this.additiveV, args);
    if (m.mean.length !== z.length) {
      throw new RangeError(
        `${this.name}: the measurement has ${z.length} values, the measurement function ${m.mean.length}`
      );
    }
    return { ...m, residual: z.map((v, i) => v - m.mean[i]) };
  }

  /**
   * Measurement update: correct the estimate with a measurement.
   *
   * @param y - Measurement
   * @param args - Extra arguments of the measurement function
   * @returns Corrected state and covariance
   */
  correct(y: ControlVectorInput | number, ...args: Extra): FilterEstimate {
    const m = this.innovation(y, args);
    const S = symmetrizeMat(m.cov);
    const K = mulMat(m.cross, invertMatrix(S, this.name));
    this.x = matVec(K, m.residual).map((v, i) => v + this.x[i]);
    this.P = symmetrizeMat(subMat(this.P, mulMat(mulMat(K, S), transposeMat(K))));
    return { state: this.state, covariance: this.stateCovariance };
  }
}

/** Five-point finite-difference Jacobian of `fn` at `x`. */
function differenceJacobian(fn: (x: number[]) => number[], x: readonly number[]): number[][] {
  const cols = x.map((v, j) => {
    const h = 1e-3 * Math.max(1, Math.abs(v));
    const at = (d: number): number[] => fn(x.map((e, i) => (i === j ? e + d : e)));
    const [a, b, c, d] = [at(-2 * h), at(-h), at(h), at(2 * h)];
    return a.map((_, i) => (a[i] - 8 * b[i] + 8 * c[i] - d[i]) / (12 * h));
  });
  return cols[0].map((_, i) => cols.map((c) => c[i]));
}

/**
 * Extended Kalman filter: the nonlinear functions are linearized at the current estimate.
 * Create it with {@link extendedKalmanFilter}.
 */
export class ExtendedKalmanFilter extends RecursiveKalmanFilter {
  private readonly jacF?: FilterJacobian;
  private readonly jacH?: FilterJacobian;

  /** See {@link extendedKalmanFilter}. */
  constructor(
    f: FilterFunction,
    h: FilterFunction,
    initialState: ControlVectorInput,
    options: ExtendedKalmanFilterOptions = {}
  ) {
    super(f, h, initialState, options, 'extendedKalmanFilter');
    this.jacF = options.stateTransitionJacobian;
    this.jacH = options.measurementJacobian;
  }

  protected transform(
    fn: FilterFunction,
    which: 'f' | 'h',
    noise: number[][] | number,
    additive: boolean,
    args: Extra
  ): Moments {
    const label = which === 'f' ? 'the state transition function' : 'the measurement function';
    const x = this.x;
    const q = additive ? 0 : typeof noise === 'number' ? 1 : noise.length;
    const w0 = new Array<number>(q).fill(0);
    const call = (s: number[], w: number[]): number[] =>
      outputVector(
        additive ? fn(s.slice(), ...args) : fn(s.slice(), w.slice(), ...args),
        label,
        this.name
      );
    const mean = call(x, w0);
    const jac = which === 'f' ? this.jacF : this.jacH;
    let F: number[][];
    let G: number[][] | undefined;
    if (jac !== undefined) {
      const J = additive ? jac(x.slice(), ...args) : jac(x.slice(), w0.slice(), ...args);
      const copy = (M: unknown, cols: number): number[][] => {
        if (
          !Array.isArray(M) ||
          M.length !== mean.length ||
          M.some(
            (r) => !Array.isArray(r) || r.length !== cols || r.some((v) => !Number.isFinite(v))
          )
        ) {
          throw new RangeError(
            `${this.name}: the Jacobian of ${label} must be ${mean.length} x ${cols} and finite`
          );
        }
        return (M as number[][]).map((r) => r.slice());
      };
      F = copy(additive ? J : J[0], x.length);
      if (!additive) G = copy(J[1], q);
    } else {
      F = differenceJacobian((s) => call(s, w0), x);
      if (!additive) G = differenceJacobian((w) => call(x, w), w0);
    }
    const cross = mulMat(this.P, transposeMat(F));
    const base = mulMat(F, cross);
    const N =
      G === undefined
        ? sized(noise, mean.length, which === 'f' ? 'processNoise' : 'measurementNoise', this.name)
        : mulMat(mulMat(G, sized(noise, q, 'noise', this.name)), transposeMat(G));
    return { mean, cov: addMat(base, N), cross };
  }
}

/**
 * Unscented Kalman filter: the nonlinear functions map a set of sigma points.
 * Create it with {@link unscentedKalmanFilter}.
 */
export class UnscentedKalmanFilter extends RecursiveKalmanFilter {
  private readonly alpha: number;
  private readonly beta: number;
  private readonly kappa: number;

  /** See {@link unscentedKalmanFilter}. */
  constructor(
    f: FilterFunction,
    h: FilterFunction,
    initialState: ControlVectorInput,
    options: UnscentedKalmanFilterOptions = {}
  ) {
    super(f, h, initialState, options, 'unscentedKalmanFilter');
    const { alpha = 1e-3, beta = 2, kappa = 0 } = options;
    if (!(alpha > 0 && alpha <= 1)) {
      throw new RangeError(`unscentedKalmanFilter: alpha must be in (0, 1], got ${String(alpha)}`);
    }
    if (!Number.isFinite(beta) || beta < 0 || !Number.isFinite(kappa) || kappa < 0) {
      throw new RangeError('unscentedKalmanFilter: beta and kappa must be finite and >= 0');
    }
    this.alpha = alpha;
    this.beta = beta;
    this.kappa = kappa;
  }

  protected transform(
    fn: FilterFunction,
    which: 'f' | 'h',
    noise: number[][] | number,
    additive: boolean,
    args: Extra
  ): Moments {
    const label = which === 'f' ? 'the state transition function' : 'the measurement function';
    const n = this.x.length;
    const q = additive ? 0 : typeof noise === 'number' ? 1 : noise.length;
    const size = n + q;
    const c = this.alpha * this.alpha * (size + this.kappa);
    const Lx = covarianceRoot(this.P, this.name);
    const Lw = additive ? [] : covarianceRoot(sized(noise, q, 'noise', this.name), this.name);
    const offsets: number[][] = [];
    for (const U of [Lx, Lw]) {
      const shift = U === Lx ? 0 : n;
      for (const row of U) {
        const d = new Array<number>(size).fill(0);
        row.forEach((v, j) => {
          d[shift + j] = v * Math.sqrt(c);
        });
        offsets.push(d);
      }
    }
    const call = (d: readonly number[]): number[] => {
      const s = this.x.map((v, i) => v + d[i]);
      const w = d.slice(n);
      return outputVector(additive ? fn(s, ...args) : fn(s, w, ...args), label, this.name);
    };
    const center = call(new Array<number>(size).fill(0));
    const pairs = offsets.map((d) => ({ d, plus: call(d), minus: call(d.map((v) => -v)) }));
    const wi = 1 / (2 * c);
    // The weights sum to 1, so moments about the center point avoid the large central weight.
    const shift = center.map((v, i) =>
      pairs.reduce((s, p) => s + wi * (p.plus[i] - v + (p.minus[i] - v)), 0)
    );
    const mean = center.map((v, i) => v + shift[i]);
    const m = mean.length;
    const cov = mean.map(() => new Array<number>(m).fill(0));
    const cross = this.x.map(() => new Array<number>(m).fill(0));
    for (const { d, plus, minus } of pairs) {
      for (let i = 0; i < m; i++) {
        const a = plus[i] - center[i];
        const b = minus[i] - center[i];
        for (let j = 0; j < m; j++) {
          cov[i][j] += wi * (a * (plus[j] - center[j]) + b * (minus[j] - center[j]));
        }
        for (let k = 0; k < n; k++) cross[k][i] += wi * d[k] * (a - b);
      }
    }
    // Sum of covariance weights is 2 - alpha^2 + beta.
    const corr = this.beta - this.alpha * this.alpha;
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < m; j++) cov[i][j] += corr * shift[i] * shift[j];
    }
    const N = additive
      ? sized(noise, m, which === 'f' ? 'processNoise' : 'measurementNoise', this.name)
      : undefined;
    return { mean, cov: N ? addMat(cov, N) : cov, cross };
  }
}

/**
 * Extended Kalman filter object (MATLAB `extendedKalmanFilter`).
 *
 * Call `predict()` for the time update and `correct(y)` for the measurement update; both
 * return `{ state, covariance }` and update the object. `residual(y)` returns the innovation.
 * Extra arguments pass through to the model functions.
 *
 * @param stateTransitionFcn - `x[k+1] = f(x[k], ...args)`, or `f(x, w, ...args)`
 * @param measurementFcn - `y[k] = h(x[k], ...args)`, or `h(x, v, ...args)`
 * @param initialState - Initial state estimate
 * @param options - Noise covariances, Jacobians and noise structure
 * @returns Filter object
 *
 * @example
 * const kf = extendedKalmanFilter((x) => [0.9 * x[0]], (x) => [x[0]], [1]);
 * kf.predict().state; // => [0.9]
 */
export function extendedKalmanFilter(
  stateTransitionFcn: FilterFunction,
  measurementFcn: FilterFunction,
  initialState: ControlVectorInput,
  options: ExtendedKalmanFilterOptions = {}
): ExtendedKalmanFilter {
  return new ExtendedKalmanFilter(stateTransitionFcn, measurementFcn, initialState, options);
}

/**
 * Unscented Kalman filter object (MATLAB `unscentedKalmanFilter`).
 *
 * Same interface as {@link extendedKalmanFilter}, without Jacobians. `2n + 1` sigma points
 * are drawn again from the predicted estimate before each correction.
 *
 * @param stateTransitionFcn - `x[k+1] = f(x[k], ...args)`, or `f(x, w, ...args)`
 * @param measurementFcn - `y[k] = h(x[k], ...args)`, or `h(x, v, ...args)`
 * @param initialState - Initial state estimate
 * @param options - Noise covariances, `alpha`, `beta`, `kappa` and noise structure
 * @returns Filter object
 *
 * @example
 * const kf = unscentedKalmanFilter((x) => [Math.sin(x[0])], (x) => [x[0]], [1]);
 * kf.predict();
 * kf.correct([0.8]).state;
 */
export function unscentedKalmanFilter(
  stateTransitionFcn: FilterFunction,
  measurementFcn: FilterFunction,
  initialState: ControlVectorInput,
  options: UnscentedKalmanFilterOptions = {}
): UnscentedKalmanFilter {
  return new UnscentedKalmanFilter(stateTransitionFcn, measurementFcn, initialState, options);
}

/** Random draws handed to the state transition function of a {@link particleFilter}. */
export interface ParticleRandom {
  /** Uniform draw in `[0, 1)`. */
  uniform(): number;
  /** Standard normal draw. */
  normal(): number;
}

/** State transition of one particle; draw the process noise from `random`. */
export type ParticleTransition = (
  x: number[],
  random: ParticleRandom,
  ...args: readonly (readonly number[] | number)[]
) => readonly number[] | number;

/** Likelihood `p(y | x) >= 0` of a measurement for one particle, up to a constant factor. */
export type ParticleLikelihood = (
  x: number[],
  y: number[],
  ...args: readonly (readonly number[] | number)[]
) => number;

/** Resampling schemes of {@link particleFilter}. */
export type ParticleResamplingMethod = 'multinomial' | 'systematic' | 'stratified' | 'residual';

/** Options of {@link particleFilter}. */
export interface ParticleFilterOptions {
  /** Seed of the random generator; omit for a time-based seed. */
  seed?: number | string;
  /** Resampling scheme (default `'multinomial'`). */
  resamplingMethod?: ParticleResamplingMethod;
  /** Resample when the effective particle ratio falls below this value (default 0.5). */
  minEffectiveParticleRatio?: number;
  /** Estimate from the weighted mean (default) or the particle with the largest weight. */
  stateEstimationMethod?: 'mean' | 'maxweight';
}

/** Particle filter object; create it with {@link particleFilter}. */
export class ParticleFilter {
  private points: number[][] = [];
  private w: number[] = [];
  private readonly random: ParticleRandom;
  private readonly method: ParticleResamplingMethod;
  private readonly ratio: number;
  private readonly estimator: 'mean' | 'maxweight';

  /** See {@link particleFilter}. */
  constructor(
    private readonly transition: ParticleTransition,
    private readonly likelihood: ParticleLikelihood,
    options: ParticleFilterOptions = {}
  ) {
    if (typeof transition !== 'function' || typeof likelihood !== 'function') {
      throw new TypeError('particleFilter: the transition and likelihood functions are required');
    }
    const uniform = createRng(options.seed ?? null);
    this.random = {
      uniform,
      normal: () => Math.sqrt(-2 * Math.log(1 - uniform())) * Math.cos(2 * Math.PI * uniform()),
    };
    this.method = options.resamplingMethod ?? 'multinomial';
    if (!['multinomial', 'systematic', 'stratified', 'residual'].includes(this.method)) {
      throw new RangeError(`particleFilter: unknown resampling method '${String(this.method)}'`);
    }
    this.ratio = options.minEffectiveParticleRatio ?? 0.5;
    if (!(this.ratio >= 0 && this.ratio <= 1)) {
      throw new RangeError('particleFilter: minEffectiveParticleRatio must be in [0, 1]');
    }
    this.estimator = options.stateEstimationMethod ?? 'mean';
    if (this.estimator !== 'mean' && this.estimator !== 'maxweight') {
      throw new RangeError("particleFilter: stateEstimationMethod must be 'mean' or 'maxweight'");
    }
  }

  private count(value: number): number {
    if (!Number.isInteger(value) || value < 1) {
      throw new RangeError(
        `particleFilter: the particle count must be a positive integer, got ${String(value)}`
      );
    }
    return value;
  }

  /**
   * Draw the particles from a normal distribution.
   *
   * @param numParticles - Number of particles
   * @param mean - Mean of the state
   * @param cov - Covariance; a scalar means a multiple of `I`
   * @returns The filter itself
   */
  initialize(numParticles: number, mean: ControlVectorInput, cov: WeightMatrixInput): this {
    const N = this.count(numParticles);
    const mu = toFiniteVector(mean, 'particleFilter');
    const n = mu.length;
    if (n === 0) throw new RangeError('particleFilter: the state must not be empty');
    const P = sized(
      covariance(cov, n, 'covariance', 'particleFilter'),
      n,
      'covariance',
      'particleFilter'
    );
    const Ut = transposeMat(covarianceRoot(P, 'particleFilter'));
    this.points = Array.from({ length: N }, () => {
      const z = mu.map(() => this.random.normal());
      return matVec(Ut, z).map((v, i) => v + mu[i]);
    });
    this.w = new Array<number>(N).fill(1 / N);
    return this;
  }

  /**
   * Draw the particles uniformly from a box.
   *
   * @param numParticles - Number of particles
   * @param bounds - One `[low, high]` pair per state
   * @returns The filter itself
   */
  initializeUniform(numParticles: number, bounds: readonly (readonly [number, number])[]): this {
    const N = this.count(numParticles);
    if (
      !Array.isArray(bounds) ||
      bounds.length === 0 ||
      bounds.some(
        (b) => !Array.isArray(b) || b.length !== 2 || !(b[0] <= b[1]) || !b.every(Number.isFinite)
      )
    ) {
      throw new RangeError('particleFilter: bounds must hold finite [low, high] pairs');
    }
    this.points = Array.from({ length: N }, () =>
      bounds.map(([lo, hi]) => lo + (hi - lo) * this.random.uniform())
    );
    this.w = new Array<number>(N).fill(1 / N);
    return this;
  }

  /** Particles, one state per row. */
  get particles(): number[][] {
    return this.points.map((p) => p.slice());
  }

  /** Normalized particle weights. */
  get weights(): number[] {
    return this.w.slice();
  }

  /** State estimate and the weighted covariance of the particles. */
  getStateEstimate(): FilterEstimate {
    this.requireParticles();
    const n = this.points[0].length;
    const mean = Array.from({ length: n }, (_, i) =>
      this.points.reduce((s, p, k) => s + this.w[k] * p[i], 0)
    );
    const cov = mean.map((_, i) =>
      mean.map((_v, j) =>
        this.points.reduce((s, p, k) => s + this.w[k] * (p[i] - mean[i]) * (p[j] - mean[j]), 0)
      )
    );
    if (this.estimator === 'mean') return { state: mean, covariance: cov };
    const best = this.w.reduce((b, v, k) => (v > this.w[b] ? k : b), 0);
    return { state: this.points[best].slice(), covariance: cov };
  }

  private requireParticles(): void {
    if (this.points.length === 0) {
      throw new RangeError('particleFilter: call initialize before predict or correct');
    }
  }

  /**
   * Time update: move every particle through the state transition function.
   *
   * @param args - Extra arguments of the state transition function
   * @returns Predicted state and covariance
   */
  predict(...args: Extra): FilterEstimate {
    this.requireParticles();
    const n = this.points[0].length;
    this.points = this.points.map((p) => {
      const next = outputVector(
        this.transition(p.slice(), this.random, ...args),
        'the state transition function',
        'particleFilter'
      );
      if (next.length !== n) {
        throw new RangeError(
          `particleFilter: the state transition function must return ${n} values`
        );
      }
      return next;
    });
    return this.getStateEstimate();
  }

  /**
   * Measurement update: reweight the particles, estimate the state, and resample when the
   * effective particle ratio is too small.
   *
   * @param y - Measurement
   * @param args - Extra arguments of the likelihood function
   * @returns Corrected state and covariance, from the weights before resampling
   */
  correct(y: ControlVectorInput | number, ...args: Extra): FilterEstimate {
    this.requireParticles();
    const z = toFiniteVector(typeof y === 'number' ? [y] : y, 'particleFilter');
    const raw = this.points.map((p, k) => {
      const l = this.likelihood(p.slice(), z.slice(), ...args);
      if (typeof l !== 'number' || !Number.isFinite(l) || l < 0) {
        throw new RangeError(
          `particleFilter: the likelihood must be finite and >= 0, got ${String(l)}`
        );
      }
      return l * this.w[k];
    });
    const total = raw.reduce((s, v) => s + v, 0);
    if (!(total > 0)) {
      throw new RangeError(
        'particleFilter: every particle has zero likelihood for the measurement'
      );
    }
    this.w = raw.map((v) => v / total);
    const estimate = this.getStateEstimate();
    const effective = 1 / this.w.reduce((s, v) => s + v * v, 0) / this.w.length;
    if (effective < this.ratio) this.resample();
    return estimate;
  }

  private resample(): void {
    const N = this.points.length;
    const w = this.w;
    const u = (): number => this.random.uniform();
    let marks: number[];
    const chosen: number[] = [];
    let weights = w;
    if (this.method === 'residual') {
      const copies = w.map((v) => Math.floor(N * v));
      copies.forEach((c, k) => {
        for (let i = 0; i < c; i++) chosen.push(k);
      });
      const rest = w.map((v, k) => N * v - copies[k]);
      const sum = rest.reduce((s, v) => s + v, 0);
      weights = sum > 0 ? rest.map((v) => v / sum) : w;
      marks = Array.from({ length: N - chosen.length }, u);
    } else if (this.method === 'systematic') {
      const start = u();
      marks = Array.from({ length: N }, (_, i) => (i + start) / N);
    } else if (this.method === 'stratified') {
      marks = Array.from({ length: N }, (_, i) => (i + u()) / N);
    } else {
      marks = Array.from({ length: N }, u);
    }
    marks.sort((a, b) => a - b);
    let k = 0;
    let acc = weights[0];
    for (const mark of marks) {
      while (mark >= acc && k < N - 1) acc += weights[++k];
      chosen.push(k);
    }
    this.points = chosen.map((i) => this.points[i].slice());
    this.w = new Array<number>(N).fill(1 / N);
  }
}

/**
 * Particle filter object (MATLAB `particleFilter`).
 *
 * Call `initialize(N, mean, covariance)` or `initializeUniform(N, bounds)` first, then
 * `predict()` and `correct(y)` for every sample. The functions act on one particle at a
 * time, and the transition function draws its process noise from the `random` argument, so a
 * `seed` makes a run reproducible.
 *
 * @param stateTransitionFcn - `(x, random, ...args) => xNext`
 * @param measurementLikelihoodFcn - `(x, y, ...args) => likelihood`
 * @param options - Seed, resampling policy and estimation method
 * @returns Filter object
 *
 * @example
 * const pf = particleFilter(
 *   (x, r) => [0.9 * x[0] + 0.1 * r.normal()],
 *   (x, y) => Math.exp(-0.5 * ((y[0] - x[0]) / 0.2) ** 2),
 *   { seed: 1 }
 * ).initialize(500, [0], 1);
 * pf.predict();
 * pf.correct([0.4]).state;
 */
export function particleFilter(
  stateTransitionFcn: ParticleTransition,
  measurementLikelihoodFcn: ParticleLikelihood,
  options: ParticleFilterOptions = {}
): ParticleFilter {
  return new ParticleFilter(stateTransitionFcn, measurementLikelihoodFcn, options);
}
