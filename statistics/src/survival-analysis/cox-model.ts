/**
 * Cox Proportional Hazards survival regression (`CoxModel`, `coxphfit`, `fitcox`, `hazardratio`),
 * solving maximum partial likelihood via damped Newton-Raphson with Breslow (default) or Efron
 * tie handling, matching MATLAB Statistics Toolbox conventions.
 */
import { chiSquaredSF } from '../distribution-functions/cdf-quantile.js';
import { _normalCdfStd, _normalQuantileStd } from '../families/scalars.js';
import {
  assertFiniteMatrix2D,
  assertDoeFiniteNumber,
  assertFiniteVector,
  assertDoePositiveInt,
  matVecMul,
  tryInvertMatrix,
  trySolveLinearSystem,
} from '../experimental-design/helpers.js';
import { parseEventIndicators } from './kaplan-meier.js';
import { gammaincpScalar } from '@danielsimonjr/mathts-core/special';
import { type f64 } from '../families/types.js';
import { normalQuantileStdAccurate, normalSfStd } from '../families/family-core/tail-math.js';

/** Tie-handling approximation for Cox partial likelihood. */
export type CoxTieMethod = 'breslow' | 'efron';

/** Options for {@link coxphfit} and {@link fitcox}. */
export interface CoxFitOptions {
  /** Right-censoring indicators (`1`/`true` = censored, `0`/`false` = event; MATLAB convention). */
  censoring?: readonly (boolean | number)[];
  /** Event indicators (`1`/`true` = event, `0`/`false` = censored). Mutually exclusive with `censoring`. */
  event?: readonly (boolean | number)[];
  /** Tie-handling method: `'breslow'` (default, matching MATLAB `coxphfit`) or `'efron'`. */
  ties?: CoxTieMethod;
  /** Optional predictor names (defaults to `['x1', 'x2', ...]`). */
  predictorNames?: readonly string[];
  /** Maximum Newton-Raphson iterations (default `100`). */
  maxIter?: number;
  /** Convergence tolerance on step and log-likelihood change (default `1e-10`). */
  tol?: number;
}

/** Baseline cumulative hazard and survival curve at unique event times. */
export interface CoxBaselineHazard {
  /** Sorted unique event times. */
  time: number[];
  /** Breslow baseline cumulative hazard `H_0(t)` evaluated at `x = 0`. */
  cumulativeHazard: number[];
  /** Baseline survival function `S_0(t) = exp(-H_0(t))` evaluated at `x = 0`. */
  survival: number[];
}

/** Hazard ratio point estimate and confidence interval returned by {@link hazardratio}. */
export interface HazardRatioResult {
  /** Estimated hazard ratio `exp((x1 - x2)^T beta)`. */
  ratio: number;
  /** Log hazard ratio `(x1 - x2)^T beta`. */
  logRatio: number;
  /** Standard error of the log hazard ratio. */
  seLogRatio: number;
  /** `(1 - alpha)` confidence interval `[lower, upper]` for the hazard ratio. */
  ci: [number, number];
  /** Wald z-statistic `logRatio / seLogRatio`. */
  zStat: number;
  /** Two-sided Wald p-value (`H0: ratio = 1`). */
  pValue: number;
}

/** Options for {@link hazardratio}. */
export interface HazardRatioOptions {
  /** Significance level in `(0, 1)` (default `0.05` for 95% CI). */
  alpha?: number;
}

/** Internal initialization payload for {@link CoxModel}. */
interface CoxModelInit {
  coefficients: number[];
  se: number[];
  zStat: number[];
  pValues: number[];
  hazardRatios: number[];
  covb: number[][];
  logLikelihood: number;
  nullLogLikelihood: number;
  likelihoodRatioStat: number;
  likelihoodRatioPValue: number;
  waldStat: number;
  waldPValue: number;
  concordance: number;
  baselineHazard: CoxBaselineHazard;
  numObservations: number;
  numEvents: number;
  predictorNames: string[];
  ties: CoxTieMethod;
  converged: boolean;
  iterations: number;
}

/**
 * Fitted Cox Proportional Hazards model returned by {@link fitcox} and embedded in
 * {@link coxphfit} (MATLAB `CoxModel`).
 */
export class CoxModel {
  /** Estimated log hazard-ratio coefficients `beta`. */
  readonly coefficients: readonly number[];
  /** Alias for `coefficients` matching {@link LinearModel.estimates} and {@link coefci}. */
  readonly estimates: readonly number[];
  /** Asymptotic standard errors `sqrt(diag(covb))`. */
  readonly se: readonly number[];
  /** Wald z-statistics `beta / se`. */
  readonly zStat: readonly number[];
  /** Two-sided Wald p-values `2 * (1 - Phi(|z|))`. */
  readonly pValues: readonly number[];
  /** Per-unit covariate hazard ratios `exp(beta)`. */
  readonly hazardRatios: readonly number[];
  /** Estimated parameter covariance matrix (inverse observed Fisher information). */
  readonly covb: readonly (readonly number[])[];
  /** Maximized partial log-likelihood at `beta`. */
  readonly logLikelihood: number;
  /** Partial log-likelihood at the null model `beta = 0`. */
  readonly nullLogLikelihood: number;
  /** Likelihood ratio test statistic `2 * (logLikelihood - nullLogLikelihood)`. */
  readonly likelihoodRatioStat: number;
  /** Upper-tail chi-squared p-value of the likelihood ratio test. */
  readonly likelihoodRatioPValue: number;
  /** Global Wald test statistic `beta^T I beta`. */
  readonly waldStat: number;
  /** Upper-tail chi-squared p-value of the global Wald test. */
  readonly waldPValue: number;
  /** Harrell's concordance index (`C-index`) in `[0, 1]`. */
  readonly concordance: number;
  /** Breslow baseline cumulative hazard and survival curves at `x = 0`. */
  readonly baselineHazard: CoxBaselineHazard;
  /** Total number of observations used in fitting. */
  readonly numObservations: number;
  /** Number of uncensored events. */
  readonly numEvents: number;
  /** Covariate names. */
  readonly predictorNames: readonly string[];
  /** Tie-handling method (`'breslow'` or `'efron'`). */
  readonly ties: CoxTieMethod;
  /** Whether Newton-Raphson reached convergence within tolerance. */
  readonly converged: boolean;
  /** Number of Newton-Raphson iterations executed. */
  readonly iterations: number;

