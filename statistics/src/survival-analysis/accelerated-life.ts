/**
 * Parametric Accelerated Life Testing (ALT) / Accelerated Failure Time (AFT) models
 * (`AcceleratedLifeModel`, `fitacclife`, `accelfactor`, `meanfailtime`, `distfcn`),
 * fitted by exact right-censored maximum likelihood estimation (MATLAB reliability parity).
 */
import { erfcx } from '../probability-laws/erfinv-erfcx-dawson.js';
import { _gamma, _normalCdfStd, _normalQuantileStd, SQRT_2PI } from '../families/scalars.js';
import type { Distribution } from '../families/types.js';
import {
  assertFiniteMatrix2D,
  assertDoeFiniteNumber,
  assertFiniteVector,
  assertDoePositiveInt,
  thinHouseholderQR,
  invertUpperTriangular,
  matVecMul,
  tryInvertMatrix,
  trySolveLinearSystem,
} from '../experimental-design/helpers.js';
import { parseEventIndicators } from './kaplan-meier.js';
import { CoxModel } from './cox-model.js';

/** Life distribution family for {@link AcceleratedLifeModel}. */
export type AccelLifeDistribution = 'weibull' | 'lognormal' | 'exponential' | 'loglogistic';

/** Life-stress relationship for {@link AcceleratedLifeModel}. */
export type AccelStressModel = 'arrhenius' | 'inverse-power' | 'exponential' | 'eyring' | 'linear';

/** Distribution function type evaluated by {@link distfcn} and {@link AcceleratedLifeModel.distFcn}. */
export type DistFcnType =
  'cdf' | 'pdf' | 'sf' | 'survival' | 'hazard' | 'cumhazard' | 'icdf' | 'quantile';

/** Options for {@link fitacclife}. */
export interface FitAccLifeOptions {
  /** Right-censoring indicators (`1`/`true` = censored, `0`/`false` = failure; MATLAB convention). */
  censoring?: readonly (boolean | number)[];
  /** Event indicators (`1`/`true` = failure, `0`/`false` = censored). Mutually exclusive with `censoring`. */
  event?: readonly (boolean | number)[];
  /** Life distribution family (default `'weibull'`). */
  distribution?: AccelLifeDistribution;
  /** Life-stress model (default `'arrhenius'`). */
  stressModel?: AccelStressModel;
  /** Maximum Newton-Raphson iterations (default `100`). */
  maxIter?: number;
  /** Convergence tolerance (default `1e-10`). */
  tol?: number;
}

/** Stress input accepted by ALT evaluation functions: scalar stress or covariate vector. */
export type StressInput = number | readonly number[];

/** Transform raw stress input into the linear-predictor covariate row `[1, ...features]` and log-time offset. */
function transformStressRow(
  fn: string,
  stressModel: AccelStressModel,
  stress: StressInput,
  expectedLinearCols?: number
): { x: number[]; offset: number } {
  if (stressModel === 'linear') {
    const vec =
      typeof stress === 'number'
        ? [assertDoeFiniteNumber(fn, 'stress', stress)]
        : assertFiniteVector(fn, 'stress', stress, 1);
    if (expectedLinearCols !== undefined && vec.length !== expectedLinearCols) {
      throw new RangeError(
        `${fn}: expected ${expectedLinearCols} stress covariates, got ${vec.length}`
      );
    }
    return { x: [1, ...vec], offset: 0 };
  }

  let s: number;
  if (typeof stress === 'number') {
    s = assertDoeFiniteNumber(fn, 'stress', stress);
  } else if (Array.isArray(stress) && stress.length === 1) {
    s = assertDoeFiniteNumber(fn, 'stress[0]', stress[0]);
  } else {
    throw new TypeError(`${fn}: stressModel '${stressModel}' requires a scalar stress value`);
  }

  if (stressModel === 'arrhenius') {
    if (!(s > 0))
      throw new RangeError(`${fn}: arrhenius stress (temperature) must be strictly positive`);
    return { x: [1, 1 / s], offset: 0 };
  }
  if (stressModel === 'inverse-power') {
    if (!(s > 0)) throw new RangeError(`${fn}: inverse-power stress must be strictly positive`);
    return { x: [1, -Math.log(s)], offset: 0 };
  }
  if (stressModel === 'eyring') {
    if (!(s > 0)) throw new RangeError(`${fn}: eyring stress must be strictly positive`);
    return { x: [1, 1 / s], offset: -Math.log(s) };
  }
  // 'exponential' stress model: log(L(S)) = a + b * S
  return { x: [1, s], offset: 0 };
}

