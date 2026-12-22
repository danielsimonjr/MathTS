/**
 * Gaussian-process regression (`gaussianProcessRegression`, `gpRegression`, and
 * MATLAB-compatible `fitrgp`).
 *
 * Fits a GP prior with isotropic or ARD covariance kernels (`rbf` /
 * `squaredexponential`, `exponential`, `matern32`, `matern52`,
 * `rationalquadratic`, and their `ard*` counterparts), optional explicit basis
 * functions (`none`, `constant`, `linear`, `pureQuadratic`), and optional
 * marginal-likelihood hyperparameter optimization via BFGS.
 *
 * @packageDocumentation
 */
import { mathTyped } from '@danielsimonjr/mathts-core';
import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import {
  cholesky,
  vectorCoordinates,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  smBackSolveTranspose,
  smBfgs,
  smDot,
  smForwardSolve,
  smInvertMatrix,
  smMatVec,
  smStd,
} from './model-linalg.js';

/** Supported covariance kernels (isotropic and ARD). */
export type GPKernel =
  | 'rbf'
  | 'squaredexponential'
  | 'exponential'
  | 'matern32'
  | 'matern52'
  | 'rationalquadratic'
  | 'ardsquaredexponential'
  | 'ardexponential'
  | 'ardmatern32'
  | 'ardmatern52'
  | 'ardrationalquadratic';

/** Explicit mean basis functions for universal Kriging / `fitrgp`. */
export type GPBasisFunction = 'none' | 'constant' | 'linear' | 'pureQuadratic';

/** Options for {@link gaussianProcessRegression} and {@link fitrgp}. */
export interface GPOptions {
  /** Covariance kernel (default `'rbf'` for `gaussianProcessRegression`, `'squaredexponential'` for `fitrgp`). */
  kernel?: GPKernel;
  /** Isotropic length-scale `ℓ > 0` or per-dimension vector for ARD kernels (default `1`). */
  lengthScale?: number | readonly number[];
  /** Signal variance `σ_f² > 0` (default `1`). */
  signalVariance?: number;
  /** I.i.d. Gaussian noise variance `σ_n² >= 0` (default `1e-10` for `gaussianProcessRegression`, auto-fit for `fitrgp`). */
  noise?: number;
  /** Rational quadratic shape parameter `α > 0` (default `1`). */
  alpha?: number;
  /** Explicit basis function for the GP mean (default `'none'` for `gaussianProcessRegression`, `'constant'` for `fitrgp`). */
  basis?: GPBasisFunction;
  /** Optimize kernel/noise hyperparameters by maximizing log marginal likelihood via BFGS (default `false` for `gaussianProcessRegression`, `true` for `fitrgp`). */
  optimize?: boolean;
  /** Maximum BFGS iterations when `optimize: true` (default `120`). */
  maxIter?: number;
}

/** Posterior prediction at a set of test points. */
export interface GPPrediction {
  /** Posterior mean at each test point. */
  mean: number[];
  /** Posterior variance at each test point (`>= 0`). */
  variance: number[];
  /** Posterior standard deviation at each test point (`sqrt(variance)`). */
  std: number[];
}

/** A fitted Gaussian-process regression model. */
export interface GPModel {
  /** Predict posterior mean, variance, and std at new test points. */
  predict(Xstar: NativeMatrixInput<readonly (readonly number[])[]>): GPPrediction;
  /** Log marginal likelihood `log p(y | X)` of the training data. */
  logMarginalLikelihood: number;
  /** Resolved covariance kernel name. */
  kernel: GPKernel;
  /** Basis function used (`'none'`, `'constant'`, `'linear'`, or `'pureQuadratic'`). */
  basis: GPBasisFunction;
  /** Fitted explicit basis coefficients `β` (empty when `basis === 'none'`). */
  beta: number[];
  /** Fitted length-scale(s) (length `1` for isotropic, `d` for ARD). */
  lengthScales: number[];
  /** Fitted signal variance `σ_f²`. */
  signalVariance: number;
  /** Fitted noise variance `σ_n²`. */
  noiseVariance: number;
  /** Fitted noise standard deviation `σ_n = sqrt(noiseVariance)`. */
  sigma: number;
  /** Rational quadratic shape parameter `α` (when applicable). */
  alpha?: number;
  /** Fitted training predictions. */
  fittedValues: number[];
  /** Training residuals `y - fittedValues`. */
  residuals: number[];
  /** Resubstitution mean squared error on training data. */
  resubLoss: number;
}

