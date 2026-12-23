/**
 * Extended maximum-likelihood distribution fitters and censored-data MLE support
 * backing {@link fitDistribution}.
 *
 * @packageDocumentation
 */
import { digamma as _digamma, lgamma as _lgamma } from '../probability-laws/error-beta-gamma.js';
import { type Distribution } from '../families/types.js';
import { normalDist } from '../families/normal.js';
import { exponentialDist } from '../families/exponential.js';
import { logNormalDist } from '../families/log-normal.js';
import { gammaDist } from '../families/gamma.js';
import { weibullDist } from '../families/weibull.js';
import { rayleighDist } from '../families/rayleigh.js';
import { gumbelDist } from '../families/gumbel.js';
import { betaDist } from '../families/beta.js';
import { paretoDist } from '../families/pareto.js';
import { invGaussDist } from '../families/inverse-gaussian.js';
import { chiSquaredDist } from '../families/chi-squared.js';
import { tDist } from '../families/student-t.js';
import { uniformDist } from '../families/uniform.js';
import { triangularDist } from '../families/triangular.js';
import { CensoredData } from '../survival-analysis/censored-data.js';
import {
  FAMILY_LIKELIHOODS,
  type LikelihoodForm,
} from '../likelihood-estimation/family-likelihoods.js';
import { fitNelderMead } from './fit-nelder-mead.js';
import { evaluateObjective, solveLikelihood } from '../likelihood-estimation/newton-likelihood.js';
import { constantJet } from '../likelihood-estimation/parameter-jets.js';
import {
  extremeValueStart,
  generalizedExtremeValueStart,
  generalizedParetoStart,
  type FitData,
} from '../likelihood-estimation/start-values.js';
import { log1mexp } from '../families/family-core/tail-math.js';

/** Result of fitting a distribution: fitted parameter map plus achieved log-likelihood. */
export interface ExtendedFitResult {
  params: Record<string, number>;
  logLikelihood: number;
}

/** Monotone 1-D root finder using bracket expansion + Brent/bisection hybrid on `(0, +inf)`. */
function solveMonotonePositive(g: (x: number) => number, xInit: number): number {
  let lo = Math.max(1e-9, xInit);
  let hi = lo;
  const g0 = g(lo);
  if (Math.abs(g0) < 1e-14) return lo;

  // Determine sign direction and expand bracket until signs differ.
  let gLo = g0;
  let gHi = g0;
  for (let i = 0; i < 80; i++) {
    lo *= 0.5;
    gLo = g(lo);
    if (gLo * gHi <= 0) break;
    hi *= 2;
    gHi = g(hi);
    if (gLo * gHi <= 0) break;
  }
  if (!(gLo * gHi <= 0)) {
    throw new Error('fitDistribution: failed to bracket MLE score root');
  }

  for (let i = 0; i < 120; i++) {
    const mid = 0.5 * (lo + hi);
    if (!(mid > lo && mid < hi)) break;
    const gMid = g(mid);
    if (Math.abs(gMid) < 1e-13 || hi - lo <= 1e-13 * Math.max(1, mid)) return mid;
    if (gLo * gMid <= 0) {
      hi = mid;
      gHi = gMid;
    } else {
      lo = mid;
      gLo = gMid;
    }
  }
  return 0.5 * (lo + hi);
}

function sampleMean(data: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < data.length; i++) s += data[i];
  return s / data.length;
}

function sampleVar(data: readonly number[], mu: number): number {
  let s = 0;
  for (let i = 0; i < data.length; i++) {
    const d = data[i] - mu;
    s += d * d;
  }
  return s / data.length;
}

function sampleMedian(data: readonly number[]): number {
  const s = data.slice().sort((a, b) => a - b);
  const n = s.length;
  return (n & 1) === 1 ? s[(n - 1) >> 1] : 0.5 * (s[(n >> 1) - 1] + s[n >> 1]);
}

function assertAllFinite(name: string, data: readonly number[]): void {
  for (let i = 0; i < data.length; i++) {
    if (!Number.isFinite(data[i])) {
      throw new RangeError(`fitDistribution: ${name} requires all finite observations`);
    }
  }
}

