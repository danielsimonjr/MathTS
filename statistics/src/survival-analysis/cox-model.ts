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
  assertPositiveInt,
  matVecMul,
  tryInvertMatrix,
  trySolveLinearSystem,
} from '../experimental-design/helpers.js';
import { parseEventIndicators } from './kaplan-meier.js';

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
    opts?.maxIter === undefined ? 100 : assertPositiveInt('fitcox', 'maxIter', opts.maxIter);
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