const SQRT3 = Math.sqrt(3);
const SQRT5 = Math.sqrt(5);

function isArdKernel(kernel: GPKernel): boolean {
  return kernel.startsWith('ard');
}

function isRqKernel(kernel: GPKernel): boolean {
  return kernel === 'rationalquadratic' || kernel === 'ardrationalquadratic';
}

function scaledDistance(
  a: readonly number[],
  b: readonly number[],
  lengths: readonly number[]
): number {
  const ard = lengths.length > 1;
  let norm = 0;
  for (let i = 0; i < a.length; i++) {
    const ell = ard ? lengths[i] : lengths[0];
    const diff = a[i] - b[i];
    const scaled = Number.isFinite(diff) ? diff / ell : a[i] / ell - b[i] / ell;
    norm = Math.hypot(norm, scaled);
  }
  return norm;
}

function maternKernel(u: number, variance: number, quadratic: boolean): number {
  if (u > 1500) return 0;
  const correction = quadratic ? u + (u * u) / 3 : u;
  if (u < 600) return variance * ((1 + correction) * Math.exp(-u));
  return Math.exp(Math.log(variance) + Math.log1p(correction) - u);
}

function makeKernel(
  kernel: GPKernel,
  lengths: readonly number[],
  sf2: number,
  rqAlpha: number
): (a: readonly number[], b: readonly number[]) => number {
  switch (kernel) {
    case 'rbf':
    case 'squaredexponential':
    case 'ardsquaredexponential':
      return (a, b) => {
        const r = scaledDistance(a, b, lengths);
        return sf2 * Math.exp(-0.5 * r * r);
      };
    case 'exponential':
    case 'ardexponential':
      return (a, b) => {
        const r = scaledDistance(a, b, lengths);
        return sf2 * Math.exp(-r);
      };
    case 'matern32':
    case 'ardmatern32':
      return (a, b) => maternKernel(SQRT3 * scaledDistance(a, b, lengths), sf2, false);
    case 'matern52':
    case 'ardmatern52':
      return (a, b) => maternKernel(SQRT5 * scaledDistance(a, b, lengths), sf2, true);
    case 'rationalquadratic':
    case 'ardrationalquadratic':
      return (a, b) => {
        const r = scaledDistance(a, b, lengths);
        return sf2 * Math.pow(1 + (r * r) / (2 * rqAlpha), -rqAlpha);
      };
    default:
      throw new TypeError(`gaussianProcessRegression: unknown kernel '${String(kernel)}'`);
  }
}

function buildBasisRow(row: readonly number[], basis: GPBasisFunction): number[] {
  if (basis === 'none') return [];
  if (basis === 'constant') return [1];
  if (basis === 'linear') return [1, ...row];
  if (basis === 'pureQuadratic') return [1, ...row, ...row.map((v) => v * v)];
  throw new TypeError(`gaussianProcessRegression: unknown basis '${String(basis)}'`);
}

function normalizeTrainingInputs(
  X: readonly (readonly number[])[],
  y: readonly number[]
): { Xa: number[][]; ya: number[]; dim: number } {
  if (!Array.isArray(X) || X.length === 0) {
    throw new RangeError(
      'gaussianProcessRegression: X must be a non-empty array of feature vectors'
    );
  }
  if (y.length !== X.length) {
    throw new RangeError(
      `gaussianProcessRegression: y length ${y.length} must match number of rows ${X.length}`
    );
  }
  const dim = X[0].length;
  if (dim === 0) {
    throw new RangeError('gaussianProcessRegression: feature vectors must be non-empty');
  }
  const Xa = X.map((row) => {
    if (!Array.isArray(row) || row.length !== dim) {
      throw new RangeError(
        'gaussianProcessRegression: all feature vectors must have the same length'
      );
    }
    return row.map((v) => {
      if (typeof v !== 'number') {
        throw new TypeError('gaussianProcessRegression: X entries must be numbers');
      }
      if (!Number.isFinite(v)) {
        throw new RangeError('gaussianProcessRegression: X must contain finite numbers');
      }
      return v;
    });
  });
  const ya = Array.from(y, (v) => {
    if (typeof v !== 'number') {
      throw new TypeError('gaussianProcessRegression: y entries must be numbers');
    }
    if (!Number.isFinite(v)) {
      throw new RangeError('gaussianProcessRegression: y must contain finite numbers');
    }
    return v;
  });
  return { Xa, ya, dim };
}