/** Fit a continuous uniform distribution `[a, b]` by maximum likelihood. */
export function fitUniform(data: readonly number[]): ExtendedFitResult {
  assertAllFinite('uniform', data);
  let a = data[0];
  let b = data[0];
  for (let i = 1; i < data.length; i++) {
    if (data[i] < a) a = data[i];
    if (data[i] > b) b = data[i];
  }
  if (!(b > a)) {
    throw new RangeError('fitDistribution: uniform requires data with positive spread');
  }
  return { params: { a, b }, logLikelihood: -data.length * Math.log(b - a) };
}

/** Fit a Pareto distribution `(b, xm)` by maximum likelihood. */
export function fitPareto(data: readonly number[]): ExtendedFitResult {
  let xm = Infinity;
  for (let i = 0; i < data.length; i++) {
    if (!(data[i] > 0) || !Number.isFinite(data[i])) {
      throw new RangeError('fitDistribution: pareto requires all finite data > 0');
    }
    if (data[i] < xm) xm = data[i];
  }
  let logSum = 0;
  for (let i = 0; i < data.length; i++) logSum += Math.log(data[i] / xm);
  if (!(logSum > 0)) {
    throw new RangeError('fitDistribution: pareto requires data with positive spread');
  }
  const b = data.length / logSum;
  const dist = paretoDist(b, xm);
  return { params: { b, xm }, logLikelihood: dist.logLikelihood(data) };
}

/** Fit a Rayleigh distribution `(sigma)` by maximum likelihood. */
export function fitRayleigh(data: readonly number[]): ExtendedFitResult {
  let sumSq = 0;
  for (let i = 0; i < data.length; i++) {
    const x = data[i];
    if (!(x >= 0) || !Number.isFinite(x)) {
      throw new RangeError('fitDistribution: rayleigh requires all finite data >= 0');
    }
    sumSq += x * x;
  }
  if (!(sumSq > 0)) {
    throw new RangeError('fitDistribution: rayleigh requires at least one positive observation');
  }
  const sigma = Math.sqrt(sumSq / (2 * data.length));
  const dist = rayleighDist(sigma);
  return { params: { sigma }, logLikelihood: dist.logLikelihood(data) };
}

/** Fit an inverse Gaussian (Wald) distribution `(mu, lambda)` by maximum likelihood. */
export function fitInvGauss(data: readonly number[]): ExtendedFitResult {
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    const x = data[i];
    if (!(x > 0) || !Number.isFinite(x)) {
      throw new RangeError('fitDistribution: invgauss requires all finite data > 0');
    }
    sum += x;
  }
  const mu = sum / data.length;
  let invDiff = 0;
  for (let i = 0; i < data.length; i++) invDiff += 1 / data[i] - 1 / mu;
  if (!(invDiff > 0)) {
    throw new RangeError('fitDistribution: invgauss requires data with positive spread');
  }
  const lambda = data.length / invDiff;
  const dist = invGaussDist(mu, lambda);
  return { params: { mu, lambda }, logLikelihood: dist.logLikelihood(data) };
}

/** Fit a Weibull distribution `(k, lambda)` by maximum likelihood. */
export function fitWeibull(data: readonly number[]): ExtendedFitResult {
  const n = data.length;
  const logs = new Float64Array(n);
  let meanLog = 0;
  for (let i = 0; i < n; i++) {
    const x = data[i];
    if (!(x > 0) || !Number.isFinite(x)) {
      throw new RangeError('fitDistribution: weibull requires all finite data > 0');
    }
    const lx = Math.log(x);
    logs[i] = lx;
    meanLog += lx;
  }
  meanLog /= n;
  let varLog = 0;
  for (let i = 0; i < n; i++) {
    const d = logs[i] - meanLog;
    varLog += d * d;
  }
  varLog /= n;
  if (!(varLog > 0)) {
    throw new RangeError('fitDistribution: weibull requires data with positive spread');
  }

  // Initial shape estimate from log-Weibull (Gumbel) variance pi^2 / (6 k^2).
  const k0 = Math.PI / Math.sqrt(6 * varLog);
  // Shift logs by meanLog to avoid overflow/underflow in exp(k * (log x - meanLog)).
  const score = (k: number): number => {
    let maxArg = -Infinity;
    for (let i = 0; i < n; i++) {
      const a = k * (logs[i] - meanLog);
      if (a > maxArg) maxArg = a;
    }
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.exp(k * (logs[i] - meanLog) - maxArg);
      den += w;
      num += w * (logs[i] - meanLog);
    }
    return 1 / k - num / den;
  };
  const k = solveMonotonePositive(score, k0);
  let maxArg = -Infinity;
  for (let i = 0; i < n; i++) {
    const a = k * logs[i];
    if (a > maxArg) maxArg = a;
  }
  let sumExp = 0;
  for (let i = 0; i < n; i++) sumExp += Math.exp(k * logs[i] - maxArg);
  const lambda = Math.exp((maxArg + Math.log(sumExp / n)) / k);
  const dist = weibullDist(k, lambda);
  return { params: { k, lambda }, logLikelihood: dist.logLikelihood(data) };
}