/**
 * Inverse Mills ratio `phi(z) / (1 - Phi(z))` accurate across all real `z` (including deep upper
 * tails `z > 10` where naive `phi / sf` overflows `0 / 0`), using `erfcx`.
 */
function normalInverseMills(z: number): number {
  // phi(z) / Phi(-z) = sqrt(2 / pi) / erfcx(z / sqrt(2))
  const t = z / Math.SQRT2;
  if (t >= 0) {
    return Math.sqrt(2 / Math.PI) / erfcx(t);
  }
  const phi = Math.exp(-0.5 * z * z) / SQRT_2PI;
  const sf = _normalCdfStd(-z);
  return phi / sf;
}

/** Log survival function `log(1 - Phi(z))` accurate in deep upper tails. */
function logNormalSf(z: number): number {
  const t = z / Math.SQRT2;
  if (t >= 0) {
    // 1 - Phi(z) = 0.5 * erfc(t) = 0.5 * exp(-t^2) * erfcx(t)
    return Math.log(0.5 * erfcx(t)) - t * t;
  }
  return Math.log(_normalCdfStd(-z));
}

/** Standard location-scale kernel `(g, g', g'', h, h', h'')` for `Y = mu + sigma * eps`. */
function evalAftKernel(
  dist: AccelLifeDistribution,
  z: number
): { g: number; gp: number; gpp: number; h: number; hp: number; hpp: number } {
  if (dist === 'weibull' || dist === 'exponential') {
    // Smallest extreme value: f(z) = exp(z - exp(z)), S(z) = exp(-exp(z)).
    const ez = z > 700 ? Infinity : Math.exp(z);
    return {
      g: z - ez,
      gp: 1 - ez,
      gpp: -ez,
      h: -ez,
      hp: -ez,
      hpp: -ez,
    };
  }
  if (dist === 'lognormal') {
    const lam = normalInverseMills(z);
    return {
      g: -0.5 * Math.log(2 * Math.PI) - 0.5 * z * z,
      gp: -z,
      gpp: -1,
      h: logNormalSf(z),
      hp: -lam,
      hpp: -lam * (lam - z),
    };
  }
  // 'loglogistic': standard logistic eps, f(z) = e^z / (1 + e^z)^2, S(z) = 1 / (1 + e^z).
  const log1pEz = z > 35 ? z : z < -35 ? Math.exp(z) : Math.log1p(Math.exp(z));
  const p = z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z));
  const pq = p * (1 - p);
  return {
    g: z - 2 * log1pEz,
    gp: 1 - 2 * p,
    gpp: -2 * pq,
    h: -log1pEz,
    hp: -p,
    hpp: -pq,
  };
}

/** Internal initialization payload for {@link AcceleratedLifeModel}. */
interface AccelLifeModelInit {
  distribution: AccelLifeDistribution;
  stressModel: AccelStressModel;
  beta: number[];
  scale: number;
  parameters: number[];
  se: number[];
  cov: number[][];
  logLikelihood: number;
  aic: number;
  bic: number;
  numObservations: number;
  numEvents: number;
  numStressVars: number;
  converged: boolean;
  iterations: number;
}

/**
 * Fitted parametric Accelerated Failure Time (AFT) / Accelerated Life Testing (ALT) model
 * returned by {@link fitacclife} (MATLAB `AcceleratedLifeModel`).
 */
export class AcceleratedLifeModel {
  /** Life distribution family (`'weibull'`, `'lognormal'`, `'exponential'`, `'loglogistic'`). */
  readonly distribution: AccelLifeDistribution;
  /** Life-stress relationship (`'arrhenius'`, `'inverse-power'`, `'exponential'`, `'eyring'`, `'linear'`). */
  readonly stressModel: AccelStressModel;
  /** Regression parameters `beta` for the log-scale location `mu(S)`. */
  readonly beta: readonly number[];
  /** Log-time scale parameter `sigma` (`1` for `'exponential'`; Weibull shape is `1 / scale`). */
  readonly scale: number;
  /** Full parameter vector (`[...beta, scale]` or `[...beta]` for `'exponential'`). */
  readonly parameters: readonly number[];
  /** Asymptotic standard errors of `parameters`. */
  readonly se: readonly number[];
  /** Asymptotic parameter covariance matrix (delta-method transformed to `(beta, scale)`). */
  readonly cov: readonly (readonly number[])[];
  /** Maximized right-censored log-likelihood. */
  readonly logLikelihood: number;
  /** Akaike Information Criterion (`-2 * logL + 2 * k`). */
  readonly aic: number;
  /** Bayesian Information Criterion (`-2 * logL + log(n) * k`). */
  readonly bic: number;
  /** Total number of observations used in fitting. */
  readonly numObservations: number;
  /** Number of uncensored failure events. */
  readonly numEvents: number;
  /** Number of stress covariates. */
  readonly numStressVars: number;
  /** Whether MLE Newton-Raphson converged. */
  readonly converged: boolean;
  /** Number of iterations performed. */
  readonly iterations: number;