interface GpEvaluation {
  L: number[][];
  alphaBar: number[];
  beta: number[];
  W: number[][];
  Ainv: number[][];
  logMarginalLikelihood: number;
  k: (a: readonly number[], b: readonly number[]) => number;
}

function evaluateGp(
  Xa: number[][],
  ya: number[],
  H: number[][],
  kernel: GPKernel,
  lengths: readonly number[],
  sf2: number,
  noise: number,
  rqAlpha: number
): GpEvaluation | null {
  const n = Xa.length;
  const q = H[0]?.length ?? 0;
  const k = makeKernel(kernel, lengths, sf2, rqAlpha);

  const K = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      const kij = k(Xa[i], Xa[j]);
      K[i][j] = kij;
      K[j][i] = kij;
    }
    K[i][i] += noise;
  }

  let L: number[][];
  try {
    L = cholesky(K).L;
  } catch {
    // Small numerical jitter fallback for near-singular matrices during optimization
    const jitter = Math.max(1e-10 * sf2, 1e-12);
    for (let i = 0; i < n; i++) K[i][i] += jitter;
    try {
      L = cholesky(K).L;
    } catch {
      return null;
    }
  }

  let logDetHalf = 0;
  for (let i = 0; i < n; i++) {
    if (!(L[i][i] > 0) || !Number.isFinite(L[i][i])) return null;
    logDetHalf += Math.log(L[i][i]);
  }

  const LinvY = smForwardSolve(L, ya);
  let beta: number[] = [];
  let W: number[][] = [];
  let Ainv: number[][] = [];
  let resid = ya;

  if (q > 0) {
    // W = L^{-1} H  (n x q)
    const Wcols: number[][] = Array.from({ length: q }, (_, col) => {
      const hCol = H.map((row) => row[col]);
      return smForwardSolve(L, hCol);
    });
    W = Array.from({ length: n }, (_, i) => Array.from({ length: q }, (_, c) => Wcols[c][i]));
    const A: number[][] = Array.from({ length: q }, (_, a) =>
      Array.from({ length: q }, (_, b) => smDot(Wcols[a], Wcols[b]) + (a === b ? 1e-12 : 0))
    );
    try {
      Ainv = smInvertMatrix(A, 'fitrgp');
    } catch {
      return null;
    }
    const WtLinvY = Wcols.map((col) => smDot(col, LinvY));
    beta = smMatVec(Ainv, WtLinvY);
    resid = ya.map((yi, i) => yi - smDot(H[i], beta));
  }

  const LinvR = q > 0 ? smForwardSolve(L, resid) : LinvY;
  const alphaBar = smBackSolveTranspose(L, LinvR);
  const rTa = smDot(resid, alphaBar);
  const logMarginalLikelihood = -0.5 * rTa - logDetHalf - (n / 2) * Math.log(2 * Math.PI);

  if (!Number.isFinite(logMarginalLikelihood)) return null;
  return { L, alphaBar, beta, W, Ainv, logMarginalLikelihood, k };
}