/** Fit a right-skewed Gumbel distribution `(mu, beta)` by maximum likelihood. */
export function fitGumbel(data: readonly number[]): ExtendedFitResult {
  assertAllFinite('gumbel', data);
  const n = data.length;
  const mu0 = sampleMean(data);
  const v0 = sampleVar(data, mu0);
  if (!(v0 > 0)) {
    throw new RangeError('fitDistribution: gumbel requires data with positive spread');
  }
  const beta0 = Math.sqrt((6 * v0) / (Math.PI * Math.PI));
  // Right-skewed Gumbel MLE: beta - mean(x) + sum(x exp(-x/beta)) / sum(exp(-x/beta)) = 0.
  const score = (beta: number): number => {
    let maxArg = -Infinity;
    for (let i = 0; i < n; i++) {
      const a = -data[i] / beta;
      if (a > maxArg) maxArg = a;
    }
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.exp(-data[i] / beta - maxArg);
      den += w;
      num += w * data[i];
    }
    return beta - mu0 + num / den;
  };
  const beta = solveMonotonePositive(score, beta0);
  let maxArg = -Infinity;
  for (let i = 0; i < n; i++) {
    const a = -data[i] / beta;
    if (a > maxArg) maxArg = a;
  }
  let sumExp = 0;
  for (let i = 0; i < n; i++) sumExp += Math.exp(-data[i] / beta - maxArg);
  const mu = -beta * (maxArg + Math.log(sumExp / n));
  const dist = gumbelDist(mu, beta);
  return { params: { mu, beta }, logLikelihood: dist.logLikelihood(data) };
}

/** Fit a Beta distribution `(alpha, beta)` on `(0, 1)` by maximum likelihood. */
export function fitBeta(data: readonly number[]): ExtendedFitResult {
  const n = data.length;
  let sumLog = 0;
  let sumLog1m = 0;
  for (let i = 0; i < n; i++) {
    const x = data[i];
    if (!(x > 0 && x < 1)) {
      throw new RangeError('fitDistribution: beta requires all observations strictly in (0, 1)');
    }
    sumLog += Math.log(x);
    sumLog1m += Math.log(1 - x);
  }
  const mu = sampleMean(data);
  const v = sampleVar(data, mu);
  if (!(v > 0)) {
    throw new RangeError('fitDistribution: beta requires data with positive spread');
  }
  const common = Math.max(0.1, (mu * (1 - mu)) / v - 1);
  const a0 = Math.max(0.05, mu * common);
  const b0 = Math.max(0.05, (1 - mu) * common);
  const nll = (u: readonly number[]): number => {
    const alpha = Math.exp(u[0]);
    const beta = Math.exp(u[1]);
    if (!Number.isFinite(alpha) || !Number.isFinite(beta) || alpha > 1e8 || beta > 1e8) {
      return Infinity;
    }
    const logB =
      (_lgamma(alpha) as number) + (_lgamma(beta) as number) - (_lgamma(alpha + beta) as number);
    return n * logB - (alpha - 1) * sumLog - (beta - 1) * sumLog1m;
  };
  const { x } = fitNelderMead(nll, [Math.log(a0), Math.log(b0)], 0.25, 1000, 1e-12);
  const alpha = Math.exp(x[0]);
  const beta = Math.exp(x[1]);
  const dist = betaDist(alpha, beta);
  return { params: { alpha, beta }, logLikelihood: dist.logLikelihood(data) };
}