  /**
   * Construct a fitted {@link CoxModel} instance.
   *
   * @internal
   */
  constructor(init: CoxModelInit) {
    this.coefficients = init.coefficients;
    this.estimates = init.coefficients;
    this.se = init.se;
    this.zStat = init.zStat;
    this.pValues = init.pValues;
    this.hazardRatios = init.hazardRatios;
    this.covb = init.covb;
    this.logLikelihood = init.logLikelihood;
    this.nullLogLikelihood = init.nullLogLikelihood;
    this.likelihoodRatioStat = init.likelihoodRatioStat;
    this.likelihoodRatioPValue = init.likelihoodRatioPValue;
    this.waldStat = init.waldStat;
    this.waldPValue = init.waldPValue;
    this.concordance = init.concordance;
    this.baselineHazard = init.baselineHazard;
    this.numObservations = init.numObservations;
    this.numEvents = init.numEvents;
    this.predictorNames = init.predictorNames;
    this.ties = init.ties;
    this.converged = init.converged;
    this.iterations = init.iterations;
  }

  /**
   * Predict relative hazard `exp(x^T beta)` for one covariate vector or a matrix of rows.
   *
   * @param xNew - Covariate vector (length `p`) or matrix (`m x p`)
   * @returns Relative hazard scalar or array
   */
  predictHazard(xNew: readonly number[] | readonly (readonly number[])[]): number[] {
    const p = this.coefficients.length;
    let rows: number[][];
    if (Array.isArray(xNew) && xNew.length > 0 && typeof xNew[0] === 'number') {
      const vec = assertFiniteVector('CoxModel.predictHazard', 'xNew', xNew, p);
      if (vec.length !== p) {
        throw new RangeError(`CoxModel.predictHazard: expected ${p} covariates, got ${vec.length}`);
      }
      rows = [vec];
    } else {
      rows = assertFiniteMatrix2D('CoxModel.predictHazard', 'xNew', xNew, 1, p);
      if (rows[0].length !== p) {
        throw new RangeError(
          `CoxModel.predictHazard: expected ${p} columns, got ${rows[0].length}`
        );
      }
    }
    return rows.map((row) => {
      let eta = 0;
      for (let j = 0; j < p; j++) eta += row[j] * this.coefficients[j];
      return Math.exp(eta);
    });
  }

  /**
   * Predict survival probabilities `S(t | x) = S_0(t)^{exp(x^T beta)}` at specified times
   * (or at all unique baseline event times when `times` is omitted).
   *
   * @param xNew - Covariate vector of length `p`
   * @param times - Optional evaluation times (defaults to `baselineHazard.time`)
   * @returns `{ time, survival }`
   */
  predictSurvival(
    xNew: readonly number[],
    times?: readonly number[]
  ): { time: number[]; survival: number[] } {
    const relHaz = this.predictHazard(xNew)[0];
    const baseT = this.baselineHazard.time;
    const baseH = this.baselineHazard.cumulativeHazard;

    if (times === undefined) {
      return {
        time: baseT.slice(),
        survival: baseH.map((h) => Math.exp(-h * relHaz)),
      };
    }

    const evalT = assertFiniteVector('CoxModel.predictSurvival', 'times', times, 1);
    const surv = evalT.map((t) => {
      if (t < 0 || baseT.length === 0 || t < baseT[0]) return 1;
      let lo = 0;
      let hi = baseT.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >>> 1;
        if (baseT[mid] <= t) lo = mid;
        else hi = mid - 1;
      }
      return Math.exp(-baseH[lo] * relHaz);
    });
    return { time: evalT, survival: surv };
  }

  /**
   * Compute `(1 - alpha)` Wald confidence intervals for the log-hazard coefficients `beta`.
   *
   * @param alpha - Significance level in `(0, 1)` (default `0.05`)
   * @returns Array of `[lower, upper]` intervals
   */
  coefCI(alpha = 0.05): Array<[number, number]> {
    assertDoeFiniteNumber('CoxModel.coefCI', 'alpha', alpha);
    if (alpha <= 0 || alpha >= 1) {
      throw new RangeError('CoxModel.coefCI: alpha must lie strictly in (0, 1)');
    }
    const z = _normalQuantileStd(1 - alpha / 2);
    return this.coefficients.map((b, j) => [b - z * this.se[j], b + z * this.se[j]]);
  }

  /**
   * Compute the hazard ratio `exp((x1 - x2)^T beta)` and confidence interval via {@link hazardratio}.
   *
   * @param x1 - Target covariate vector
   * @param x2 - Reference covariate vector (defaults to zeros)
   * @param opts - Optional `{ alpha }`
   * @returns Hazard ratio estimate and CI
   */
  hazardRatio(
    x1: readonly number[],
    x2?: readonly number[],
    opts?: HazardRatioOptions
  ): HazardRatioResult {
    return hazardratio(this, x1, x2, opts);
  }
}

/** MATLAB-compatible statistics bundle returned by {@link coxphfit}. */
export interface CoxPhFitStats {
  beta: number[];
  se: number[];
  z: number[];
  p: number[];
  covb: number[][];
}

/** Result returned by {@link coxphfit} (matching MATLAB `[b, logl, H, stats] = coxphfit(...)`). */
export interface CoxPhFitResult {
  /** Fitted log hazard-ratio coefficients `beta`. */
  beta: number[];
  /** Maximized partial log-likelihood. */
  logL: number;
  /** Baseline cumulative hazard table as `[time, H0(time)]` pairs. */
  H: Array<[number, number]>;
  /** Inference statistics `{ beta, se, z, p, covb }`. */
  stats: CoxPhFitStats;
  /** Full {@link CoxModel} object for prediction and hazard ratios. */
  model: CoxModel;
}

interface RiskEventBlock {
  time: number;
  /** Indices (in original observation space) of events at this time. */
  events: number[];
  /** Indices (in original observation space) entering risk set at this time (sorted descending). */
  allAtTime: number[];
}