function fitGpCore(
  XInput: NativeMatrixInput<readonly (readonly number[])[]>,
  targets: readonly number[] | VectorMatrix,
  options: GPOptions,
  defaults: { kernel: GPKernel; basis: GPBasisFunction; optimize: boolean; defaultNoise: number }
): GPModel {
  const X: readonly (readonly number[])[] = nativeMatrixRows(XInput);
  const y =
    'toArray' in targets ? vectorCoordinates('gaussianProcessRegression', targets) : targets;
  const { Xa, ya, dim } = normalizeTrainingInputs(X, y);
  const n = Xa.length;

  const kernel = options.kernel ?? defaults.kernel;
  const basis = options.basis ?? defaults.basis;
  const optimize = options.optimize ?? defaults.optimize;
  const ard = isArdKernel(kernel);
  const hasRq = isRqKernel(kernel);

  // Validate kernel and basis early
  makeKernel(kernel, ard ? new Array<number>(dim).fill(1) : [1], 1, 1);
  buildBasisRow(Xa[0], basis);

  const yStd = Math.max(smStd(ya, n > 1 ? 1 : 0), 1e-3);
  const xStds = Array.from({ length: dim }, (_, j) => {
    const col = Xa.map((r) => r[j]);
    return Math.max(smStd(col, n > 1 ? 1 : 0), 1e-3);
  });

  let lengths: number[];
  if (options.lengthScale !== undefined) {
    if (typeof options.lengthScale === 'number') {
      if (!(options.lengthScale > 0) || !Number.isFinite(options.lengthScale)) {
        throw new RangeError('gaussianProcessRegression: lengthScale must be positive');
      }
      lengths = ard ? new Array<number>(dim).fill(options.lengthScale) : [options.lengthScale];
    } else if (Array.isArray(options.lengthScale)) {
      if (options.lengthScale.length !== (ard ? dim : 1)) {
        throw new RangeError(
          `gaussianProcessRegression: lengthScale array length must be ${ard ? dim : 1}`
        );
      }
      lengths = options.lengthScale.map((v) => {
        if (!(v > 0) || !Number.isFinite(v)) {
          throw new RangeError('gaussianProcessRegression: lengthScale entries must be positive');
        }
        return v;
      });
    } else {
      throw new TypeError('gaussianProcessRegression: lengthScale must be a number or array');
    }
  } else if (optimize) {
    lengths = ard ? xStds : [xStds.reduce((a, b) => a + b, 0) / dim];
  } else {
    lengths = ard ? new Array<number>(dim).fill(1) : [1];
  }

  let sf2 = options.signalVariance ?? (optimize ? yStd * yStd : 1);
  if (!(sf2 > 0) || !Number.isFinite(sf2)) {
    throw new RangeError('gaussianProcessRegression: signalVariance must be positive');
  }

  let noise =
    options.noise ?? (optimize ? Math.max(0.01 * yStd * yStd, 1e-4) : defaults.defaultNoise);
  if (!(noise >= 0) || !Number.isFinite(noise)) {
    throw new RangeError('gaussianProcessRegression: noise must be non-negative');
  }

  let rqAlpha = options.alpha ?? 1;
  if (!(rqAlpha > 0) || !Number.isFinite(rqAlpha)) {
    throw new RangeError('gaussianProcessRegression: alpha must be positive');
  }

  const H = Xa.map((row) => buildBasisRow(row, basis));

  if (optimize) {
    // Unconstrained log-space optimization: [log(lengths...), log(sf2), log(noise), (log(rqAlpha)?)]
    const nLen = lengths.length;
    const initTheta = [
      ...lengths.map((l) => Math.log(l)),
      Math.log(sf2),
      Math.log(Math.max(noise, 1e-8)),
    ];
    const bounds: [number, number][] = [
      ...lengths.map((): [number, number] => [-10, 12]),
      [-14, 16],
      [-18, 12],
    ];
    if (hasRq) {
      initTheta.push(Math.log(rqAlpha));
      bounds.push([-8, 10]);
    }

    const negLogLik = (theta: number[]): number => {
      const curLens = theta.slice(0, nLen).map((t) => Math.exp(t));
      const curSf2 = Math.exp(theta[nLen]);
      const curNoise = Math.exp(theta[nLen + 1]);
      const curRq = hasRq ? Math.exp(theta[nLen + 2]) : rqAlpha;
      const ev = evaluateGp(Xa, ya, H, kernel, curLens, curSf2, curNoise, curRq);
      return ev ? -ev.logMarginalLikelihood : 1e30;
    };

    const optRes = smBfgs(negLogLik, initTheta, {
      bounds,
      tol: 1e-6,
      maxIter: options.maxIter ?? 120,
    });
    const best = optRes.x;
    lengths = best.slice(0, nLen).map((t) => Math.exp(t));
    sf2 = Math.exp(best[nLen]);
    noise = Math.exp(best[nLen + 1]);
    if (hasRq) rqAlpha = Math.exp(best[nLen + 2]);
  }

  const finalEval = evaluateGp(Xa, ya, H, kernel, lengths, sf2, noise, rqAlpha);
  if (!finalEval) {
    throw new RangeError('gaussianProcessRegression: covariance matrix is not positive definite');
  }
  const { L, alphaBar, beta, W, Ainv, logMarginalLikelihood, k } = finalEval;
  const q = beta.length;

  const predict = (query: NativeMatrixInput<readonly (readonly number[])[]>): GPPrediction => {
    const Xstar = nativeMatrixRows(query);
    const m = Xstar.length;
    const mean = new Array<number>(m);
    const variance = new Array<number>(m);
    const std = new Array<number>(m);
    for (let t = 0; t < m; t++) {
      const xt = Xstar[t];
      if (xt.length !== dim) {
        throw new RangeError(
          'gaussianProcessRegression.predict: test point dimensionality mismatch'
        );
      }
      const ks = new Array<number>(n);
      for (let i = 0; i < n; i++) ks[i] = k(Xa[i], xt);
      let mu = smDot(ks, alphaBar);
      const v = smForwardSolve(L, ks);
      let varT = k(xt, xt) - smDot(v, v);
      if (q > 0) {
        const hx = buildBasisRow(xt, basis);
        mu += smDot(hx, beta);
        // R = h(x*) - W^T v
        const R = new Array<number>(q);
        for (let c = 0; c < q; c++) {
          let wtv = 0;
          for (let i = 0; i < n; i++) wtv += W[i][c] * v[i];
          R[c] = hx[c] - wtv;
        }
        const AinvR = smMatVec(Ainv, R);
        varT += smDot(R, AinvR);
      }
      const clampedVar = Math.max(varT, 0);
      mean[t] = mu;
      variance[t] = clampedVar;
      std[t] = Math.sqrt(clampedVar);
    }
    return { mean, variance, std };
  };

  const trainPred = predict(Xa);
  const residuals = ya.map((yi, i) => yi - trainPred.mean[i]);
  const resubLoss = smDot(residuals, residuals) / n;

  return {
    kernel,
    basis,
    beta,
    lengthScales: lengths,
    signalVariance: sf2,
    noiseVariance: noise,
    sigma: Math.sqrt(noise),
    ...(hasRq ? { alpha: rqAlpha } : {}),
    logMarginalLikelihood,
    fittedValues: trainPred.mean,
    residuals,
    resubLoss,
    predict,
  };
}