/** Fit a chi-squared distribution `(df)` by maximum likelihood. */
export function fitChi2(data: readonly number[]): ExtendedFitResult {
  const n = data.length;
  let sumLog = 0;
  for (let i = 0; i < n; i++) {
    const x = data[i];
    if (!(x > 0) || !Number.isFinite(x)) {
      throw new RangeError('fitDistribution: chi2 requires all finite data > 0');
    }
    sumLog += Math.log(x);
  }
  const target = sumLog / n - Math.LN2;
  // psi(df/2) = target (strictly increasing in df > 0).
  const score = (df: number): number => (_digamma(0.5 * df) as number) - target;
  const df = solveMonotonePositive(score, Math.max(0.5, sampleMean(data)));
  const dist = chiSquaredDist(df);
  return { params: { df }, logLikelihood: dist.logLikelihood(data) };
}

/** Fit a Laplace distribution `(loc, scale)` by maximum likelihood. */
export function fitLaplace(data: readonly number[]): ExtendedFitResult {
  assertAllFinite('laplace', data);
  const loc = sampleMedian(data);
  let sumAbs = 0;
  for (let i = 0; i < data.length; i++) sumAbs += Math.abs(data[i] - loc);
  const scale = sumAbs / data.length;
  if (!(scale > 0)) {
    throw new RangeError('fitDistribution: laplace requires data with positive spread');
  }
  const logLikelihood = -data.length * (Math.log(2 * scale) + 1);
  return { params: { loc, scale }, logLikelihood };
}

/** Fit a Cauchy distribution `(loc, scale)` by maximum likelihood. */
export function fitCauchy(data: readonly number[]): ExtendedFitResult {
  assertAllFinite('cauchy', data);
  const sorted = data.slice().sort((a, b) => a - b);
  const n = sorted.length;
  const loc0 = sampleMedian(sorted);
  const iqr = sorted[Math.floor(0.75 * (n - 1))] - sorted[Math.floor(0.25 * (n - 1))];
  const scale0 = Math.max(1e-6, iqr > 0 ? 0.5 * iqr : Math.sqrt(sampleVar(data, sampleMean(data))));
  if (!(scale0 > 0)) {
    throw new RangeError('fitDistribution: cauchy requires data with positive spread');
  }
  const nll = (u: readonly number[]): number => {
    const loc = u[0];
    const scale = Math.exp(u[1]);
    if (!Number.isFinite(scale) || scale <= 0) return Infinity;
    let s = n * Math.log(Math.PI * scale);
    for (let i = 0; i < n; i++) {
      const z = (data[i] - loc) / scale;
      s += Math.log1p(z * z);
    }
    return s;
  };
  const { x, fx } = fitNelderMead(nll, [loc0, Math.log(scale0)], 0.25, 1000, 1e-12);
  return { params: { loc: x[0], scale: Math.exp(x[1]) }, logLikelihood: -fx };
}

/** Fit a Logistic distribution `(loc, scale)` by maximum likelihood. */
export function fitLogistic(data: readonly number[]): ExtendedFitResult {
  assertAllFinite('logistic', data);
  const n = data.length;
  const loc0 = sampleMean(data);
  const v0 = sampleVar(data, loc0);
  if (!(v0 > 0)) {
    throw new RangeError('fitDistribution: logistic requires data with positive spread');
  }
  const scale0 = Math.sqrt((3 * v0) / (Math.PI * Math.PI));
  const nll = (u: readonly number[]): number => {
    const loc = u[0];
    const scale = Math.exp(u[1]);
    if (!Number.isFinite(scale) || scale <= 0) return Infinity;
    let s = n * Math.log(scale);
    for (let i = 0; i < n; i++) {
      const z = (data[i] - loc) / scale;
      const az = Math.abs(z);
      s += az + 2 * Math.log1p(Math.exp(-az));
    }
    return s;
  };
  const { x, fx } = fitNelderMead(nll, [loc0, Math.log(scale0)], 0.2, 1000, 1e-12);
  return { params: { loc: x[0], scale: Math.exp(x[1]) }, logLikelihood: -fx };
}