/** Evaluate partial log-likelihood, gradient, and observed Fisher information (`-Hessian`). */
function evalCoxPartialLikelihood(
  X: readonly (readonly number[])[],
  blocksDesc: readonly RiskEventBlock[],
  beta: readonly number[],
  ties: CoxTieMethod
): { logL: number; grad: number[]; info: number[][] } {
  const n = X.length;
  const p = beta.length;
  const eta = new Float64Array(n);
  let etaShift = -Infinity;
  for (let i = 0; i < n; i++) {
    let s = 0;
    const row = X[i];
    for (let j = 0; j < p; j++) s += row[j] * beta[j];
    eta[i] = s;
    if (s > etaShift) etaShift = s;
  }

  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) w[i] = Math.exp(eta[i] - etaShift);

  let logL = 0;
  const grad = new Array<number>(p).fill(0);
  const info: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));

  // Running risk-set accumulators as time descends from max to min.
  let S0 = 0;
  const S1 = new Float64Array(p);
  const S2: Float64Array[] = Array.from({ length: p }, () => new Float64Array(p));

  for (const blk of blocksDesc) {
    for (const i of blk.allAtTime) {
      const wi = w[i];
      const xi = X[i];
      S0 += wi;
      for (let j = 0; j < p; j++) {
        const wxi = wi * xi[j];
        S1[j] += wxi;
        const s2j = S2[j];
        for (let k = j; k < p; k++) s2j[k] += wxi * xi[k];
      }
    }

    const d = blk.events.length;
    if (d === 0) continue;

    // Event-set sums.
    let D0 = 0;
    const D1 = new Float64Array(p);
    const D2: Float64Array[] = Array.from({ length: p }, () => new Float64Array(p));

    for (const i of blk.events) {
      logL += eta[i];
      const xi = X[i];
      for (let j = 0; j < p; j++) grad[j] += xi[j];
      if (ties === 'efron' && d > 1) {
        const wi = w[i];
        D0 += wi;
        for (let j = 0; j < p; j++) {
          const wxi = wi * xi[j];
          D1[j] += wxi;
          const d2j = D2[j];
          for (let k = j; k < p; k++) d2j[k] += wxi * xi[k];
        }
      }
    }

    if (ties === 'breslow' || d === 1) {
      logL -= d * (etaShift + Math.log(S0));
      const invS0 = 1 / S0;
      for (let j = 0; j < p; j++) {
        const meanJ = S1[j] * invS0;
        grad[j] -= d * meanJ;
        for (let k = j; k < p; k++) {
          const meanK = S1[k] * invS0;
          info[j][k] += d * (S2[j][k] * invS0 - meanJ * meanK);
        }
      }
    } else {
      // Efron approximation for tied events.
      for (let l = 0; l < d; l++) {
        const frac = l / d;
        const A0 = S0 - frac * D0;
        logL -= etaShift + Math.log(A0);
        const invA0 = 1 / A0;
        for (let j = 0; j < p; j++) {
          const meanJ = (S1[j] - frac * D1[j]) * invA0;
          grad[j] -= meanJ;
          for (let k = j; k < p; k++) {
            const meanK = (S1[k] - frac * D1[k]) * invA0;
            info[j][k] += (S2[j][k] - frac * D2[j][k]) * invA0 - meanJ * meanK;
          }
        }
      }
    }
  }

  for (let j = 0; j < p; j++) {
    for (let k = 0; k < j; k++) info[j][k] = info[k][j];
  }

  return { logL, grad, info };
}

/**
 * Fit a Cox Proportional Hazards regression model and return a {@link CoxModel} object
 * (MATLAB `fitcox`).
 *
 * @param X - Covariate matrix (`n x p`) or single-covariate vector (length `n`)
 * @param times - Non-negative survival / censoring times (length `n`)
 * @param opts - Optional `{ censoring, event, ties, predictorNames, maxIter, tol }`
 * @returns Fitted {@link CoxModel}
 */
