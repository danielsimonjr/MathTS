import { gammaincpScalar } from '@danielsimonjr/mathts-core/special';
import { type f64 } from '../families/types.js';
import { normalQuantileStdAccurate, normalSfStd } from '../families/family-core/tail-math.js';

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
export interface CoxModel {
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
 * @returns Fitted {@link CoxModel}
 */
export function coxModelFit(
  times: ArrayLike<f64>,
  events: ArrayLike<boolean | number>,
  covariates: readonly (readonly f64[])[] | ArrayLike<f64>,
  opts: CoxModelFitOptions = {}
): CoxModel {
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