/** Fit a location-scale Student t distribution `(df, loc, scale)` by maximum likelihood. */
export function fitStudentT(data: readonly number[]): ExtendedFitResult {
  assertAllFinite('t', data);
  const n = data.length;
  const loc0 = sampleMedian(data);
  const v0 = sampleVar(data, sampleMean(data));
  if (!(v0 > 0)) {
    throw new RangeError('fitDistribution: t requires data with positive spread');
  }
  const scale0 = Math.sqrt(v0);
  const nll = (u: readonly number[]): number => {
    const df = Math.exp(u[0]);
    const loc = u[1];
    const scale = Math.exp(u[2]);
    if (!Number.isFinite(df) || !Number.isFinite(scale) || df > 1e6 || scale <= 0) return Infinity;
    const c =
      (_lgamma(0.5 * (df + 1)) as number) -
      (_lgamma(0.5 * df) as number) -
      0.5 * Math.log(df * Math.PI) -
      Math.log(scale);
    let ll = n * c;
    for (let i = 0; i < n; i++) {
      const z = (data[i] - loc) / scale;
      ll -= 0.5 * (df + 1) * Math.log1p((z * z) / df);
    }
    return -ll;
  };
  const { x, fx } = fitNelderMead(nll, [Math.log(5), loc0, Math.log(scale0)], 0.25, 1500, 1e-11);
  return {
    params: { df: Math.exp(x[0]), loc: x[1], scale: Math.exp(x[2]) },
    logLikelihood: -fx,
  };
}

/** Fit a shifted geometric distribution `(p)` on `{1, 2, ...}` by maximum likelihood. */
export function fitGeometric(data: readonly number[]): ExtendedFitResult {
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    const k = data[i];
    if (!Number.isInteger(k) || k < 1) {
      throw new RangeError('fitDistribution: geometric requires integer observations >= 1');
    }
    sum += k;
  }
  const p = data.length / sum;
  let ll = 0;
  for (let i = 0; i < data.length; i++) {
    const k = data[i];
    ll += p === 1 ? (k === 1 ? 0 : -Infinity) : Math.log(p) + (k - 1) * Math.log(1 - p);
  }
  return { params: { p }, logLikelihood: ll };
}

/** Fit a Bernoulli distribution `(p)` on `{0, 1}` by maximum likelihood. */
export function fitBernoulli(data: readonly number[]): ExtendedFitResult {
  let ones = 0;
  for (let i = 0; i < data.length; i++) {
    const x = data[i];
    if (x !== 0 && x !== 1) {
      throw new RangeError('fitDistribution: bernoulli requires binary observations (0 or 1)');
    }
    ones += x;
  }
  const n = data.length;
  const p = ones / n;
  const ll = ones === 0 || ones === n ? 0 : ones * Math.log(p) + (n - ones) * Math.log(1 - p);
  return { params: { p }, logLikelihood: ll };
}

/** Fit a Binomial distribution `(n, p)` by maximum likelihood. */
export function fitBinomial(data: readonly number[]): ExtendedFitResult {
  let maxK = 0;
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    const k = data[i];
    if (!Number.isInteger(k) || k < 0) {
      throw new RangeError('fitDistribution: binomial requires non-negative integer observations');
    }
    if (k > maxK) maxK = k;
    sum += k;
  }
  const trials = Math.max(1, maxK);
  const p = sum / (data.length * trials);
  let ll = 0;
  for (let i = 0; i < data.length; i++) {
    const k = data[i];
    const logBinom =
      (_lgamma(trials + 1) as number) -
      (_lgamma(k + 1) as number) -
      (_lgamma(trials - k + 1) as number);
    const termP = p === 0 ? (k === 0 ? 0 : -Infinity) : k * Math.log(p);
    const termQ = p === 1 ? (k === trials ? 0 : -Infinity) : (trials - k) * Math.log(1 - p);
    ll += logBinom + termP + termQ;
  }
  return { params: { n: trials, p }, logLikelihood: ll };
}

/** Fit an overdispersed negative binomial distribution `(r, p)` by maximum likelihood. */
export function fitNegBinomial(data: readonly number[]): ExtendedFitResult {
  const n = data.length;
  for (let i = 0; i < n; i++) {
    if (!Number.isInteger(data[i]) || data[i] < 0) {
      throw new RangeError('fitDistribution: nbinom requires non-negative integer observations');
    }
  }
  const mu = sampleMean(data);
  const v = sampleVar(data, mu);
  if (!(mu > 0 && v > mu)) {
    throw new RangeError(
      'fitDistribution: nbinom requires overdispersed positive counts (variance > mean > 0)'
    );
  }
  const r0 = (mu * mu) / (v - mu);
  const nll = (u: readonly number[]): number => {
    const r = Math.exp(u[0]);
    if (!Number.isFinite(r) || r > 1e7) return Infinity;
    const p = r / (r + mu);
    let ll = 0;
    const lgR = _lgamma(r) as number;
    const lp = Math.log(p);
    const lq = Math.log(1 - p);
    for (let i = 0; i < n; i++) {
      const k = data[i];
      ll += (_lgamma(k + r) as number) - (_lgamma(k + 1) as number) - lgR + r * lp + k * lq;
    }
    return -ll;
  };
  const { x, fx } = fitNelderMead(nll, [Math.log(r0)], 0.3, 600, 1e-11);
  const r = Math.exp(x[0]);
  const p = r / (r + mu);
  return { params: { r, p }, logLikelihood: -fx };
}