  /**
   * Construct a fitted {@link AcceleratedLifeModel} instance.
   *
   * @internal
   */
  constructor(init: AccelLifeModelInit) {
    this.distribution = init.distribution;
    this.stressModel = init.stressModel;
    this.beta = init.beta;
    this.scale = init.scale;
    this.parameters = init.parameters;
    this.se = init.se;
    this.cov = init.cov;
    this.logLikelihood = init.logLikelihood;
    this.aic = init.aic;
    this.bic = init.bic;
    this.numObservations = init.numObservations;
    this.numEvents = init.numEvents;
    this.numStressVars = init.numStressVars;
    this.converged = init.converged;
    this.iterations = init.iterations;
  }

  /** Compute location parameter `mu(stress) = log(characteristic life)` at `stress`. */
  logLocation(stress: StressInput): number {
    const { x, offset } = transformStressRow(
      'AcceleratedLifeModel.logLocation',
      this.stressModel,
      stress,
      this.stressModel === 'linear' ? this.numStressVars : undefined
    );
    let mu = offset;
    for (let j = 0; j < this.beta.length; j++) mu += this.beta[j] * x[j];
    return mu;
  }

  /**
   * Compute the acceleration factor `AF = L(useStress) / L(testStress)` between use stress
   * and accelerated test stress (delegates to {@link accelfactor}).
   *
   * @param useStress - Nominal/use stress condition
   * @param testStress - Accelerated test stress condition
   * @returns Acceleration factor `> 0`
   */
  accelFactor(useStress: StressInput, testStress: StressInput): number {
    return accelfactor(this, useStress, testStress);
  }

  /**
   * Compute the Mean Time To Failure (MTTF = `E[T | stress]`) at `stress`
   * (delegates to {@link meanfailtime}).
   *
   * @param stress - Stress condition
   * @returns Predicted mean failure time
   */
  meanFailTime(stress: StressInput): number {
    return meanfailtime(this, stress);
  }

  /**
   * Evaluate `'cdf'`, `'pdf'`, `'sf'` (`'survival'`), `'hazard'`, `'cumhazard'`, or
   * `'icdf'` (`'quantile'`) at given value(s) and `stress` (delegates to {@link distfcn}).
   *
   * @param fnType - Distribution function kind
   * @param values - Time (or probability for `'icdf'`/`'quantile'`) scalar or array
   * @param stress - Stress condition
   * @returns Evaluated scalar or array matching `values`
   */
  distFcn(fnType: DistFcnType, values: number, stress: StressInput): number;
  distFcn(fnType: DistFcnType, values: readonly number[], stress: StressInput): number[];
  distFcn(
    fnType: DistFcnType,
    values: number | readonly number[],
    stress: StressInput
  ): number | number[] {
    if (typeof values === 'number') {
      return distfcn(this, fnType, values, stress);
    }
    return distfcn(this, fnType, values, stress);
  }
}

/**
 * Fit a parametric Accelerated Life Testing (ALT) / Accelerated Failure Time (AFT) model
 * via right-censored maximum likelihood estimation (MATLAB `fitacclife`).
 *
 * @param times - Strictly positive failure / right-censoring times (length `n >= 3`)
 * @param stress - Stress values: length-`n` vector (for `'arrhenius'`, `'inverse-power'`,
 *   `'exponential'`, `'eyring'`, or 1-D `'linear'`) or `n x k` matrix (for multi-stress `'linear'`)
 * @param opts - Optional `{ censoring, event, distribution, stressModel, maxIter, tol }`
 * @returns Fitted {@link AcceleratedLifeModel}
 */