export function fitcox(
  X: readonly (readonly number[])[] | readonly number[] | Float64Array,
  times: readonly number[] | Float64Array,
  opts?: CoxFitOptions
): CoxModel {
  const tVec = assertFiniteVector('fitcox', 'times', times, 2);
  const n = tVec.length;
  for (let i = 0; i < n; i++) {
    if (tVec[i] < 0) throw new RangeError(`fitcox: times[${i}] must be non-negative`);
  }

  let Xmat: number[][];
  if (X instanceof Float64Array || (Array.isArray(X) && typeof X[0] === 'number')) {
    const col = assertFiniteVector('fitcox', 'X', X, n);
    Xmat = col.map((v) => [v]);
  } else {
    Xmat = assertFiniteMatrix2D('fitcox', 'X', X, n, 1);
  }
  if (Xmat.length !== n) {
    throw new RangeError(`fitcox: X rows (${Xmat.length}) must match times length (${n})`);
  }
  const p = Xmat[0].length;
  const isEvent = parseEventIndicators('fitcox', n, opts?.censoring, opts?.event);
  let numEvents = 0;
  for (let i = 0; i < n; i++) if (isEvent[i]) numEvents++;
  if (numEvents === 0) {
    throw new RangeError('fitcox: at least one uncensored event is required');
  }

  const ties: CoxTieMethod = opts?.ties ?? 'breslow';
  if (ties !== 'breslow' && ties !== 'efron') {
    throw new TypeError("fitcox: ties must be 'breslow' or 'efron'");
  }
  const maxIter =
    opts?.maxIter === undefined ? 100 : assertDoePositiveInt('fitcox', 'maxIter', opts.maxIter);
  const tol = opts?.tol === undefined ? 1e-10 : assertDoeFiniteNumber('fitcox', 'tol', opts.tol);
  if (tol <= 0) throw new RangeError('fitcox: tol must be strictly positive');

  const predictorNames =
    opts?.predictorNames !== undefined
      ? [...opts.predictorNames]
      : Array.from({ length: p }, (_, j) => `x${j + 1}`);
  if (predictorNames.length !== p) {
    throw new RangeError(
      `fitcox: predictorNames length (${predictorNames.length}) must equal ${p}`
    );
  }

  // Center predictors for numerical conditioning (partial likelihood slope beta is shift-invariant).
  const means = new Array<number>(p).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < p; j++) means[j] += Xmat[i][j];
  }
  for (let j = 0; j < p; j++) means[j] /= n;
  const Xc = Xmat.map((row) => row.map((v, j) => v - means[j]));

  // Group observations by unique time descending for O(n * p^2) evaluation.
  const orderDesc = Array.from({ length: n }, (_, i) => i).sort((a, b) => tVec[b] - tVec[a]);
  const blocksDesc: RiskEventBlock[] = [];
  let idx = 0;
  while (idx < n) {
    const t = tVec[orderDesc[idx]];
    const events: number[] = [];
    const allAtTime: number[] = [];
    while (idx < n && tVec[orderDesc[idx]] === t) {
      const obs = orderDesc[idx];
      allAtTime.push(obs);
      if (isEvent[obs]) events.push(obs);
      idx++;
    }
    blocksDesc.push({ time: t, events, allAtTime });
  }

  let beta = new Array<number>(p).fill(0);
  const nullEval = evalCoxPartialLikelihood(Xc, blocksDesc, beta, ties);
  const nullLogLikelihood = nullEval.logL;

  let cur = nullEval;
  let converged = false;
  let iterations = 0;

  for (let iter = 1; iter <= maxIter; iter++) {
    iterations = iter;
    let step = trySolveLinearSystem(cur.info, cur.grad, 1e-12);
    if (step === null) {
      // Stabilize with small ridge term if momentarily ill-conditioned.
      const damped = cur.info.map((row, i) => row.map((v, j) => (i === j ? v + 1e-6 : v)));
      step = trySolveLinearSystem(damped, cur.grad, 1e-14);
    }
    if (step === null) {
      throw new RangeError(
        'fitcox: observed Fisher information matrix is singular (collinear covariates)'
      );
    }

    let maxStep = 0;
    for (let j = 0; j < p; j++) {
      const av = Math.abs(step[j]);
      if (av > maxStep) maxStep = av;
    }

    // Limit extreme step sizes to avoid numerical overflow on quasi-separated data.
    const capScale = maxStep > 5 ? 5 / maxStep : 1;
    let alpha = capScale;
    let accepted = false;
    let nextBeta = beta;
    let nextEval = cur;

    for (let ls = 0; ls < 30; ls++) {
      const cand = beta.map((b, j) => b + alpha * step![j]);
      const ev = evalCoxPartialLikelihood(Xc, blocksDesc, cand, ties);
      if (Number.isFinite(ev.logL) && ev.logL >= cur.logL - 1e-12) {
        nextBeta = cand;
        nextEval = ev;
        accepted = true;
        break;
      }
      alpha *= 0.5;
    }

    if (!accepted) break;

    const deltaLogL = Math.abs(nextEval.logL - cur.logL);
    let actualStep = 0;
    for (let j = 0; j < p; j++) {
      const d = Math.abs(nextBeta[j] - beta[j]);
      if (d > actualStep) actualStep = d;
    }
    beta = nextBeta;
    cur = nextEval;

    let maxGrad = 0;
    for (let j = 0; j < p; j++) {
      const ag = Math.abs(cur.grad[j]);
      if (ag > maxGrad) maxGrad = ag;
    }

    if (actualStep < tol && (deltaLogL < tol || maxGrad < tol)) {
      converged = true;
      break;
    }
  }

  const covb = tryInvertMatrix(cur.info, 1e-12);
  if (covb === null) {
    throw new RangeError('fitcox: observed Fisher information matrix is singular at optimum');
  }

  const se = new Array<number>(p);
  const zStat = new Array<number>(p);
  const pValues = new Array<number>(p);
  const hazardRatios = new Array<number>(p);
  for (let j = 0; j < p; j++) {
    const sej = Math.sqrt(Math.max(0, covb[j][j]));
    se[j] = sej;
    const zj = sej > 0 ? beta[j] / sej : NaN;
    zStat[j] = zj;
    pValues[j] = Number.isFinite(zj) ? 2 * _normalCdfStd(-Math.abs(zj)) : NaN;
    hazardRatios[j] = Math.exp(beta[j]);
  }

  const lrStat = Math.max(0, 2 * (cur.logL - nullLogLikelihood));
  const lrP = chiSquaredSF(lrStat, p);
  const iBeta = matVecMul(cur.info, beta);
  let waldStat = 0;
  for (let j = 0; j < p; j++) waldStat += beta[j] * iBeta[j];
  if (waldStat < 0 && waldStat > -1e-12) waldStat = 0;
  const waldP = chiSquaredSF(waldStat, p);

  // Breslow baseline cumulative hazard at uncentered x = 0.
  const baseTime: number[] = [];
  const baseH: number[] = [];
  const baseS: number[] = [];
  const uncenteredExp = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let lp = 0;
    for (let j = 0; j < p; j++) lp += Xmat[i][j] * beta[j];
    uncenteredExp[i] = Math.exp(lp);
  }
  const blocksAsc = blocksDesc.slice().reverse();
  let riskSum = 0;
  for (let i = 0; i < n; i++) riskSum += uncenteredExp[i];
  let cumH = 0;
  for (const blk of blocksAsc) {
    if (blk.events.length > 0 && riskSum > 0) {
      cumH += blk.events.length / riskSum;
      baseTime.push(blk.time);
      baseH.push(cumH);
      baseS.push(Math.exp(-cumH));
    }
    for (const i of blk.allAtTime) riskSum -= uncenteredExp[i];
  }

  // Harrell's concordance index (C-index).
  const lpAll = Xmat.map((row) => {
    let s = 0;
    for (let j = 0; j < p; j++) s += row[j] * beta[j];
    return s;
  });
  let comparable = 0;
  let concordant = 0;
  let tied = 0;
  for (let i = 0; i < n; i++) {
    if (!isEvent[i]) continue;
    for (let j = 0; j < n; j++) {
      if (tVec[j] <= tVec[i]) continue;
      comparable++;
      if (lpAll[i] > lpAll[j] + 1e-12) concordant++;
      else if (Math.abs(lpAll[i] - lpAll[j]) <= 1e-12) tied++;
    }
  }
  const concordance = comparable > 0 ? (concordant + 0.5 * tied) / comparable : NaN;

  return new CoxModel({
    coefficients: beta,
    se,
    zStat,
    pValues,
    hazardRatios,
    covb,
    logLikelihood: cur.logL,
    nullLogLikelihood,
    likelihoodRatioStat: lrStat,
    likelihoodRatioPValue: lrP,
    waldStat,
    waldPValue: waldP,
    concordance,
    baselineHazard: { time: baseTime, cumulativeHazard: baseH, survival: baseS },
    numObservations: n,
    numEvents,
    predictorNames,
    ties,
    converged,
    iterations,
  });
}