/** Fit a triangular distribution `(a, c, b)` by maximum likelihood. */
export function fitTriangular(data: readonly number[]): ExtendedFitResult {
  assertAllFinite('triangular', data);
  const sorted = data.slice().sort((a, b) => a - b);
  const n = sorted.length;
  const minX = sorted[0];
  const maxX = sorted[n - 1];
  if (!(maxX > minX)) {
    throw new RangeError('fitDistribution: triangular requires data with positive spread');
  }
  const span = maxX - minX;
  // Slightly pad [a, b] outside [minX, maxX] so boundary log-density stays finite during optimization.
  const pad = span / (n + 1);
  const a0 = minX - pad;
  const b0 = maxX + pad;
  const c0 = Math.min(b0 - 1e-9, Math.max(a0 + 1e-9, sampleMedian(sorted)));
  const nll = (u: readonly number[]): number => {
    const a = minX - Math.exp(u[0]);
    const b = maxX + Math.exp(u[1]);
    const frac = 1 / (1 + Math.exp(-u[2]));
    const c = a + frac * (b - a);
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c) || !(a < c && c < b)) {
      return Infinity;
    }
    const dist = triangularDist(a, c, b);
    const ll = dist.logLikelihood(data);
    return Number.isFinite(ll) ? -ll : Infinity;
  };
  const frac0 = (c0 - a0) / (b0 - a0);
  const { x, fx } = fitNelderMead(
    nll,
    [Math.log(pad), Math.log(pad), Math.log(frac0 / (1 - frac0))],
    0.3,
    800,
    1e-10
  );
  const a = minX - Math.exp(x[0]);
  const b = maxX + Math.exp(x[1]);
  const c = a + (1 / (1 + Math.exp(-x[2]))) * (b - a);
  return { params: { a, c, b }, logLikelihood: -fx };
}

/** Read exact and right-censored observations for an extreme value fit. */
function extremeSample(data: readonly number[] | CensoredData): FitData {
  if (data instanceof CensoredData && data.left.length + data.interval.length > 0) {
    throw new Error('fitDistribution: extreme value fits take only right-censored data');
  }
  const [exact, right] =
    data instanceof CensoredData ? [data.uncensored, data.right] : [data, [] as number[]];
  const x = [...exact, ...right];
  assertAllFinite('extreme value', x);
  const events = exact.length;
  if (events === 0) throw new RangeError('fitDistribution: every observation is censored');
  return {
    x,
    censored: x.map((_, i) => i >= events),
    freq: x.map(() => 1),
    n: x.length,
    events,
    isComplete: events === x.length,
  };
}

/** Maximum likelihood estimates with exact derivatives. */
function fitForm(
  name: string,
  parameters: readonly string[],
  form: LikelihoodForm,
  sample: FitData,
  start: readonly number[]
): ExtendedFitResult {
  const scales = parameters.map((p) => (p === 'sigma' ? 'log' : 'real'));
  const values = solveLikelihood((p) => form(sample, p), start, scales);
  if (!values) {
    throw new RangeError(`fitDistribution: the ${name} likelihood has no maximum for these data`);
  }
  return {
    params: Object.fromEntries(parameters.map((p, i) => [p, values[i]])),
    logLikelihood: -evaluateObjective((p) => form(sample, p), values).v,
  };
}

/** Generalized extreme value MLE (`k`, `sigma`, `mu`). */
export function fitGeneralizedExtremeValue(
  data: readonly number[] | CensoredData
): ExtendedFitResult {
  const sample = extremeSample(data);
  const form = FAMILY_LIKELIHOODS.GeneralizedExtremeValue;
  const start = generalizedExtremeValueStart(sample);
  return fitForm('gev', ['k', 'sigma', 'mu'], form, sample, start);
}