export function fitacclife(
  times: readonly number[] | Float64Array,
  stress: readonly number[] | Float64Array | readonly (readonly number[])[],
  opts?: FitAccLifeOptions
): AcceleratedLifeModel {
  const tVec = assertFiniteVector('fitacclife', 'times', times, 3);
  const n = tVec.length;
  const logT = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    if (!(tVec[i] > 0)) {
      throw new RangeError(`fitacclife: times[${i}] must be strictly positive (got ${tVec[i]})`);
    }
    logT[i] = Math.log(tVec[i]);
  }

  const distribution: AccelLifeDistribution = opts?.distribution ?? 'weibull';
  if (
    distribution !== 'weibull' &&
    distribution !== 'lognormal' &&
    distribution !== 'exponential' &&
    distribution !== 'loglogistic'
  ) {
    throw new TypeError(
      "fitacclife: distribution must be 'weibull', 'lognormal', 'exponential', or 'loglogistic'"
    );
  }
  const stressModel: AccelStressModel = opts?.stressModel ?? 'arrhenius';
  if (
    stressModel !== 'arrhenius' &&
    stressModel !== 'inverse-power' &&
    stressModel !== 'exponential' &&
    stressModel !== 'eyring' &&
    stressModel !== 'linear'
  ) {
    throw new TypeError(
      "fitacclife: stressModel must be 'arrhenius', 'inverse-power', 'exponential', 'eyring', or 'linear'"
    );
  }

  const isEvent = parseEventIndicators('fitacclife', n, opts?.censoring, opts?.event);
  let numEvents = 0;
  for (let i = 0; i < n; i++) if (isEvent[i]) numEvents++;
  if (numEvents < 2) {
    throw new RangeError('fitacclife: at least 2 uncensored failure events are required');
  }

  const maxIter =
    opts?.maxIter === undefined ? 100 : assertDoePositiveInt('fitacclife', 'maxIter', opts.maxIter);
  const tol =
    opts?.tol === undefined ? 1e-10 : assertDoeFiniteNumber('fitacclife', 'tol', opts.tol);
  if (tol <= 0) throw new RangeError('fitacclife: tol must be strictly positive');

  // Parse stress input into design matrix X (n x pBeta) and per-row offset.
  let X: number[][];
  let offsets: number[];
  let numStressVars: number;

  if (Array.isArray(stress) && stress.length > 0 && Array.isArray(stress[0])) {
    const sMat = assertFiniteMatrix2D('fitacclife', 'stress', stress, n, 1);
    if (sMat.length !== n) {
      throw new RangeError(
        `fitacclife: stress rows (${sMat.length}) must match times length (${n})`
      );
    }
    numStressVars = sMat[0].length;
    X = new Array(n);
    offsets = new Array(n);
    for (let i = 0; i < n; i++) {
      const tr = transformStressRow('fitacclife', stressModel, sMat[i], numStressVars);
      X[i] = tr.x;
      offsets[i] = tr.offset;
    }
  } else {
    const sVec = assertFiniteVector('fitacclife', 'stress', stress, n);
    if (sVec.length !== n) {
      throw new RangeError(
        `fitacclife: stress length (${sVec.length}) must match times length (${n})`
      );
    }
    numStressVars = 1;
    X = new Array(n);
    offsets = new Array(n);
    for (let i = 0; i < n; i++) {
      const tr = transformStressRow('fitacclife', stressModel, sVec[i], 1);
      X[i] = tr.x;
      offsets[i] = tr.offset;
    }
  }

  const pBeta = X[0].length;
  const hasScale = distribution !== 'exponential';
  const dim = hasScale ? pBeta + 1 : pBeta;
  if (n < dim) {
    throw new RangeError(`fitacclife: need at least ${dim} observations, got ${n}`);
  }

  // Standardize non-intercept columns of X internally for rock-solid Newton conditioning.
  const colMean = new Array<number>(pBeta).fill(0);
  const colStd = new Array<number>(pBeta).fill(1);
  for (let j = 1; j < pBeta; j++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += X[i][j];
    const m = s / n;
    colMean[j] = m;
    let ss = 0;
    for (let i = 0; i < n; i++) ss += (X[i][j] - m) ** 2;
    const sd = Math.sqrt(ss / n);
    if (sd <= 1e-15) {
      throw new RangeError(
        `fitacclife: stress covariate column ${j} is constant (singular design)`
      );
    }
    colStd[j] = sd;
  }

  const Xs = X.map((row) => row.map((v, j) => (j === 0 ? 1 : (v - colMean[j]) / colStd[j])));
  const yAdj = logT.map((lt, i) => lt - offsets[i]);

  // Initial OLS guess on uncensored points (fallback to all points if uncensored X is rank-deficient).
  const eventIdxs = [];
  for (let i = 0; i < n; i++) if (isEvent[i]) eventIdxs.push(i);
  const fitIdx = eventIdxs.length >= pBeta ? eventIdxs : Array.from({ length: n }, (_, i) => i);
  const Xinit = fitIdx.map((i) => Xs[i]);
  const yInit = fitIdx.map((i) => yAdj[i]);
  const qr = thinHouseholderQR(Xinit);
  let betaInit: number[];
  if (qr.rank === pBeta) {
    const Rinv = invertUpperTriangular(qr.R)!;
    const qtY = new Array<number>(pBeta).fill(0);
    for (let j = 0; j < pBeta; j++) {
      let s = 0;
      for (let i = 0; i < fitIdx.length; i++) s += qr.Q[i][j] * yInit[i];
      qtY[j] = s;
    }
    betaInit = matVecMul(Rinv, qtY);
  } else {
    const meanY = yInit.reduce((a, b) => a + b, 0) / yInit.length;
    betaInit = new Array<number>(pBeta).fill(0);
    betaInit[0] = meanY;
  }

  let ssInit = 0;
  for (let i = 0; i < fitIdx.length; i++) {
    let mu = 0;
    for (let j = 0; j < pBeta; j++) mu += Xinit[i][j] * betaInit[j];
    const r = yInit[i] - mu;
    ssInit += r * r;
  }
  const sigmaInit = Math.max(0.1, Math.sqrt(ssInit / Math.max(1, fitIdx.length - pBeta)));

  let theta = hasScale ? [...betaInit, Math.log(sigmaInit)] : [...betaInit];

  const evalLogLik = (
    th: readonly number[]
  ): { logL: number; grad: number[]; info: number[][] } => {
    const logSigma = hasScale ? th[pBeta] : 0;
    const sigma = Math.exp(logSigma);
    if (!Number.isFinite(sigma) || sigma <= 1e-12 || sigma > 1e12) {
      return {
        logL: -Infinity,
        grad: new Array<number>(dim).fill(0),
        info: Array.from({ length: dim }, () => new Array<number>(dim).fill(0)),
      };
    }

    let logL = 0;
    const grad = new Array<number>(dim).fill(0);
    const info: number[][] = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
    const invSigma = 1 / sigma;
    const invSigma2 = invSigma * invSigma;

    for (let i = 0; i < n; i++) {
      const xi = Xs[i];
      let mu = 0;
      for (let j = 0; j < pBeta; j++) mu += xi[j] * th[j];
      const z = (yAdj[i] - mu) * invSigma;
      const k = evalAftKernel(distribution, z);
      const d = isEvent[i] ? 1 : 0;

      const li = d === 1 ? k.g - logSigma - logT[i] : k.h;
      if (!Number.isFinite(li)) {
        return {
          logL: -Infinity,
          grad: new Array<number>(dim).fill(0),
          info: Array.from({ length: dim }, () => new Array<number>(dim).fill(0)),
        };
      }
      logL += li;

      const a = d === 1 ? k.gp : k.hp;
      const b = -(d === 1 ? k.gpp : k.hpp);

      for (let j = 0; j < pBeta; j++) {
        grad[j] += -a * invSigma * xi[j];
        for (let l = j; l < pBeta; l++) {
          info[j][l] += b * invSigma2 * xi[j] * xi[l];
        }
      }
      if (hasScale) {
        grad[pBeta] += -a * z - d;
        const cMix = (b * z - a) * invSigma;
        for (let j = 0; j < pBeta; j++) {
          info[j][pBeta] += cMix * xi[j];
        }
        info[pBeta][pBeta] += b * z * z - a * z;
      }
    }

    for (let j = 0; j < dim; j++) {
      for (let l = 0; l < j; l++) info[j][l] = info[l][j];
    }
    return { logL, grad, info };
  };

  let cur = evalLogLik(theta);
  let converged = false;
  let iterations = 0;

  for (let iter = 1; iter <= maxIter; iter++) {
    iterations = iter;
    let step = trySolveLinearSystem(cur.info, cur.grad, 1e-12);
    // Ensure ascent direction (dot(step, grad) > 0); otherwise fall back to Levenberg-Marquardt damping.
    let directional = 0;
    if (step !== null) {
      for (let j = 0; j < dim; j++) directional += step[j] * cur.grad[j];
    }
    if (step === null || directional <= 0) {
      let lambda = 1e-3;
      let found = false;
      for (let tries = 0; tries < 12; tries++) {
        const damped = cur.info.map((row, i) =>
          row.map((v, j) => (i === j ? Math.abs(v) + lambda : v))
        );
        const candStep = trySolveLinearSystem(damped, cur.grad, 1e-14);
        if (candStep !== null) {
          let dir = 0;
          for (let j = 0; j < dim; j++) dir += candStep[j] * cur.grad[j];
          if (dir > 0) {
            step = candStep;
            found = true;
            break;
          }
        }
        lambda *= 10;
      }
      if (!found) {
        step = cur.grad.slice();
      }
    }

    let maxStep = 0;
    for (let j = 0; j < dim; j++) {
      const av = Math.abs(step![j]);
      if (av > maxStep) maxStep = av;
    }
    let alpha = maxStep > 5 ? 5 / maxStep : 1;
    let accepted = false;
    let nextTheta = theta;
    let nextEval = cur;

    for (let ls = 0; ls < 35; ls++) {
      const cand = theta.map((v, j) => v + alpha * step![j]);
      const ev = evalLogLik(cand);
      if (Number.isFinite(ev.logL) && ev.logL >= cur.logL - 1e-12) {
        nextTheta = cand;
        nextEval = ev;
        accepted = true;
        break;
      }
      alpha *= 0.5;
    }

    if (!accepted) break;

    const deltaL = Math.abs(nextEval.logL - cur.logL);
    let actualStep = 0;
    for (let j = 0; j < dim; j++) {
      const d = Math.abs(nextTheta[j] - theta[j]);
      if (d > actualStep) actualStep = d;
    }
    theta = nextTheta;
    cur = nextEval;

    let maxGrad = 0;
    for (let j = 0; j < dim; j++) {
      const ag = Math.abs(cur.grad[j]);
      if (ag > maxGrad) maxGrad = ag;
    }
    if (actualStep < tol && (deltaL < tol || maxGrad < tol)) {
      converged = true;
      break;
    }
  }

  // Transform standardized parameters & covariance back to original (beta, scale) coordinates.
  // beta_0 = th_0 - sum_{j>=1} th_j * colMean[j] / colStd[j]; beta_j = th_j / colStd[j]; scale = exp(logSigma).
  const beta = new Array<number>(pBeta);
  let interceptShift = 0;
  for (let j = 1; j < pBeta; j++) {
    beta[j] = theta[j] / colStd[j];
    interceptShift += beta[j] * colMean[j];
  }
  beta[0] = theta[0] - interceptShift;
  const scale = hasScale ? Math.exp(theta[pBeta]) : 1;
  const parameters = hasScale ? [...beta, scale] : [...beta];

  // Delta-method Jacobian J = d(original parameters) / d(standardized theta).
  const covStd = tryInvertMatrix(cur.info, 1e-12);
  let cov: number[][];
  if (covStd === null) {
    cov = Array.from({ length: dim }, () => new Array<number>(dim).fill(NaN));
  } else {
    const J: number[][] = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
    J[0][0] = 1;
    for (let j = 1; j < pBeta; j++) {
      J[0][j] = -colMean[j] / colStd[j];
      J[j][j] = 1 / colStd[j];
    }
    if (hasScale) J[pBeta][pBeta] = scale;

    cov = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
    for (let a = 0; a < dim; a++) {
      for (let b = 0; b < dim; b++) {
        let s = 0;
        for (let r = 0; r < dim; r++) {
          if (J[a][r] === 0) continue;
          for (let c = 0; c < dim; c++) {
            if (J[b][c] === 0) continue;
            s += J[a][r] * covStd[r][c] * J[b][c];
          }
        }
        cov[a][b] = s;
      }
    }
  }

  const se = cov.map((row, j) => (Number.isFinite(row[j]) ? Math.sqrt(Math.max(0, row[j])) : NaN));
  const aic = -2 * cur.logL + 2 * dim;
  const bic = -2 * cur.logL + Math.log(n) * dim;

  return new AcceleratedLifeModel({
    distribution,
    stressModel,
    beta,
    scale,
    parameters,
    se,
    cov,
    logLikelihood: cur.logL,
    aic,
    bic,
    numObservations: n,
    numEvents,
    numStressVars,
    converged,
    iterations,
  });
}