/**
 * Fit a Cox Proportional Hazards regression model (MATLAB `[b, logl, H, stats] = coxphfit(X, y)`).
 *
 * @param X - Covariate matrix (`n x p`) or vector (length `n`)
 * @param times - Non-negative survival / censoring times (length `n`)
 * @param opts - Optional `{ censoring, event, ties, predictorNames, maxIter, tol }`
 * @returns `{ beta, logL, H, stats, model }`
 */
export function coxphfit(
  X: readonly (readonly number[])[] | readonly number[] | Float64Array,
  times: readonly number[] | Float64Array,
  opts?: CoxFitOptions
): CoxPhFitResult {
  const model = fitcox(X, times, opts);
  const beta = [...model.coefficients];
  const se = [...model.se];
  const z = [...model.zStat];
  const p = [...model.pValues];
  const covb = model.covb.map((r) => [...r]);
  const H: Array<[number, number]> = model.baselineHazard.time.map((t, i) => [
    t,
    model.baselineHazard.cumulativeHazard[i],
  ]);
  return {
    beta,
    logL: model.logLikelihood,
    H,
    stats: { beta, se, z, p, covb },
    model,
  };
}

/**
 * Compute hazard ratio(s) and `(1 - alpha)` confidence intervals from a fitted {@link CoxModel}
 * or explicit `(beta, covb, contrast)` parameters (MATLAB `hazardratio`).
 *
 * - `hazardratio(model, x1, x2?, opts?)`: hazard ratio comparing covariate profile `x1` vs `x2`
 *   (defaults to `x2 = 0`), returning a single {@link HazardRatioResult}.
 * - `hazardratio(model, opts?)`: per-covariate unit hazard ratios (`exp(beta_j)`), returning
 *   `HazardRatioResult[]`.
 *
 * @param model - Fitted {@link CoxModel}
 * @param x1OrOpts - Target covariate vector `x1` or options `{ alpha }`
 * @param x2 - Reference covariate vector `x2` (defaults to zeros)
 * @param opts - Optional `{ alpha }` (default `0.05`)
 * @returns Single {@link HazardRatioResult} (contrast mode) or array per covariate (summary mode)
 */
export function hazardratio(model: CoxModel, opts?: HazardRatioOptions): HazardRatioResult[];
export function hazardratio(
  model: CoxModel,
  x1: readonly number[],
  x2?: readonly number[],
  opts?: HazardRatioOptions
): HazardRatioResult;
export function hazardratio(
  model: CoxModel,
  x1OrOpts?: readonly number[] | HazardRatioOptions,
  x2?: readonly number[],
  opts?: HazardRatioOptions
): HazardRatioResult | HazardRatioResult[] {
  if (!(model instanceof CoxModel)) {
    throw new TypeError('hazardratio: first argument must be a CoxModel instance');
  }
  const p = model.coefficients.length;

  const evalContrast = (delta: readonly number[], alpha: number): HazardRatioResult => {
    assertDoeFiniteNumber('hazardratio', 'alpha', alpha);
    if (alpha <= 0 || alpha >= 1) {
      throw new RangeError('hazardratio: alpha must lie strictly in (0, 1)');
    }
    const zCrit = _normalQuantileStd(1 - alpha / 2);
    let logRatio = 0;
    for (let j = 0; j < p; j++) logRatio += delta[j] * model.coefficients[j];
    const covDelta = matVecMul(model.covb, delta);
    let varLog = 0;
    for (let j = 0; j < p; j++) varLog += delta[j] * covDelta[j];
    const seLogRatio = Math.sqrt(Math.max(0, varLog));
    const ratio = Math.exp(logRatio);
    const ci: [number, number] = [
      Math.exp(logRatio - zCrit * seLogRatio),
      Math.exp(logRatio + zCrit * seLogRatio),
    ];
    const zStat = seLogRatio > 0 ? logRatio / seLogRatio : NaN;
    const pValue = Number.isFinite(zStat) ? 2 * _normalCdfStd(-Math.abs(zStat)) : NaN;
    return { ratio, logRatio, seLogRatio, ci, zStat, pValue };
  };

  if (x1OrOpts === undefined || !Array.isArray(x1OrOpts)) {
    const alpha =
      isHazardRatioOptions(x1OrOpts) && x1OrOpts.alpha !== undefined ? x1OrOpts.alpha : 0.05;
    return Array.from({ length: p }, (_, j) => {
      const unit = new Array<number>(p).fill(0);
      unit[j] = 1;
      return evalContrast(unit, alpha);
    });
  }

  const v1 = assertFiniteVector('hazardratio', 'x1', x1OrOpts, p);
  if (v1.length !== p) {
    throw new RangeError(`hazardratio: x1 length (${v1.length}) must equal ${p}`);
  }
  const v2 =
    x2 === undefined
      ? new Array<number>(p).fill(0)
      : assertFiniteVector('hazardratio', 'x2', x2, p);
  if (v2.length !== p) {
    throw new RangeError(`hazardratio: x2 length (${v2.length}) must equal ${p}`);
  }
  const delta = v1.map((val, j) => val - v2[j]);
  const alpha = opts?.alpha ?? 0.05;
  return evalContrast(delta, alpha);
}

function isHazardRatioOptions(v: unknown): v is HazardRatioOptions {
  return v !== undefined && v !== null && typeof v === 'object' && !Array.isArray(v);
}

// =============================================================================
// Wolfram-style coxModelFit (#1676)
// =============================================================================

/** Options for {@link coxModelFit}. */
export interface CoxModelFitOptions {
  /** Tie-handling method for partial likelihood: `'efron'` (default) or `'breslow'`. */
  ties?: 'efron' | 'breslow';
  /** Maximum Newton-Raphson iterations (default `100`). */
  maxIter?: number;
  /** Parameter convergence tolerance (default `1e-9`). */
  tol?: f64;
  /** Confidence level for coefficient intervals (default `0.95`). */
  confidence?: f64;
  /** Optional L2 ridge penalty `0.5 * ridge * ||beta||^2` for collinear covariates (default `0`). */
  ridge?: f64;
}