/** Generalized Pareto MLE with the threshold 0 (`k`, `sigma`). */
export function fitGeneralizedPareto(data: readonly number[] | CensoredData): ExtendedFitResult {
  const sample = extremeSample(data);
  if (sample.x.some((v) => v < 0)) {
    throw new Error('fitDistribution: gpd requires all data >= 0');
  }
  const form: LikelihoodForm = (d, [k, sigma]) =>
    FAMILY_LIKELIHOODS.GeneralizedPareto(d, [k, sigma, constantJet(0, 2)]);
  const [k, sigma] = generalizedParetoStart(sample, 0);
  return fitForm('gpd', ['k', 'sigma'], form, sample, [k, sigma]);
}

/** MLE of the extreme value law of minima (`mu`, `sigma`). */
export function fitExtremeValue(data: readonly number[] | CensoredData): ExtendedFitResult {
  const sample = extremeSample(data);
  const start = extremeValueStart(sample, (x) => x);
  return fitForm('extremeValue', ['mu', 'sigma'], FAMILY_LIKELIHOODS.ExtremeValue, sample, start);
}

/** Compute the censored-data negative log-likelihood for any univariate {@link Distribution}. */
function censoredNll(dist: Distribution, censored: CensoredData): number {
  let ll = 0;
  for (let i = 0; i < censored.uncensored.length; i++) {
    const v = dist.logpdf(censored.uncensored[i]);
    if (!Number.isFinite(v)) return Infinity;
    ll += v;
  }
  for (let i = 0; i < censored.right.length; i++) {
    const v = dist.logsf(censored.right[i]);
    if (!Number.isFinite(v)) return Infinity;
    ll += v;
  }
  for (let i = 0; i < censored.left.length; i++) {
    const v = dist.logcdf(censored.left[i]);
    if (!Number.isFinite(v)) return Infinity;
    ll += v;
  }
  for (let i = 0; i < censored.interval.length; i++) {
    const [lo, hi] = censored.interval[i];
    const logFLo = dist.logcdf(lo);
    const logFHi = dist.logcdf(hi);
    const v = logFHi > logFLo ? logFHi + log1mexp(logFHi - logFLo) : -Infinity;
    if (!Number.isFinite(v)) return Infinity;
    ll += v;
  }
  return -ll;
}