/**
 * Compute the acceleration factor `AF = L(useStress) / L(testStress)` between nominal use
 * stress and accelerated test stress for a fitted {@link AcceleratedLifeModel}
 * (MATLAB `accelfactor`).
 *
 * @param model - Fitted {@link AcceleratedLifeModel}
 * @param useStress - Use-condition stress level (or covariate vector)
 * @param testStress - Accelerated test stress level (or covariate vector)
 * @returns Positive acceleration factor (`> 1` when `testStress` accelerates failure)
 */
export function accelfactor(
  model: AcceleratedLifeModel,
  useStress: StressInput,
  testStress: StressInput
): number {
  if (!(model instanceof AcceleratedLifeModel)) {
    throw new TypeError('accelfactor: first argument must be an AcceleratedLifeModel');
  }
  const muUse = model.logLocation(useStress);
  const muTest = model.logLocation(testStress);
  return Math.exp(muUse - muTest);
}

/**
 * Compute the Mean Time To Failure (MTTF = `E[T | stress]`) for a fitted
 * {@link AcceleratedLifeModel} at one or more stress levels (MATLAB `meanfailtime`).
 *
 * @param model - Fitted {@link AcceleratedLifeModel}
 * @param stress - Stress level (or covariate vector for `'linear'` stress model)
 * @returns Predicted mean failure time (`Infinity` for log-logistic with `scale >= 1`)
 */