/**
 * Fit a Gaussian-process regressor to training points `X` (`n x d`) and targets `y`.
 *
 * Defaults to zero-mean prior (`basis: 'none'`), fixed hyperparameters (`optimize: false`),
 * and `'rbf'` kernel for backward compatibility. Pass `{ optimize: true }`, ARD kernels,
 * or explicit `basis` functions (`'constant'`, `'linear'`, `'pureQuadratic'`) for full
 * GP hyperparameter optimization.
 *
 * @param XInput - Feature matrix (`n x d`)
 * @param targets - Response vector (`n`)
 * @param options - Optional {@link GPOptions}
 * @returns Fitted {@link GPModel}
 *
 * @example
 * const gp = gaussianProcessRegression(
 *   [[-4], [-3], [-1], [0], [2]],
 *   [-2, 0, 1, 2, -1],
 *   { kernel: 'rbf', lengthScale: 1.2, signalVariance: 1.5, noise: 1e-2 }
 * );
 * gp.predict([[-0.5], [10]]);
 */
export const gaussianProcessRegression = /* @__PURE__ */ mathTyped('gaussianProcessRegression', {
  'any, any': fitGaussianProcess,
  'any, any, any': fitGaussianProcess,
}) as typeof fitGaussianProcess;

function fitGaussianProcess(
  XInput: NativeMatrixInput<readonly (readonly number[])[]>,
  targets: readonly number[] | VectorMatrix,
  options: GPOptions = {}
): GPModel {
  return fitGpCore(XInput, targets, options, {
    kernel: 'rbf',
    basis: 'none',
    optimize: false,
    defaultNoise: 1e-10,
  });
}

/** Alias of {@link gaussianProcessRegression}. */
export const gpRegression = gaussianProcessRegression;

/**
 * MATLAB-compatible Gaussian process regression (`fitrgp`).
 *
 * Defaults to `'squaredexponential'` kernel, `'constant'` explicit basis function,
 * and automatic marginal-likelihood hyperparameter optimization via BFGS (`optimize: true`).
 * Supports isotropic and ARD kernels (`squaredexponential`, `exponential`, `matern32`,
 * `matern52`, `rationalquadratic`, and `ard*` variants).
 *
 * @param XInput - Predictor matrix (`n x d`)
 * @param targets - Response vector (`n`)
 * @param options - Optional {@link GPOptions}
 * @returns Fitted {@link GPModel}
 *
 * @example
 * const model = fitrgp([[0], [1], [2], [3], [4]], [0, 0.84, 0.91, 0.14, -0.76]);
 * model.predict([[1.5]]).mean
 */
export function fitrgp(
  XInput: NativeMatrixInput<readonly (readonly number[])[]>,
  targets: readonly number[] | VectorMatrix,
  options: GPOptions = {}
): GPModel {
  return fitGpCore(XInput, targets, options, {
    kernel: 'squaredexponential',
    basis: 'constant',
    optimize: true,
    defaultNoise: 1e-4,
  });
}