/** Fit a continuous distribution by MLE to a {@link CensoredData} dataset. */
export function fitCensoredDistribution(name: string, censored: CensoredData): ExtendedFitResult {
  if (censored.length === 0) {
    throw new RangeError('fitDistribution: CensoredData must be non-empty');
  }
  // Build representative numeric anchors from uncensored, right, left, and interval midpoints.
  const anchors: number[] = [];
  for (let i = 0; i < censored.uncensored.length; i++) anchors.push(censored.uncensored[i]);
  for (let i = 0; i < censored.right.length; i++) anchors.push(censored.right[i]);
  for (let i = 0; i < censored.left.length; i++) anchors.push(censored.left[i]);
  for (let i = 0; i < censored.interval.length; i++) {
    anchors.push(0.5 * (censored.interval[i][0] + censored.interval[i][1]));
  }
  const mu0 = sampleMean(anchors);
  const sd0 = Math.max(1e-3, Math.sqrt(sampleVar(anchors, mu0)));

  switch (name) {
    case 'normal': {
      const { x, fx } = fitNelderMead(
        (u) => censoredNll(normalDist(u[0], Math.exp(u[1])), censored),
        [mu0, Math.log(sd0)],
        0.25,
        1200,
        1e-11
      );
      return { params: { mean: x[0], std: Math.exp(x[1]) }, logLikelihood: -fx };
    }
    case 'exponential': {
      // Closed-form exact MLE when only uncensored + right-censored observations exist.
      if (
        censored.left.length === 0 &&
        censored.interval.length === 0 &&
        censored.uncensored.length > 0
      ) {
        let totalTime = 0;
        for (let i = 0; i < censored.uncensored.length; i++) totalTime += censored.uncensored[i];
        for (let i = 0; i < censored.right.length; i++) totalTime += censored.right[i];
        const lambda = censored.uncensored.length / totalTime;
        return {
          params: { lambda },
          logLikelihood: -censoredNll(exponentialDist(lambda), censored),
        };
      }
      const rate0 = 1 / Math.max(1e-3, mu0);
      const { x, fx } = fitNelderMead(
        (u) => censoredNll(exponentialDist(Math.exp(u[0])), censored),
        [Math.log(rate0)],
        0.3,
        800,
        1e-11
      );
      return { params: { lambda: Math.exp(x[0]) }, logLikelihood: -fx };
    }
    case 'weibull': {
      const scale0 = Math.max(1e-3, mu0);
      const { x, fx } = fitNelderMead(
        (u) => censoredNll(weibullDist(Math.exp(u[0]), Math.exp(u[1])), censored),
        [0, Math.log(scale0)],
        0.25,
        1200,
        1e-11
      );
      return { params: { k: Math.exp(x[0]), lambda: Math.exp(x[1]) }, logLikelihood: -fx };
    }
    case 'lognormal': {
      const pos = anchors.filter((v) => v > 0);
      const logMu0 = pos.length > 0 ? sampleMean(pos.map(Math.log)) : 0;
      const logSd0 =
        pos.length > 1 ? Math.max(0.1, Math.sqrt(sampleVar(pos.map(Math.log), logMu0))) : 1;
      const { x, fx } = fitNelderMead(
        (u) => censoredNll(logNormalDist(u[0], Math.exp(u[1])), censored),
        [logMu0, Math.log(logSd0)],
        0.25,
        1200,
        1e-11
      );
      return { params: { mu: x[0], sigma: Math.exp(x[1]) }, logLikelihood: -fx };
    }
    case 'gamma': {
      const shape0 = Math.max(0.5, (mu0 * mu0) / (sd0 * sd0));
      const scale0 = Math.max(1e-3, (sd0 * sd0) / Math.max(1e-3, mu0));
      const { x, fx } = fitNelderMead(
        (u) => censoredNll(gammaDist(Math.exp(u[0]), { scale: Math.exp(u[1]) }), censored),
        [Math.log(shape0), Math.log(scale0)],
        0.25,
        1200,
        1e-11
      );
      return {
        params: { shape: Math.exp(x[0]), scale: Math.exp(x[1]), rate: Math.exp(-x[1]) },
        logLikelihood: -fx,
      };
    }
    case 'rayleigh': {
      const sigma0 = Math.max(1e-3, mu0 / Math.sqrt(Math.PI / 2));
      const { x, fx } = fitNelderMead(
        (u) => censoredNll(rayleighDist(Math.exp(u[0])), censored),
        [Math.log(sigma0)],
        0.25,
        800,
        1e-11
      );
      return { params: { sigma: Math.exp(x[0]) }, logLikelihood: -fx };
    }
    case 'gumbel': {
      const beta0 = Math.max(1e-3, (Math.sqrt(6) * sd0) / Math.PI);
      const { x, fx } = fitNelderMead(
        (u) => censoredNll(gumbelDist(u[0], Math.exp(u[1])), censored),
        [mu0 - 0.5772 * beta0, Math.log(beta0)],
        0.25,
        1200,
        1e-11
      );
      return { params: { mu: x[0], beta: Math.exp(x[1]) }, logLikelihood: -fx };
    }
    case 'uniform': {
      const minA = Math.min(...anchors);
      const maxA = Math.max(...anchors);
      const pad = Math.max(1e-3, (maxA - minA) * 0.1);
      const { x, fx } = fitNelderMead(
        (u) => censoredNll(uniformDist(minA - Math.exp(u[0]), maxA + Math.exp(u[1])), censored),
        [Math.log(pad), Math.log(pad)],
        0.3,
        800,
        1e-10
      );
      return { params: { a: minA - Math.exp(x[0]), b: maxA + Math.exp(x[1]) }, logLikelihood: -fx };
    }
    case 't': {
      const { x, fx } = fitNelderMead(
        (u) => censoredNll(tDist(Math.exp(u[0])).withLocScale(u[1], Math.exp(u[2])), censored),
        [Math.log(5), mu0, Math.log(sd0)],
        0.25,
        1500,
        1e-10
      );
      return {
        params: { df: Math.exp(x[0]), loc: x[1], scale: Math.exp(x[2]) },
        logLikelihood: -fx,
      };
    }
    case 'gev':
      return fitGeneralizedExtremeValue(censored);
    case 'gpd':
      return fitGeneralizedPareto(censored);
    case 'extremeValue':
      return fitExtremeValue(censored);
    default:
      throw new Error(`fitDistribution: censored MLE is not supported for '${name}'`);
  }
}