export function meanfailtime(model: AcceleratedLifeModel, stress: StressInput): number {
  if (!(model instanceof AcceleratedLifeModel)) {
    throw new TypeError('meanfailtime: first argument must be an AcceleratedLifeModel');
  }
  const mu = model.logLocation(stress);
  const sigma = model.scale;
  switch (model.distribution) {
    case 'exponential':
      return Math.exp(mu);
    case 'weibull':
      return Math.exp(mu) * _gamma(1 + sigma);
    case 'lognormal':
      return Math.exp(mu + 0.5 * sigma * sigma);
    case 'loglogistic': {
      if (sigma >= 1) return Infinity;
      const piSig = Math.PI * sigma;
      return (Math.exp(mu) * piSig) / Math.sin(piSig);
    }
  }
}

/** Evaluate one scalar value of `fnType` for an {@link AcceleratedLifeModel} at `mu`, `sigma`. */
function evalAccLifeScalar(
  dist: AccelLifeDistribution,
  mu: number,
  sigma: number,
  fnType: DistFcnType,
  v: number
): number {
  if (fnType === 'icdf' || fnType === 'quantile') {
    if (v < 0 || v > 1) throw new RangeError(`distfcn: probability ${v} must lie in [0, 1]`);
    if (v === 0) return 0;
    if (v === 1) return Infinity;
    let z: number;
    if (dist === 'weibull' || dist === 'exponential') {
      z = Math.log(-Math.log1p(-v));
    } else if (dist === 'lognormal') {
      z = _normalQuantileStd(v);
    } else {
      z = Math.log(v / (1 - v));
    }
    return Math.exp(mu + sigma * z);
  }

  // Time-domain functions: cdf, pdf, sf/survival, hazard, cumhazard.
  if (v <= 0) {
    if (fnType === 'sf' || fnType === 'survival') return 1;
    if (fnType === 'cdf' || fnType === 'cumhazard') return 0;
    if (fnType === 'pdf' || fnType === 'hazard') {
      if (v < 0) return 0;
      if (dist === 'exponential') return Math.exp(-mu);
      if (dist === 'weibull') return sigma === 1 ? Math.exp(-mu) : sigma > 1 ? Infinity : 0;
      return 0;
    }
  }

  const z = (Math.log(v) - mu) / sigma;
  let sf: number;
  let pdf: number;
  let cumH: number;

  if (dist === 'weibull' || dist === 'exponential') {
    const ez = Math.exp(z);
    cumH = ez;
    sf = Math.exp(-ez);
    pdf = (ez * sf) / (sigma * v);
  } else if (dist === 'lognormal') {
    sf = _normalCdfStd(-z);
    cumH = -logNormalSf(z);
    pdf = Math.exp(-0.5 * z * z) / (v * sigma * SQRT_2PI);
  } else {
    // Log-logistic
    const log1pEz = z > 35 ? z : z < -35 ? Math.exp(z) : Math.log1p(Math.exp(z));
    cumH = log1pEz;
    sf = z >= 0 ? Math.exp(-z) / (1 + Math.exp(-z)) : 1 / (1 + Math.exp(z));
    const p = 1 - sf;
    pdf = (p * sf) / (sigma * v);
  }

  switch (fnType) {
    case 'cdf':
      return 1 - sf;
    case 'sf':
    case 'survival':
      return sf;
    case 'pdf':
      return pdf;
    case 'cumhazard':
      return cumH;
    case 'hazard':
      return sf > 0 ? pdf / sf : Infinity;
  }
}