/** Fitted Cox proportional hazards model returned by {@link coxModelFit}. */
export interface CoxModelFitResult {
  /** Estimated log hazard-ratio coefficients `beta`. */
  readonly coefficients: readonly f64[];
  /** Hazard ratios `exp(beta)`. */
  readonly hazardRatios: readonly f64[];
  /** Asymptotic standard errors from the inverse observed Fisher information. */
  readonly stdErrors: readonly f64[];
  /** Wald z-statistics `beta_j / se_j`. */
  readonly zScores: readonly f64[];
  /** Two-sided Wald p-values. */
  readonly pValues: readonly f64[];
  /** Lower confidence bounds for `beta`. */
  readonly ciLower: readonly f64[];
  /** Upper confidence bounds for `beta`. */
  readonly ciUpper: readonly f64[];
  /** Maximized partial log-likelihood `l(beta)`. */
  readonly logLikelihood: f64;
  /** Null partial log-likelihood `l(0)`. */
  readonly nullLogLikelihood: f64;
  /** Likelihood ratio test statistic `2 * (l(beta) - l(0))`. */
  readonly likelihoodRatioStat: f64;
  /** Chi-squared p-value for the likelihood ratio test (`df = p`). */
  readonly likelihoodRatioPValue: f64;
  /** Global Wald chi-squared statistic `beta^T I(beta) beta`. */
  readonly waldStat: f64;
  /** Harrell's concordance index (C-index). */
  readonly concordance: f64;
  /** Whether Newton-Raphson converged within `maxIter`. */
  readonly converged: boolean;
  /** Number of Newton-Raphson iterations executed. */
  readonly iterations: number;
  /** Breslow baseline cumulative hazard `H_0(t)`. */
  baselineCumulativeHazard: (t: f64) => f64;
  /** Breslow baseline survival `S_0(t) = exp(-H_0(t))`. */
  baselineSurvival: (t: f64) => f64;
  /** Predict relative hazard ratio `exp(x^T beta)` for a covariate vector `x`. */
  predictHazardRatio: (x: readonly f64[]) => f64;
  /** Predict survival probability `S(t | x) = S_0(t)^exp(x^T beta)`. */
  predictSurvival: (x: readonly f64[], t: f64) => f64;
}

/** Solve `A x = b` and compute `A^{-1}` via Gauss-Jordan elimination with partial pivoting. */
function invertSymmetric(mat: f64[][]): f64[][] | null {
  const p = mat.length;
  const aug: f64[][] = Array.from({ length: p }, (_, i) => [
    ...mat[i],
    ...Array.from({ length: p }, (__, j) => (i === j ? 1 : 0)),
  ]);
  for (let col = 0; col < p; col++) {
    let pivotRow = col;
    let pivotAbs = Math.abs(aug[col][col]);
    for (let r = col + 1; r < p; r++) {
      const a = Math.abs(aug[r][col]);
      if (a > pivotAbs) {
        pivotAbs = a;
        pivotRow = r;
      }
    }
    if (pivotAbs < 1e-14) return null;
    if (pivotRow !== col) {
      const tmp = aug[col];
      aug[col] = aug[pivotRow];
      aug[pivotRow] = tmp;
    }
    const diag = aug[col][col];
    for (let j = col; j < 2 * p; j++) aug[col][j] /= diag;
    for (let r = 0; r < p; r++) {
      if (r === col) continue;
      const factor = aug[r][col];
      if (factor === 0) continue;
      for (let j = col; j < 2 * p; j++) aug[r][j] -= factor * aug[col][j];
    }
  }
  return aug.map((row) => row.slice(p));
}

interface CoxRow {
  time: f64;
  event: boolean;
  x: f64[];
}

interface PartialEval {
  logLik: f64;
  grad: f64[];
  info: f64[][];
}

function evalPartialLikelihood(
  rows: readonly CoxRow[],
  beta: readonly f64[],
  ties: 'efron' | 'breslow',
  ridge: f64
): PartialEval {
  const n = rows.length;
  const p = beta.length;
  const grad = new Array<f64>(p).fill(0);
  const info: f64[][] = Array.from({ length: p }, () => new Array<f64>(p).fill(0));
  let logLik = 0;

  // Compute linear predictors and exponentiated weights, shifted for stability.
  const eta = new Float64Array(n);
  let maxEta = -Infinity;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < p; j++) s += rows[i].x[j] * beta[j];
    eta[i] = s;
    if (s > maxEta) maxEta = s;
  }
  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) w[i] = Math.exp(eta[i] - maxEta);

  // Rows are sorted descending by time so risk set accumulates in O(n * p^2).
  let s0 = 0;
  const s1 = new Array<f64>(p).fill(0);
  const s2: f64[][] = Array.from({ length: p }, () => new Array<f64>(p).fill(0));

  let idx = 0;
  while (idx < n) {
    const t = rows[idx].time;
    let dCount = 0;
    let dS0 = 0;
    const dS1 = new Array<f64>(p).fill(0);
    const dS2: f64[][] = Array.from({ length: p }, () => new Array<f64>(p).fill(0));
    const eventSumX = new Array<f64>(p).fill(0);
    let eventSumEta = 0;

    while (idx < n && rows[idx].time === t) {
      const wi = w[idx];
      const xi = rows[idx].x;
      s0 += wi;
      for (let a = 0; a < p; a++) {
        const wxa = wi * xi[a];
        s1[a] += wxa;
        for (let b = a; b < p; b++) {
          s2[a][b] += wxa * xi[b];
        }
      }
      if (rows[idx].event) {
        dCount++;
        eventSumEta += eta[idx] - maxEta;
        dS0 += wi;
        for (let a = 0; a < p; a++) {
          eventSumX[a] += xi[a];
          const wxa = wi * xi[a];
          dS1[a] += wxa;
          for (let b = a; b < p; b++) {
            dS2[a][b] += wxa * xi[b];
          }
        }
      }
      idx++;
    }

    if (dCount === 0) continue;

    logLik += eventSumEta;
    for (let a = 0; a < p; a++) grad[a] += eventSumX[a];

    if (ties === 'breslow' || dCount === 1) {
      logLik -= dCount * Math.log(s0);
      for (let a = 0; a < p; a++) {
        const meanA = s1[a] / s0;
        grad[a] -= dCount * meanA;
        for (let b = a; b < p; b++) {
          const meanB = s1[b] / s0;
          const covAB = s2[a][b] / s0 - meanA * meanB;
          info[a][b] += dCount * covAB;
        }
      }
    } else {
      // Efron's tie approximation over l = 0 .. dCount - 1
      for (let l = 0; l < dCount; l++) {
        const frac = l / dCount;
        const denom = s0 - frac * dS0;
        logLik -= Math.log(denom);
        for (let a = 0; a < p; a++) {
          const numA = s1[a] - frac * dS1[a];
          const meanA = numA / denom;
          grad[a] -= meanA;
          for (let b = a; b < p; b++) {
            const numB = s1[b] - frac * dS1[b];
            const meanB = numB / denom;
            const numAB = s2[a][b] - frac * dS2[a][b];
            info[a][b] += numAB / denom - meanA * meanB;
          }
        }
      }
    }
  }

  for (let a = 0; a < p; a++) {
    for (let b = 0; b < a; b++) info[a][b] = info[b][a];
  }

  if (ridge > 0) {
    for (let a = 0; a < p; a++) {
      logLik -= 0.5 * ridge * beta[a] * beta[a];
      grad[a] -= ridge * beta[a];
      info[a][a] += ridge;
    }
  }

  return { logLik, grad, info };
}