function isPlainDistribution(v: unknown): v is Distribution {
  return (
    v !== null &&
    typeof v === 'object' &&
    typeof Reflect.get(v, 'cdf') === 'function' &&
    typeof Reflect.get(v, 'pdf') === 'function' &&
    typeof Reflect.get(v, 'quantile') === 'function'
  );
}

/**
 * Evaluate a probability/reliability distribution function (`'cdf'`, `'pdf'`, `'sf'` /
 * `'survival'`, `'hazard'`, `'cumhazard'`, or `'icdf'` / `'quantile'`) for an
 * {@link AcceleratedLifeModel}, a {@link CoxModel}, or a {@link Distribution} object
 * (MATLAB `distfcn`).
 *
 * @param model - Fitted {@link AcceleratedLifeModel}, {@link CoxModel}, or {@link Distribution}
 * @param fnType - Function to evaluate (`'cdf'`, `'pdf'`, `'sf'`, `'survival'`, `'hazard'`, `'cumhazard'`, `'icdf'`, `'quantile'`)
 * @param values - Evaluation point (number) or array of points
 * @param stressOrCovariates - Stress level (required for `AcceleratedLifeModel`) or covariate vector (optional for `CoxModel`)
 * @returns Evaluated scalar or array matching `values`
 */
export function distfcn(
  model: AcceleratedLifeModel | CoxModel | Distribution,
  fnType: DistFcnType,
  values: number,
  stressOrCovariates?: StressInput
): number;
export function distfcn(
  model: AcceleratedLifeModel | CoxModel | Distribution,
  fnType: DistFcnType,
  values: readonly number[],
  stressOrCovariates?: StressInput
): number[];
export function distfcn(
  model: AcceleratedLifeModel | CoxModel | Distribution,
  fnType: DistFcnType,
  values: number | readonly number[],
  stressOrCovariates?: StressInput
): number | number[] {
  const validTypes = new Set<DistFcnType>([
    'cdf',
    'pdf',
    'sf',
    'survival',
    'hazard',
    'cumhazard',
    'icdf',
    'quantile',
  ]);
  if (typeof fnType !== 'string' || !validTypes.has(fnType)) {
    throw new TypeError(
      "distfcn: fnType must be 'cdf', 'pdf', 'sf', 'survival', 'hazard', 'cumhazard', 'icdf', or 'quantile'"
    );
  }

  const isScalar = typeof values === 'number';
  const vals = isScalar
    ? [assertDoeFiniteNumber('distfcn', 'values', values)]
    : assertFiniteVector('distfcn', 'values', values, 1);

  let results: number[];

  if (model instanceof AcceleratedLifeModel) {
    if (stressOrCovariates === undefined) {
      throw new TypeError('distfcn: stress is required when evaluating an AcceleratedLifeModel');
    }
    const mu = model.logLocation(stressOrCovariates);
    results = vals.map((v) => evalAccLifeScalar(model.distribution, mu, model.scale, fnType, v));
  } else if (model instanceof CoxModel) {
    const p = model.coefficients.length;
    const xCov =
      stressOrCovariates === undefined
        ? new Array<number>(p).fill(0)
        : typeof stressOrCovariates === 'number'
          ? [stressOrCovariates]
          : [...stressOrCovariates];
    const relHaz = model.predictHazard(xCov)[0];
    const baseT = model.baselineHazard.time;
    const baseH = model.baselineHazard.cumulativeHazard;

    const evalH0 = (t: number): number => {
      if (t < 0 || baseT.length === 0 || t < baseT[0]) return 0;
      let lo = 0;
      let hi = baseT.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >>> 1;
        if (baseT[mid] <= t) lo = mid;
        else hi = mid - 1;
      }
      return baseH[lo];
    };

    results = vals.map((v) => {
      if (fnType === 'icdf' || fnType === 'quantile') {
        if (v < 0 || v > 1) throw new RangeError(`distfcn: probability ${v} must lie in [0, 1]`);
        if (v === 0) return 0;
        const targetS = 1 - v;
        for (let k = 0; k < baseT.length; k++) {
          if (Math.exp(-baseH[k] * relHaz) <= targetS + 1e-15) return baseT[k];
        }
        return Infinity;
      }
      const ch = evalH0(v) * relHaz;
      const sf = Math.exp(-ch);
      if (fnType === 'cumhazard') return ch;
      if (fnType === 'sf' || fnType === 'survival') return sf;
      if (fnType === 'cdf') return 1 - sf;
      throw new RangeError(
        `distfcn: '${fnType}' is not defined for semi-parametric step-function CoxModel (use 'sf', 'cdf', 'cumhazard', or 'icdf')`
      );
    });
  } else if (isPlainDistribution(model)) {
    results = vals.map((v) => {
      switch (fnType) {
        case 'cdf':
          return model.cdf(v);
        case 'pdf':
          return model.pdf(v);
        case 'sf':
        case 'survival':
          return Math.max(0, 1 - model.cdf(v));
        case 'cumhazard': {
          const sf = Math.max(0, 1 - model.cdf(v));
          return sf > 0 ? -Math.log(sf) : Infinity;
        }
        case 'hazard': {
          const sf = Math.max(0, 1 - model.cdf(v));
          return sf > 0 ? model.pdf(v) / sf : Infinity;
        }
        case 'icdf':
        case 'quantile':
          return model.quantile(v);
      }
    });
  } else {
    throw new TypeError(
      'distfcn: first argument must be an AcceleratedLifeModel, CoxModel, or Distribution'
    );
  }

  return isScalar ? results[0] : results;
}