/**
 * Fit a Cox proportional hazards regression model (Wolfram `CoxModelFit`) by maximizing the
 * Efron or Breslow partial log-likelihood via Newton-Raphson.
 *
 * @param times - Observed survival/censoring times (length `n`)
 * @param events - Event indicators (`true`/`1` = event observed, `false`/`0` = right-censored)
 * @param covariates - Design matrix (`n x p`, or 1-D vector of length `n` for single covariate)
 * @param opts - Tie handling (`'efron'` | `'breslow'`), tolerance, max iterations, confidence level
 * @returns Fitted {@link CoxModelFitResult}
 */
export function coxModelFit(
  times: ArrayLike<f64>,
  events: ArrayLike<boolean | number>,
  covariates: readonly (readonly f64[])[] | ArrayLike<f64>,
  opts: CoxModelFitOptions = {}
): CoxModelFitResult {
  if (
    times === null ||
    times === undefined ||
    (!Array.isArray(times) && !ArrayBuffer.isView(times))
  ) {
    throw new TypeError('coxModelFit: times must be an array or typed array');
  }
  const n = times.length;
  if (n === 0) throw new RangeError('coxModelFit: data must be non-empty');
  if (events === null || events === undefined || events.length !== n) {
    throw new RangeError('coxModelFit: times and events must have the same length');
  }

  // Accept either 2-D matrix (n x p) or 1-D vector (length n -> p = 1).
  let mat: f64[][];
  if (Array.isArray(covariates) && covariates.length === n && Array.isArray(covariates[0])) {
    const p = (covariates[0] as readonly f64[]).length;
    if (p === 0) throw new RangeError('coxModelFit: covariates must have at least 1 feature');
    mat = new Array<f64[]>(n);
    for (let i = 0; i < n; i++) {
      const row = covariates[i] as readonly f64[];
      if (!Array.isArray(row) || row.length !== p) {
        throw new RangeError(`coxModelFit: covariates[${i}] must have length ${p}`);
      }
      mat[i] = Array.from(row, (v, j) => {
        if (typeof v !== 'number' || !Number.isFinite(v)) {
          throw new RangeError(`coxModelFit: covariates[${i}][${j}] must be a finite number`);
        }
        return v;
      });
    }
  } else if (
    (Array.isArray(covariates) || ArrayBuffer.isView(covariates)) &&
    covariates.length === n
  ) {
    const vec = covariates as ArrayLike<f64>;
    mat = new Array<f64[]>(n);
    for (let i = 0; i < n; i++) {
      const v = vec[i];
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        throw new RangeError(`coxModelFit: covariates[${i}] must be a finite number`);
      }
      mat[i] = [v];
    }
  } else {
    throw new RangeError('coxModelFit: covariates must match times length');
  }

  const p = mat[0].length;
  const ties = opts.ties ?? 'efron';
  if (ties !== 'efron' && ties !== 'breslow') {
    throw new TypeError(`coxModelFit: ties must be 'efron' or 'breslow' (got "${String(ties)}")`);
  }
  const maxIter = opts.maxIter ?? 100;
  const tol = opts.tol ?? 1e-9;
  const confidence = opts.confidence ?? 0.95;
  const ridge = opts.ridge ?? 0;
  if (!(confidence > 0 && confidence < 1)) {
    throw new RangeError('coxModelFit: confidence must be in (0, 1)');
  }

  // Center and scale covariates for numerically conditioned Newton-Raphson.
  const means = new Array<f64>(p).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < p; j++) means[j] += mat[i][j];
  }
  for (let j = 0; j < p; j++) means[j] /= n;

  const scales = new Array<f64>(p).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < p; j++) {
      const d = mat[i][j] - means[j];
      scales[j] += d * d;
    }
  }
  for (let j = 0; j < p; j++) {
    const s = Math.sqrt(scales[j] / n);
    scales[j] = s > 0 ? s : 1;
  }

  const rows: CoxRow[] = new Array<CoxRow>(n);
  let totalEvents = 0;
  for (let i = 0; i < n; i++) {
    const t = times[i];
    if (typeof t !== 'number' || !Number.isFinite(t)) {
      throw new RangeError(`coxModelFit: times[${i}] must be a finite number`);
    }
    const ev = Boolean(events[i]);
    if (ev) totalEvents++;
    const xStd = new Array<f64>(p);
    for (let j = 0; j < p; j++) xStd[j] = (mat[i][j] - means[j]) / scales[j];
    rows[i] = { time: t, event: ev, x: xStd };
  }
  if (totalEvents === 0) {
    throw new RangeError('coxModelFit: at least one uncensored event is required');
  }

  // Sort descending by time for O(n) risk set accumulation.
  rows.sort((a, b) => b.time - a.time);

  const betaStd = new Array<f64>(p).fill(0);
  const nullEval = evalPartialLikelihood(rows, betaStd, ties, 0);
  let curr = evalPartialLikelihood(rows, betaStd, ties, ridge);
  let converged = false;
  let iterations = 0;

  for (let iter = 1; iter <= maxIter; iter++) {
    iterations = iter;
    const invInfo = invertSymmetric(curr.info);
    if (invInfo === null) break;
    const step = new Array<f64>(p).fill(0);
    for (let a = 0; a < p; a++) {
      let s = 0;
      for (let b = 0; b < p; b++) s += invInfo[a][b] * curr.grad[b];
      step[a] = s;
    }

    // Backtracking line search to guarantee monotone partial log-likelihood increase.
    let alpha = 1;
    let accepted = false;
    let nextEval = curr;
    let candidate = betaStd;
    for (let ls = 0; ls < 25; ls++) {
      candidate = betaStd.map((b, j) => b + alpha * step[j]);
      nextEval = evalPartialLikelihood(rows, candidate, ties, ridge);
      if (Number.isFinite(nextEval.logLik) && nextEval.logLik >= curr.logLik - 1e-12) {
        accepted = true;
        break;
      }
      alpha *= 0.5;
    }
    if (!accepted) break;

    let maxDelta = 0;
    for (let j = 0; j < p; j++) {
      const d = Math.abs(candidate[j] - betaStd[j]);
      if (d > maxDelta) maxDelta = d;
      betaStd[j] = candidate[j];
    }
    curr = nextEval;
    if (maxDelta < tol) {
      converged = true;
      break;
    }
  }

  // Unscale coefficients and Fisher information to original covariate scale.
  const coefficients = betaStd.map((b, j) => b / scales[j]);
  const hazardRatios = coefficients.map((b) => Math.exp(b));

  const rawRows: CoxRow[] = new Array<CoxRow>(n);
  for (let i = 0; i < n; i++) {
    rawRows[i] = { time: times[i], event: Boolean(events[i]), x: mat[i] };
  }
  rawRows.sort((a, b) => b.time - a.time);
  const finalEval = evalPartialLikelihood(rawRows, coefficients, ties, ridge);
  const covMat = invertSymmetric(finalEval.info);
  const zCrit = normalQuantileStdAccurate(0.5 * (1 + confidence));

  const stdErrors = new Array<f64>(p);
  const zScores = new Array<f64>(p);
  const pValues = new Array<f64>(p);
  const ciLower = new Array<f64>(p);
  const ciUpper = new Array<f64>(p);
  for (let j = 0; j < p; j++) {
    const se = covMat && covMat[j][j] >= 0 ? Math.sqrt(covMat[j][j]) : NaN;
    stdErrors[j] = se;
    const zVal = se > 0 ? coefficients[j] / se : NaN;
    zScores[j] = zVal;
    pValues[j] = Number.isFinite(zVal) ? 2 * normalSfStd(Math.abs(zVal)) : NaN;
    ciLower[j] = coefficients[j] - zCrit * se;
    ciUpper[j] = coefficients[j] + zCrit * se;
  }

  const likelihoodRatioStat = Math.max(0, 2 * (finalEval.logLik - nullEval.logLik));
  const likelihoodRatioPValue = gammaincpScalar(p / 2, likelihoodRatioStat / 2);

  let waldStat = 0;
  for (let a = 0; a < p; a++) {
    for (let b = 0; b < p; b++) {
      waldStat += coefficients[a] * finalEval.info[a][b] * coefficients[b];
    }
  }

  // Harrell's concordance index (C-index)
  const riskScores = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let lp = 0;
    for (let j = 0; j < p; j++) lp += mat[i][j] * coefficients[j];
    riskScores[i] = lp;
  }
  let concordant = 0;
  let tiedRisk = 0;
  let comparable = 0;
  for (let i = 0; i < n; i++) {
    if (!events[i]) continue;
    for (let j = 0; j < n; j++) {
      if (times[j] > times[i]) {
        comparable++;
        if (riskScores[i] > riskScores[j]) concordant++;
        else if (riskScores[i] === riskScores[j]) tiedRisk++;
      }
    }
  }
  const concordance = comparable > 0 ? (concordant + 0.5 * tiedRisk) / comparable : NaN;

  // Breslow baseline cumulative hazard H_0(t) over ascending event times.
  const ascRows = rawRows.slice().reverse();
  const baseTimes: f64[] = [];
  const baseCumHaz: f64[] = [];
  let h0 = 0;
  let k = 0;
  while (k < n) {
    const t = ascRows[k].time;
    let dCount = 0;
    const riskStart = k;
    while (k < n && ascRows[k].time === t) {
      if (ascRows[k].event) dCount++;
      k++;
    }
    if (dCount > 0) {
      let riskSum = 0;
      for (let r = riskStart; r < n; r++) {
        let lp = 0;
        for (let j = 0; j < p; j++) lp += ascRows[r].x[j] * coefficients[j];
        riskSum += Math.exp(lp);
      }
      h0 += dCount / riskSum;
      baseTimes.push(t);
      baseCumHaz.push(h0);
    }
  }

  const baselineCumulativeHazard = (t: f64): f64 => {
    if (Number.isNaN(t)) return NaN;
    if (baseTimes.length === 0 || t < baseTimes[0]) return 0;
    let lo = 0;
    let hi = baseTimes.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (baseTimes[mid] <= t) lo = mid;
      else hi = mid - 1;
    }
    return baseCumHaz[lo];
  };

  const baselineSurvival = (t: f64): f64 => Math.exp(-baselineCumulativeHazard(t));

  const predictHazardRatio = (x: readonly f64[]): f64 => {
    if (!Array.isArray(x) || x.length !== p) {
      throw new RangeError(`coxModel.predictHazardRatio: x must have length ${p}`);
    }
    let lp = 0;
    for (let j = 0; j < p; j++) lp += x[j] * coefficients[j];
    return Math.exp(lp);
  };

  return {
    coefficients,
    hazardRatios,
    stdErrors,
    zScores,
    pValues,
    ciLower,
    ciUpper,
    logLikelihood: finalEval.logLik,
    nullLogLikelihood: nullEval.logLik,
    likelihoodRatioStat,
    likelihoodRatioPValue,
    waldStat,
    concordance,
    converged,
    iterations,
    baselineCumulativeHazard,
    baselineSurvival,
    predictHazardRatio,
    predictSurvival: (x: readonly f64[], t: f64) =>
      Math.pow(baselineSurvival(t), predictHazardRatio(x)),
  };
}
