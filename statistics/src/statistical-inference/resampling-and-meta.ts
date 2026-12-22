/**
 * Meta-analysis, multiple comparisons vs control, Monte Carlo / GoF resampling,
 * simulation power analysis, survival log-rank test, and assumption diagnostics
 * (#1686 STAT-5):
 *
 * - {@link combinePvalues}: combine independent p-values (`scipy.stats.combine_pvalues`)
 * - {@link dunnett}: Dunnett's multiple comparisons against a control (`scipy.stats.dunnett`)
 * - {@link monteCarloTest}: Monte Carlo hypothesis test (`scipy.stats.monte_carlo_test`)
 * - {@link goodnessOfFit}: parametric bootstrap goodness-of-fit test (`scipy.stats.goodness_of_fit`)
 * - {@link statisticalPower}: simulation-based statistical power (`scipy.stats.power`)
 * - {@link logRankTest}: multi-group survival log-rank test (`Mathematica: LogRankTest`)
 * - {@link varianceEquivalenceTest}: unified variance-equivalence test (`Mathematica: VarianceEquivalenceTest`)
 * - {@link verifyTestAssumptions}: test assumption diagnostics (`Mathematica: VerifyTestAssumptions`)
 */
import { mulberry32 as _makeMulberry32 } from '@danielsimonjr/mathts-core';
import { _lgamma, erfcScalar } from '@danielsimonjr/mathts-core/special';
import { pinv } from '@danielsimonjr/mathts-matrix';
import { hasNaN, numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import {
  chiSquaredCDF,
  chiSquaredSF,
  normalQuantile,
  studentTQuantile,
} from '../distribution-functions/cdf-quantile.js';
import {
  _assertAllowedOptionKeys,
  _assertAlternative,
  _mean,
  _tPValueAlt,
  _variance,
  _zPValue,
  type TestAlternative,
} from '../tests-of-significance/shared.js';
import { andersonDarlingTest, skewtest } from '../tests-of-significance/normality.js';
import {
  bartlettTest,
  brownForsytheTest,
  leveneTest,
  type VarianceTestResult,
} from '../tests-of-significance/variance-homogeneity.js';
import { fTest, jarqueBera } from './hypothesis-tests.js';
import { conoverTest, fligner } from './nonparametric-location-scale.js';
import { cramerVonMises } from './edf-and-gof-tests.js';

type Vec = readonly number[] | Float64Array;

// =============================================================================
// 1. combinePvalues (scipy.stats.combine_pvalues)
// =============================================================================

/** Method for {@link combinePvalues}. */
export type CombinePvaluesMethod =
  'fisher' | 'pearson' | 'tippett' | 'stouffer' | 'mudholkar_george';

/** Options for {@link combinePvalues}. */
export interface CombinePvaluesOptions {
  /** Combination method (default `'fisher'`). */
  method?: CombinePvaluesMethod;
  /** Optional positive weights (used by `'stouffer'`). */
  weights?: Vec;
}

const COMBINE_P_ALLOWED_KEYS = new Set(['method', 'weights']);

/**
 * Combine independent p-values testing the same null hypothesis (`scipy.stats.combine_pvalues`).
 *
 * Supports `'fisher'` (default), `'pearson'`, `'tippett'`, `'stouffer'` (with optional `weights`),
 * and `'mudholkar_george'`.
 */
export function combinePvalues(
  pvalues: Vec | VectorMatrix,
  opts?: CombinePvaluesOptions
): { statistic: number; pValue: number } {
  _assertAllowedOptionKeys('combinePvalues', opts, COMBINE_P_ALLOWED_KEYS);
  const methodRaw: unknown = opts?.method;
  let method: CombinePvaluesMethod = 'fisher';
  if (methodRaw !== undefined) {
    if (
      methodRaw !== 'fisher' &&
      methodRaw !== 'pearson' &&
      methodRaw !== 'tippett' &&
      methodRaw !== 'stouffer' &&
      methodRaw !== 'mudholkar_george'
    ) {
      throw new TypeError(
        `combinePvalues: invalid method ${JSON.stringify(methodRaw)}; expected 'fisher', 'pearson', 'tippett', 'stouffer', or 'mudholkar_george'`
      );
    }
    method = methodRaw;
  }

  const ps = numberVector('combinePvalues', pvalues);
  const n = ps.length;
  if (n === 0) throw new RangeError('combinePvalues: pvalues must be non-empty');
  if (hasNaN(ps)) return { statistic: NaN, pValue: NaN };
  for (const p of ps) {
    if (p < 0 || p > 1) {
      throw new RangeError('combinePvalues: every p-value must lie in [0, 1]');
    }
  }

  if (method === 'fisher') {
    let stat = 0;
    for (let i = 0; i < n; i++) stat += -2 * Math.log(ps[i]);
    return { statistic: stat, pValue: chiSquaredSF(stat, 2 * n) };
  }

  if (method === 'pearson') {
    let stat = 0;
    for (let i = 0; i < n; i++) stat += 2 * Math.log1p(-ps[i]);
    return { statistic: stat, pValue: chiSquaredCDF(-stat, 2 * n) };
  }

  if (method === 'tippett') {
    let minP = ps[0];
    for (let i = 1; i < n; i++) if (ps[i] < minP) minP = ps[i];
    // Beta(1, n) CDF at minP = 1 - (1 - minP)^n
    const pValue = -Math.expm1(n * Math.log1p(-minP));
    return { statistic: minP, pValue: Math.max(0, Math.min(1, pValue)) };
  }

  if (method === 'mudholkar_george') {
    let stat = 0;
    for (let i = 0; i < n; i++) stat += -Math.log(ps[i]) + Math.log1p(-ps[i]);
    const nu = 5 * n + 4;
    const normFactor = Math.sqrt(3 / n) / Math.PI;
    const approxFactor = Math.sqrt(nu / (nu - 2));
    const tStat = stat * normFactor * approxFactor;
    return { statistic: stat, pValue: _tPValueAlt(tStat, nu, 'greater') };
  }

  // 'stouffer'
  let weights: number[];
  if (opts?.weights !== undefined) {
    weights = numberVector('combinePvalues', opts.weights);
    if (weights.length !== n) {
      throw new RangeError('combinePvalues: weights must have the same length as pvalues');
    }
  } else {
    weights = new Array<number>(n).fill(1);
  }
  let num = 0;
  let wNormSq = 0;
  for (let i = 0; i < n; i++) {
    // norm.isf(p) = -normalQuantile(p) = normalQuantile(1 - p)
    const zi = -normalQuantile(ps[i]);
    num += weights[i] * zi;
    wNormSq += weights[i] * weights[i];
  }
  const stat = num / Math.sqrt(wNormSq);
  return { statistic: stat, pValue: _zPValue(stat, 'greater') };
}

// =============================================================================
// 2. dunnett (scipy.stats.dunnett) — exact rank-1 multivariate-t quadrature
// =============================================================================

/** Options for {@link dunnett}. */
export interface DunnettOptions {
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
}

/** Result of {@link dunnett}. */
export interface DunnettResult {
  /** Dunnett t-statistics for each treatment group vs control. */
  statistic: number[];
  /** Family-wise adjusted p-values from the equicorrelated multivariate-t distribution. */
  pValue: number[];
  /** Degrees of freedom `N - (k + 1)`. */
  df: number;
  /** Simultaneous confidence intervals for `mean(treatment_i) - mean(control)`. */
  confidenceInterval: (confidenceLevel?: number) => { low: number[]; high: number[] };
}

const DUNNETT_ALLOWED_KEYS = new Set(['alternative']);

/**
 * Compute exact Dunnett multivariate-t probability `P(max_i |T_i| <= c)` (two-sided) or
 * `P(max_i T_i <= c)` (one-sided) where `corr(T_i, T_j) = lambda_i * lambda_j`
 * (`lambda_i = sqrt(n_i / (n_i + n_0))`) and `df = nu`.
 *
 * Uses exact product-correlation conditioning on a single standard normal `z` and
 * chi-scale variable `s = sqrt(chi2_nu / nu)` integrated via deterministic composite
 * Gauss–Legendre quadrature (accurate to ~1e-9, no Monte Carlo variance!).
 */
const GL8_X = [
  -0.9602898564975363, -0.7966664774136267, -0.525532409916329, -0.1834346424956498,
  0.1834346424956498, 0.525532409916329, 0.7966664774136267, 0.9602898564975363,
];
const GL8_W = [
  0.10122853629037626, 0.22238103445337448, 0.3137066458778873, 0.362683783378362,
  0.362683783378362, 0.3137066458778873, 0.22238103445337448, 0.10122853629037626,
];

function _buildGlGrid(
  a: number,
  b: number,
  panels: number
): { nodes: Float64Array; weights: Float64Array } {
  const n = panels * 8;
  const nodes = new Float64Array(n);
  const weights = new Float64Array(n);
  const h = (b - a) / panels;
  const half = 0.5 * h;
  let idx = 0;
  for (let p = 0; p < panels; p++) {
    const mid = a + (p + 0.5) * h;
    for (let k = 0; k < 8; k++) {
      nodes[idx] = mid + half * GL8_X[k];
      weights[idx] = half * GL8_W[k];
      idx++;
    }
  }
  return { nodes, weights };
}

function _makeDunnettEvaluator(
  lambdas: readonly number[],
  df: number
): (c: number, twoSided: boolean) => number {
  const k = lambdas.length;
  const invSqrt1mL2 = Float64Array.from(lambdas, (l) => 1 / Math.sqrt(1 - l * l));
  const invSqrt2Pi = 1 / Math.sqrt(2 * Math.PI);
  const invSqrt2 = Math.SQRT1_2;

  // Precompute z grid on [-7.5, 7.5] (48 GL nodes; tail mass < 1e-13) with normal pdf baked into weights.
  const zGrid = _buildGlGrid(-7.5, 7.5, 6);
  const nz = zGrid.nodes.length;
  const wz = new Float64Array(nz);
  // Precompute shifted lambda * z / sqrt(1 - lambda^2) for every (i, jz).
  const lzScaled = new Float64Array(k * nz);
  for (let j = 0; j < nz; j++) {
    const z = zGrid.nodes[j];
    wz[j] = zGrid.weights[j] * invSqrt2Pi * Math.exp(-0.5 * z * z);
    for (let i = 0; i < k; i++) {
      lzScaled[i * nz + j] = lambdas[i] * z * invSqrt1mL2[i];
    }
  }

  // Precompute s grid for chi-scale s = sqrt(chi2_df / df) with density baked into weights.
  let sNodes: Float64Array;
  let ws: Float64Array;
  if (!Number.isFinite(df)) {
    sNodes = new Float64Array([1]);
    ws = new Float64Array([1]);
  } else {
    const halfDf = 0.5 * df;
    const logConst = Math.LN2 + halfDf * Math.log(halfDf) - _lgamma(halfDf);
    const sdS = 1 / Math.sqrt(2 * df);
    const sLo = Math.max(1e-7, 1 - 7.5 * sdS);
    const sHi = 1 + 8.5 * sdS;
    const sGrid = _buildGlGrid(sLo, sHi, 6);
    const ns = sGrid.nodes.length;
    sNodes = sGrid.nodes;
    ws = new Float64Array(ns);
    for (let js = 0; js < ns; js++) {
      const s = sNodes[js];
      const lp = logConst + (df - 1) * Math.log(s) - halfDf * s * s;
      ws[js] = lp < -740 ? 0 : sGrid.weights[js] * Math.exp(lp);
    }
  }

  const ns = sNodes.length;
  return (c: number, twoSided: boolean): number => {
    if (twoSided && c <= 0) return 0;
    if (!Number.isFinite(c)) return c > 0 ? 1 : 0;
    let total = 0;
    for (let js = 0; js < ns; js++) {
      const wjs = ws[js];
      if (wjs === 0) continue;
      const cs = c * sNodes[js];
      let inner = 0;
      for (let jz = 0; jz < nz; jz++) {
        let prod = 1;
        if (twoSided) {
          for (let i = 0; i < k; i++) {
            const a = cs * invSqrt1mL2[i];
            const b = lzScaled[i * nz + jz];
            const p = 0.5 * (erfcScalar(-(a - b) * invSqrt2) - erfcScalar((a + b) * invSqrt2));
            if (p <= 0) {
              prod = 0;
              break;
            }
            prod *= p;
          }
        } else {
          for (let i = 0; i < k; i++) {
            const hi = cs * invSqrt1mL2[i] - lzScaled[i * nz + jz];
            prod *= 0.5 * erfcScalar(-hi * invSqrt2);
          }
        }
        inner += wz[jz] * prod;
      }
      total += wjs * inner;
    }
    return Math.max(0, Math.min(1, total));
  };
}

/**
 * Dunnett's multiple comparison test of `k >= 1` treatment groups against a single
 * control group (`scipy.stats.dunnett`).
 *
 * Uses pooled within-group MSE and exact deterministic quadrature for the rank-1
 * equicorrelated multivariate-t distribution.
 */
export function dunnett(
  samplesInput: NativeMatrixInput<readonly Vec[]>,
  controlInput: Vec | VectorMatrix,
  opts?: DunnettOptions
): DunnettResult {
  _assertAllowedOptionKeys('dunnett', opts, DUNNETT_ALLOWED_KEYS);
  const alternative = _assertAlternative('dunnett', opts?.alternative);

  const treatments = nativeMatrixRows(samplesInput).map((s) => numberVector('dunnett', s));
  const control = numberVector('dunnett', controlInput);
  const k = treatments.length;
  if (k < 1) throw new RangeError('dunnett: need at least 1 treatment sample');
  const n0 = control.length;
  if (n0 < 2) throw new RangeError('dunnett: control sample must have at least 2 observations');

  let totalN = n0;
  for (const t of treatments) {
    if (t.length < 2) {
      throw new RangeError('dunnett: every treatment sample must have at least 2 observations');
    }
    totalN += t.length;
  }

  const df = totalN - (k + 1);
  if (hasNaN(control) || treatments.some((t) => hasNaN(t))) {
    const nans = new Array<number>(k).fill(NaN);
    return {
      statistic: nans,
      pValue: nans.slice(),
      df,
      confidenceInterval: () => ({ low: nans.slice(), high: nans.slice() }),
    };
  }

  const m0 = _mean(control);
  let sse = _variance(control, 1) * (n0 - 1);
  const means = new Array<number>(k);
  const ns = new Array<number>(k);
  for (let i = 0; i < k; i++) {
    const ti = treatments[i];
    ns[i] = ti.length;
    means[i] = _mean(ti);
    sse += _variance(ti, 1) * (ti.length - 1);
  }
  const mse = sse / df;
  const sp = Math.sqrt(mse);

  const se = ns.map((ni) => sp * Math.sqrt(1 / ni + 1 / n0));
  const statistic = means.map((mi, i) => (mi - m0) / se[i]);
  const lambdas = ns.map((ni) => Math.sqrt(ni / (ni + n0)));
  const evalCdf = _makeDunnettEvaluator(lambdas, df);

  const pValue = statistic.map((tVal) => {
    if (alternative === 'two-sided') {
      return Math.max(0, Math.min(1, 1 - evalCdf(Math.abs(tVal), true)));
    }
    if (alternative === 'greater') {
      return Math.max(0, Math.min(1, 1 - evalCdf(tVal, false)));
    }
    // 'less': P(min_i T_i <= tVal) = 1 - P(max_i (-T_i) <= -tVal)
    return Math.max(0, Math.min(1, 1 - evalCdf(-tVal, false)));
  });

  const confidenceInterval = (confidenceLevel = 0.95): { low: number[]; high: number[] } => {
    if (typeof confidenceLevel !== 'number' || !(confidenceLevel > 0 && confidenceLevel < 1)) {
      throw new RangeError('dunnett.confidenceInterval: confidenceLevel must be in (0, 1)');
    }
    const twoSided = alternative === 'two-sided';
    // Invert evalCdf(c, twoSided) = confidenceLevel via safeguarded secant-bisection.
    let lo = 0;
    let fLo = evalCdf(lo, twoSided) - confidenceLevel;
    let hi = Math.max(1.5, studentTQuantile(1 - (1 - confidenceLevel) / (2 * k), df) * 1.15);
    let fHi = evalCdf(hi, twoSided) - confidenceLevel;
    while (fHi < 0 && hi < 1e4) {
      lo = hi;
      fLo = fHi;
      hi *= 1.5;
      fHi = evalCdf(hi, twoSided) - confidenceLevel;
    }
    for (let it = 0; it < 40; it++) {
      if (hi - lo <= 1e-10 * (1 + hi)) break;
      let next = 0.5 * (lo + hi);
      if (fHi !== fLo) {
        const sec = lo - (fLo * (hi - lo)) / (fHi - fLo);
        if (sec > lo + 0.05 * (hi - lo) && sec < hi - 0.05 * (hi - lo)) next = sec;
      }
      const fNext = evalCdf(next, twoSided) - confidenceLevel;
      if (Math.abs(fNext) <= 1e-11) {
        lo = next;
        hi = next;
        break;
      }
      if (fNext < 0) {
        lo = next;
        fLo = fNext;
      } else {
        hi = next;
        fHi = fNext;
      }
    }
    const crit = 0.5 * (lo + hi);
    const diffs = means.map((mi) => mi - m0);
    if (alternative === 'two-sided') {
      return {
        low: diffs.map((d, i) => d - crit * se[i]),
        high: diffs.map((d, i) => d + crit * se[i]),
      };
    }
    if (alternative === 'greater') {
      return {
        low: diffs.map((d, i) => d - crit * se[i]),
        high: diffs.map(() => Infinity),
      };
    }
    return {
      low: diffs.map(() => -Infinity),
      high: diffs.map((d, i) => d + crit * se[i]),
    };
  };

  return { statistic, pValue, df, confidenceInterval };
}

// =============================================================================
// 3. monteCarloTest (scipy.stats.monte_carlo_test)
// =============================================================================

/** Options for {@link monteCarloTest}. */
export interface MonteCarloTestOptions {
  /** Number of Monte Carlo null draws (default `9999`, matching SciPy). */
  resamples?: number;
  /** Alternative hypothesis: `'two-sided'` (default), `'less'`, or `'greater'`. */
  alternative?: TestAlternative;
  /** Deterministic PRNG seed. */
  seed?: number;
}

/** Result of {@link monteCarloTest}. */
export interface MonteCarloTestResult {
  statistic: number;
  pValue: number;
  nullDistribution: Float64Array;
}

const MC_TEST_ALLOWED_KEYS = new Set(['resamples', 'alternative', 'seed']);

/**
 * Perform a one-sample Monte Carlo hypothesis test (`scipy.stats.monte_carlo_test`).
 *
 * Evaluates `statistic(data)`, draws `resamples` null samples of size `data.length` from
 * `rvs(n, rng)`, and computes the empirical Monte Carlo p-value with the `(count + 1) / (B + 1)`
 * adjustment matching SciPy.
 */
export function monteCarloTest(
  dataInput: Vec | VectorMatrix,
  rvs: (n: number, rng: () => number) => number[],
  statistic: (sample: number[]) => number,
  opts?: MonteCarloTestOptions
): MonteCarloTestResult {
  _assertAllowedOptionKeys('monteCarloTest', opts, MC_TEST_ALLOWED_KEYS);
  const alternative = _assertAlternative('monteCarloTest', opts?.alternative);
  if (typeof rvs !== 'function') {
    throw new TypeError('monteCarloTest: rvs must be a sampling function (n, rng) => number[]');
  }
  if (typeof statistic !== 'function') {
    throw new TypeError('monteCarloTest: statistic must be a function');
  }
  const B = opts?.resamples ?? 9999;
  if (typeof B !== 'number' || !Number.isInteger(B) || B < 1) {
    throw new RangeError('monteCarloTest: resamples must be a positive integer');
  }
  const rng = opts?.seed !== undefined ? _makeMulberry32(opts.seed) : Math.random;

  const data = numberVector('monteCarloTest', dataInput);
  const n = data.length;
  if (n < 1) throw new RangeError('monteCarloTest: data must be non-empty');
  if (hasNaN(data)) {
    return { statistic: NaN, pValue: NaN, nullDistribution: new Float64Array(B).fill(NaN) };
  }

  const obs = statistic(data);
  const nullDist = new Float64Array(B);
  const tol = 1e-12 * Math.max(1, Math.abs(obs));
  let countGe = 1;
  let countLe = 1;

  for (let b = 0; b < B; b++) {
    const sample = rvs(n, rng);
    const val = statistic(sample);
    nullDist[b] = val;
    if (val >= obs - tol) countGe++;
    if (val <= obs + tol) countLe++;
  }

  let pValue: number;
  if (alternative === 'greater') pValue = countGe / (B + 1);
  else if (alternative === 'less') pValue = countLe / (B + 1);
  else pValue = Math.min(1, (2 * Math.min(countGe, countLe)) / (B + 1));

  return { statistic: obs, pValue, nullDistribution: nullDist };
}

// =============================================================================
// 4. goodnessOfFit (scipy.stats.goodness_of_fit)
// =============================================================================

/** Built-in distribution families supported by {@link goodnessOfFit}. */
export type GoodnessOfFitDistName = 'norm' | 'expon' | 'uniform' | 'logistic' | 'laplace';

/** Custom distribution specification for {@link goodnessOfFit}. */
export interface GoodnessOfFitCustomDist {
  cdf: (x: number, params: readonly number[]) => number;
  sample: (n: number, params: readonly number[], rng: () => number) => number[];
  fit?: (data: readonly number[]) => number[];
}

/** Goodness-of-fit test statistic name. */
export type GoodnessOfFitStatistic = 'ad' | 'ks' | 'cvm' | 'filliben';

/** Options for {@link goodnessOfFit}. */
export interface GoodnessOfFitOptions {
  /** GoF statistic: `'ad'` (default), `'ks'`, `'cvm'`, or `'filliben'`. */
  statistic?: GoodnessOfFitStatistic;
  /** Fixed known parameter vector (when provided, parameters are not re-estimated). */
  knownParams?: readonly number[];
  /** Number of Monte Carlo null replicates (default `999`). */
  resamples?: number;
  /** Deterministic PRNG seed. */
  seed?: number;
}

/** Result of {@link goodnessOfFit}. */
export interface GoodnessOfFitResult {
  statistic: number;
  pValue: number;
  params: number[];
  nullDistribution: Float64Array;
}

const GOF_ALLOWED_KEYS = new Set(['statistic', 'knownParams', 'resamples', 'seed']);

function _boxMullerSample(n: number, rng: () => number): number[] {
  const out = new Array<number>(n);
  for (let i = 0; i < n; i += 2) {
    const u1 = Math.max(1e-15, rng());
    const u2 = rng();
    const r = Math.sqrt(-2 * Math.log(u1));
    const theta = 2 * Math.PI * u2;
    out[i] = r * Math.cos(theta);
    if (i + 1 < n) out[i + 1] = r * Math.sin(theta);
  }
  return out;
}

function _builtinGofDist(name: GoodnessOfFitDistName): GoodnessOfFitCustomDist {
  if (name === 'norm') {
    return {
      cdf: (x, [mu, sd]) => 0.5 * erfcScalar(-(x - mu) / (sd * Math.SQRT2)),
      sample: (n, [mu, sd], rng) => _boxMullerSample(n, rng).map((z) => mu + sd * z),
      fit: (data) => {
        const mu = _mean(data.slice());
        const sd = Math.sqrt(_variance(data.slice(), 0));
        return [mu, sd > 0 ? sd : 1];
      },
    };
  }
  if (name === 'expon') {
    return {
      cdf: (x, [loc, scale]) => (x <= loc ? 0 : -Math.expm1(-(x - loc) / scale)),
      sample: (n, [loc, scale], rng) =>
        Array.from({ length: n }, () => loc - scale * Math.log(Math.max(1e-15, 1 - rng()))),
      fit: (data) => {
        let mn = data[0];
        let sum = 0;
        for (const v of data) {
          if (v < mn) mn = v;
          sum += v;
        }
        const scale = sum / data.length - mn;
        return [mn, scale > 0 ? scale : 1];
      },
    };
  }
  if (name === 'uniform') {
    return {
      cdf: (x, [loc, scale]) => (x <= loc ? 0 : x >= loc + scale ? 1 : (x - loc) / scale),
      sample: (n, [loc, scale], rng) => Array.from({ length: n }, () => loc + scale * rng()),
      fit: (data) => {
        let mn = data[0];
        let mx = data[0];
        for (const v of data) {
          if (v < mn) mn = v;
          if (v > mx) mx = v;
        }
        return [mn, mx > mn ? mx - mn : 1];
      },
    };
  }
  if (name === 'logistic') {
    return {
      cdf: (x, [mu, s]) => 1 / (1 + Math.exp(-(x - mu) / s)),
      sample: (n, [mu, s], rng) =>
        Array.from({ length: n }, () => {
          const u = Math.max(1e-15, Math.min(1 - 1e-15, rng()));
          return mu + s * Math.log(u / (1 - u));
        }),
      fit: (data) => {
        const mu = _mean(data.slice());
        const s = (Math.sqrt(_variance(data.slice(), 0)) * Math.sqrt(3)) / Math.PI;
        return [mu, s > 0 ? s : 1];
      },
    };
  }
  // 'laplace'
  return {
    cdf: (x, [mu, b]) =>
      x < mu ? 0.5 * Math.exp((x - mu) / b) : 1 - 0.5 * Math.exp(-(x - mu) / b),
    sample: (n, [mu, b], rng) =>
      Array.from({ length: n }, () => {
        const u = rng() - 0.5;
        return mu - b * Math.sign(u) * Math.log1p(-2 * Math.abs(u));
      }),
    fit: (data) => {
      const s = data.slice().sort((a, b) => a - b);
      const m = s.length >> 1;
      const med = s.length % 2 === 1 ? s[m] : 0.5 * (s[m - 1] + s[m]);
      let mad = 0;
      for (const v of data) mad += Math.abs(v - med);
      const b = mad / data.length;
      return [med, b > 0 ? b : 1];
    },
  };
}

function _computeGofStat(
  data: readonly number[],
  cdf: (x: number) => number,
  kind: GoodnessOfFitStatistic
): number {
  const n = data.length;
  const sorted = data.slice().sort((a, b) => a - b);
  if (kind === 'cvm') return cramerVonMises(sorted, cdf).statistic;
  if (kind === 'ks') {
    let dMax = 0;
    for (let i = 0; i < n; i++) {
      const f = cdf(sorted[i]);
      const d1 = Math.abs((i + 1) / n - f);
      const d2 = Math.abs(f - i / n);
      if (d1 > dMax) dMax = d1;
      if (d2 > dMax) dMax = d2;
    }
    return dMax;
  }
  if (kind === 'ad') {
    const eps = 1e-15;
    let s = 0;
    for (let i = 0; i < n; i++) {
      const f1 = Math.max(eps, Math.min(1 - eps, cdf(sorted[i])));
      const f2 = Math.max(eps, Math.min(1 - eps, cdf(sorted[n - 1 - i])));
      s += ((2 * (i + 1) - 1) / n) * (Math.log(f1) + Math.log1p(-f2));
    }
    return -n - s;
  }
  // 'filliben': correlation between ordered data and uniform/transformed order medians
  const u = sorted.map((v) => cdf(v));
  const m = new Array<number>(n);
  m[n - 1] = Math.pow(0.5, 1 / n);
  m[0] = 1 - m[n - 1];
  for (let i = 1; i < n - 1; i++) m[i] = (i + 1 - 0.3175) / (n + 0.365);
  const mu = _mean(u);
  const mm = _mean(m);
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < n; i++) {
    num += (u[i] - mu) * (m[i] - mm);
    dx += (u[i] - mu) ** 2;
    dy += (m[i] - mm) ** 2;
  }
  return dx > 0 && dy > 0 ? num / Math.sqrt(dx * dy) : NaN;
}

/**
 * Parametric bootstrap / Monte Carlo goodness-of-fit test (`scipy.stats.goodness_of_fit`).
 *
 * Fits unknown distribution parameters (unless `knownParams` are given), evaluates the
 * chosen GoF statistic (`'ad'`, `'ks'`, `'cvm'`, or `'filliben'`), and simulates the null
 * distribution (refitting on each synthetic sample when parameters are estimated).
 */
export function goodnessOfFit(
  dist: GoodnessOfFitDistName | GoodnessOfFitCustomDist,
  dataInput: Vec | VectorMatrix,
  opts?: GoodnessOfFitOptions
): GoodnessOfFitResult {
  _assertAllowedOptionKeys('goodnessOfFit', opts, GOF_ALLOWED_KEYS);
  const statRaw: unknown = opts?.statistic;
  let statKind: GoodnessOfFitStatistic = 'ad';
  if (statRaw !== undefined) {
    if (statRaw !== 'ad' && statRaw !== 'ks' && statRaw !== 'cvm' && statRaw !== 'filliben') {
      throw new TypeError(
        `goodnessOfFit: statistic must be 'ad', 'ks', 'cvm', or 'filliben' (got ${JSON.stringify(statRaw)})`
      );
    }
    statKind = statRaw;
  }
  const B = opts?.resamples ?? 999;
  if (typeof B !== 'number' || !Number.isInteger(B) || B < 1) {
    throw new RangeError('goodnessOfFit: resamples must be a positive integer');
  }
  const rng = opts?.seed !== undefined ? _makeMulberry32(opts.seed) : Math.random;

  let spec: GoodnessOfFitCustomDist;
  if (typeof dist === 'string') {
    if (
      dist !== 'norm' &&
      dist !== 'expon' &&
      dist !== 'uniform' &&
      dist !== 'logistic' &&
      dist !== 'laplace'
    ) {
      throw new TypeError(`goodnessOfFit: unknown distribution ${JSON.stringify(dist)}`);
    }
    spec = _builtinGofDist(dist);
  } else if (
    typeof dist === 'object' &&
    dist !== null &&
    typeof dist.cdf === 'function' &&
    typeof dist.sample === 'function'
  ) {
    spec = dist;
  } else {
    throw new TypeError('goodnessOfFit: dist must be a built-in name or { cdf, sample, fit? }');
  }

  const data = numberVector('goodnessOfFit', dataInput);
  const n = data.length;
  if (n < 3) throw new RangeError('goodnessOfFit: need at least 3 observations');
  if (hasNaN(data)) {
    return {
      statistic: NaN,
      pValue: NaN,
      params: [],
      nullDistribution: new Float64Array(B).fill(NaN),
    };
  }

  const known = opts?.knownParams !== undefined ? [...opts.knownParams] : undefined;
  let params: number[];
  if (known !== undefined) {
    params = known;
  } else {
    if (!spec.fit) {
      throw new TypeError(
        'goodnessOfFit: custom dist must provide fit() when knownParams is omitted'
      );
    }
    params = spec.fit(data);
  }

  const obs = _computeGofStat(data, (x) => spec.cdf(x, params), statKind);
  const nullDist = new Float64Array(B);
  const isLowerTail = statKind === 'filliben';
  const tol = 1e-12 * Math.max(1, Math.abs(obs));
  let extreme = 1;

  for (let b = 0; b < B; b++) {
    const synth = spec.sample(n, params, rng);
    const pSynth = known !== undefined ? known : spec.fit ? spec.fit(synth) : params;
    const val = _computeGofStat(synth, (x) => spec.cdf(x, pSynth), statKind);
    nullDist[b] = val;
    if (isLowerTail ? val <= obs + tol : val >= obs - tol) extreme++;
  }

  return {
    statistic: obs,
    pValue: extreme / (B + 1),
    params,
    nullDistribution: nullDist,
  };
}

// =============================================================================
// 5. statisticalPower (scipy.stats.power)
// =============================================================================

/** Options for {@link statisticalPower}. */
export interface StatisticalPowerOptions {
  /** Significance threshold α in `(0, 1)` (default `0.01`, matching SciPy `scipy.stats.power`). */
  significance?: number;
  /** Number of Monte Carlo trials (default `1000`). */
  resamples?: number;
  /** Deterministic PRNG seed. */
  seed?: number;
}

/** Result of {@link statisticalPower}. */
export interface StatisticalPowerResult {
  /** Estimated rejection probability `P(pValue <= significance)`. */
  power: number;
  /** Simulated p-values from each replicate. */
  pValues: Float64Array;
}

const POWER_ALLOWED_KEYS = new Set(['significance', 'resamples', 'seed']);

/**
 * Simulation-based statistical power estimation for any hypothesis test
 * (`scipy.stats.power`).
 *
 * Repeatedly draws sample(s) under the alternative hypothesis using `rvs`, invokes `test`
 * (returning either a p-value number or `{ pValue: number }`), and reports the empirical
 * rejection rate at `significance`.
 */
export function statisticalPower(
  test: (...samples: number[][]) => number | { pValue: number },
  rvs:
    | ((n: number, rng: () => number) => number[])
    | readonly ((n: number, rng: () => number) => number[])[],
  nObservations: number | readonly number[],
  opts?: StatisticalPowerOptions
): StatisticalPowerResult {
  _assertAllowedOptionKeys('statisticalPower', opts, POWER_ALLOWED_KEYS);
  if (typeof test !== 'function') {
    throw new TypeError('statisticalPower: test must be a function');
  }
  const significance = opts?.significance ?? 0.01;
  if (typeof significance !== 'number' || !(significance > 0 && significance < 1)) {
    throw new RangeError('statisticalPower: significance must be in (0, 1)');
  }
  const B = opts?.resamples ?? 1000;
  if (typeof B !== 'number' || !Number.isInteger(B) || B < 1) {
    throw new RangeError('statisticalPower: resamples must be a positive integer');
  }
  const rng = opts?.seed !== undefined ? _makeMulberry32(opts.seed) : Math.random;

  const samplers = Array.isArray(rvs) ? rvs : [rvs];
  const sizes = Array.isArray(nObservations)
    ? [...nObservations]
    : samplers.map(() => nObservations);
  if (samplers.length === 0 || samplers.some((fn) => typeof fn !== 'function')) {
    throw new TypeError('statisticalPower: rvs must be a function or array of functions');
  }
  if (sizes.length !== samplers.length) {
    throw new RangeError('statisticalPower: nObservations length must match rvs length');
  }
  for (const sz of sizes) {
    if (typeof sz !== 'number' || !Number.isInteger(sz) || sz < 1) {
      throw new RangeError('statisticalPower: sample sizes must be positive integers');
    }
  }

  const pValues = new Float64Array(B);
  let rejected = 0;
  for (let b = 0; b < B; b++) {
    const drawn = samplers.map((fn, idx) => fn(sizes[idx], rng));
    const res = test(...drawn);
    const pv = typeof res === 'number' ? res : res.pValue;
    pValues[b] = pv;
    if (pv <= significance) rejected++;
  }
  return { power: rejected / B, pValues };
}

// =============================================================================
// 6. logRankTest (Mathematica: LogRankTest)
// =============================================================================

/** One survival group for {@link logRankTest}. */
export interface SurvivalGroup {
  /** Observed event or censoring times. */
  times: Vec;
  /** Event indicators (`true`/`1` = event observed, `false`/`0` = right-censored). Defaults to all events. */
  events?: readonly (boolean | number)[];
}

/** Weighting scheme for {@link logRankTest}. */
export type LogRankWeight = 'logrank' | 'wilcoxon' | 'tarone-ware' | 'peto';

/** Options for {@link logRankTest}. */
export interface LogRankOptions {
  /** Weighting scheme: `'logrank'` (default), `'wilcoxon'`, `'tarone-ware'`, or `'peto'`. */
  weights?: LogRankWeight;
}

/** Result of {@link logRankTest}. */
export interface LogRankResult {
  statistic: number;
  pValue: number;
  degreesOfFreedom: number;
  observed: number[];
  expected: number[];
}

const LOGRANK_ALLOWED_KEYS = new Set(['weights']);

/**
 * Multi-group Mantel–Haenszel / Log-Rank test comparing survival distributions with
 * optional right-censoring (Mathematica `LogRankTest`).
 */
export function logRankTest(
  groups: readonly SurvivalGroup[],
  opts?: LogRankOptions
): LogRankResult {
  _assertAllowedOptionKeys('logRankTest', opts, LOGRANK_ALLOWED_KEYS);
  const wRaw: unknown = opts?.weights;
  let weightScheme: LogRankWeight = 'logrank';
  if (wRaw !== undefined) {
    if (wRaw !== 'logrank' && wRaw !== 'wilcoxon' && wRaw !== 'tarone-ware' && wRaw !== 'peto') {
      throw new TypeError(
        `logRankTest: weights must be 'logrank', 'wilcoxon', 'tarone-ware', or 'peto' (got ${JSON.stringify(wRaw)})`
      );
    }
    weightScheme = wRaw;
  }
  if (!Array.isArray(groups) || groups.length < 2) {
    throw new RangeError('logRankTest: need at least 2 survival groups');
  }

  const k = groups.length;
  const parsed: { times: number[]; events: boolean[] }[] = [];
  const eventTimeSet = new Set<number>();

  for (let g = 0; g < k; g++) {
    const grp = groups[g];
    const t = numberVector('logRankTest', grp.times);
    if (t.length === 0) throw new RangeError('logRankTest: every group must be non-empty');
    if (hasNaN(t)) {
      return {
        statistic: NaN,
        pValue: NaN,
        degreesOfFreedom: k - 1,
        observed: new Array<number>(k).fill(NaN),
        expected: new Array<number>(k).fill(NaN),
      };
    }
    let ev: boolean[];
    if (grp.events === undefined) {
      ev = new Array<boolean>(t.length).fill(true);
    } else {
      if (grp.events.length !== t.length) {
        throw new RangeError('logRankTest: events length must match times length');
      }
      ev = Array.from(grp.events, (e: boolean | number) => Boolean(e));
    }
    for (let i = 0; i < t.length; i++) {
      if (ev[i]) eventTimeSet.add(t[i]);
    }
    parsed.push({ times: t, events: ev });
  }

  const eventTimes = [...eventTimeSet].sort((a, b) => a - b);
  const obs = new Array<number>(k).fill(0);
  const exp = new Array<number>(k).fill(0);
  const diffW = new Array<number>(k).fill(0);
  const V: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));

  let kmSurv = 1;
  for (const tVal of eventTimes) {
    const nAtRisk = new Array<number>(k).fill(0);
    const dAtTime = new Array<number>(k).fill(0);
    let nTotal = 0;
    let dTotal = 0;
    for (let g = 0; g < k; g++) {
      const { times, events } = parsed[g];
      for (let i = 0; i < times.length; i++) {
        if (times[i] >= tVal) nAtRisk[g]++;
        if (times[i] === tVal && events[i]) dAtTime[g]++;
      }
      nTotal += nAtRisk[g];
      dTotal += dAtTime[g];
    }
    if (nTotal === 0 || dTotal === 0) continue;

    let w = 1;
    if (weightScheme === 'wilcoxon') w = nTotal;
    else if (weightScheme === 'tarone-ware') w = Math.sqrt(nTotal);
    else if (weightScheme === 'peto') w = kmSurv;

    const factor =
      nTotal > 1 ? (w * w * dTotal * (nTotal - dTotal)) / (nTotal * nTotal * (nTotal - 1)) : 0;
    for (let a = 0; a < k; a++) {
      const ea = (nAtRisk[a] * dTotal) / nTotal;
      obs[a] += dAtTime[a];
      exp[a] += ea;
      diffW[a] += w * (dAtTime[a] - ea);
      if (factor > 0) {
        for (let b = 0; b < k; b++) {
          const delta = a === b ? 1 : 0;
          V[a][b] += factor * nAtRisk[a] * (nTotal * delta - nAtRisk[b]);
        }
      }
    }
    kmSurv *= 1 - dTotal / nTotal;
  }

  const m = k - 1;
  const zVec = diffW.slice(0, m);
  const vSub = V.slice(0, m).map((row) => row.slice(0, m));
  const vInv = pinv(vSub);

  let chi2 = 0;
  for (let i = 0; i < m; i++) {
    let s = 0;
    for (let j = 0; j < m; j++) s += vInv[i][j] * zVec[j];
    chi2 += zVec[i] * s;
  }
  chi2 = Math.max(0, chi2);
  return {
    statistic: chi2,
    pValue: chiSquaredSF(chi2, m),
    degreesOfFreedom: m,
    observed: obs,
    expected: exp,
  };
}

// =============================================================================
// 7. varianceEquivalenceTest (Mathematica: VarianceEquivalenceTest)
// =============================================================================

/** Method selector for {@link varianceEquivalenceTest}. */
export type VarianceEquivalenceMethod =
  'auto' | 'levene' | 'brown-forsythe' | 'bartlett' | 'conover' | 'fligner' | 'f-test';

/** Options for {@link varianceEquivalenceTest}. */
export interface VarianceEquivalenceOptions {
  /** Test method (default `'auto'`, choosing Bartlett/F-test for normal samples and Brown–Forsythe otherwise). */
  method?: VarianceEquivalenceMethod;
}

/** Result of {@link varianceEquivalenceTest}. */
export interface VarianceEquivalenceResult extends VarianceTestResult {
  method: Exclude<VarianceEquivalenceMethod, 'auto'>;
}

const VAREQ_ALLOWED_KEYS = new Set(['method']);

/**
 * Unified variance-equivalence test across `k >= 2` groups (Mathematica `VarianceEquivalenceTest`).
 *
 * In `'auto'` mode, checks each group's normality (via Jarque–Bera / Anderson–Darling) and
 * selects `'bartlett'` (or `'f-test'` for 2 groups) when consistent with normality, or
 * `'brown-forsythe'` otherwise.
 */
export function varianceEquivalenceTest(
  groupsInput: NativeMatrixInput<readonly Vec[]>,
  opts?: VarianceEquivalenceOptions
): VarianceEquivalenceResult {
  _assertAllowedOptionKeys('varianceEquivalenceTest', opts, VAREQ_ALLOWED_KEYS);
  const mRaw: unknown = opts?.method;
  let method: VarianceEquivalenceMethod = 'auto';
  if (mRaw !== undefined) {
    if (
      mRaw !== 'auto' &&
      mRaw !== 'levene' &&
      mRaw !== 'brown-forsythe' &&
      mRaw !== 'bartlett' &&
      mRaw !== 'conover' &&
      mRaw !== 'fligner' &&
      mRaw !== 'f-test'
    ) {
      throw new TypeError(`varianceEquivalenceTest: unknown method ${JSON.stringify(mRaw)}`);
    }
    method = mRaw;
  }

  const groups = nativeMatrixRows(groupsInput).map((g) =>
    numberVector('varianceEquivalenceTest', g)
  );
  const k = groups.length;
  if (k < 2) throw new RangeError('varianceEquivalenceTest: need at least 2 groups');

  let chosen: Exclude<VarianceEquivalenceMethod, 'auto'>;
  if (method === 'auto') {
    const looksNormal = groups.every((g) => {
      if (g.length < 8) return true;
      try {
        return andersonDarlingTest(g).pValue >= 0.05 && jarqueBera(g).pValue >= 0.05;
      } catch {
        return false;
      }
    });
    chosen = looksNormal ? (k === 2 ? 'f-test' : 'bartlett') : 'brown-forsythe';
  } else {
    chosen = method;
  }

  if (chosen === 'f-test') {
    if (k !== 2) {
      throw new RangeError("varianceEquivalenceTest: method='f-test' requires exactly 2 groups");
    }
    const r = fTest(groups[0], groups[1]);
    return {
      statistic: r.statistic,
      pValue: r.pValue,
      degreesOfFreedom: [r.df1, r.df2],
      method: 'f-test',
    };
  }
  if (chosen === 'bartlett') {
    return { ...bartlettTest(groups), method: 'bartlett' };
  }
  if (chosen === 'levene') {
    return { ...leveneTest(groups, 'mean'), method: 'levene' };
  }
  if (chosen === 'brown-forsythe') {
    return { ...brownForsytheTest(groups), method: 'brown-forsythe' };
  }
  if (chosen === 'conover') {
    return { ...conoverTest(groups), method: 'conover' };
  }
  const fl = fligner(groups);
  return {
    statistic: fl.statistic,
    pValue: fl.pValue,
    degreesOfFreedom: k - 1,
    method: 'fligner',
  };
}

// =============================================================================
// 8. verifyTestAssumptions (Mathematica: VerifyTestAssumptions)
// =============================================================================

/** Target hypothesis test whose assumptions are verified by {@link verifyTestAssumptions}. */
export type AssumptionTargetTest =
  't-test' | 'anova' | 'f-test' | 'bartlett' | 'wilcoxon' | 'mann-whitney' | 'pearson';

/** One individual diagnostic check inside {@link VerifyAssumptionsResult}. */
export interface AssumptionCheck {
  assumption: string;
  test: string;
  statistic: number;
  pValue: number;
  passed: boolean;
}

/** Options for {@link verifyTestAssumptions}. */
export interface VerifyAssumptionsOptions {
  /** Significance level α used to flag assumption violations (default `0.05`). */
  alpha?: number;
}

/** Result of {@link verifyTestAssumptions}. */
export interface VerifyAssumptionsResult {
  passed: boolean;
  alpha: number;
  targetTest: AssumptionTargetTest;
  checks: AssumptionCheck[];
}

const VERIFY_ALLOWED_KEYS = new Set(['alpha']);

/**
 * Evaluate statistical test assumptions (normality, variance homogeneity, symmetry) on one
 * or more samples for a target hypothesis test (Mathematica `VerifyTestAssumptions`).
 */
export function verifyTestAssumptions(
  samplesInput: Vec | NativeMatrixInput<readonly Vec[]>,
  targetTest: AssumptionTargetTest = 't-test',
  opts?: VerifyAssumptionsOptions
): VerifyAssumptionsResult {
  _assertAllowedOptionKeys('verifyTestAssumptions', opts, VERIFY_ALLOWED_KEYS);
  if (
    targetTest !== 't-test' &&
    targetTest !== 'anova' &&
    targetTest !== 'f-test' &&
    targetTest !== 'bartlett' &&
    targetTest !== 'wilcoxon' &&
    targetTest !== 'mann-whitney' &&
    targetTest !== 'pearson'
  ) {
    throw new TypeError(`verifyTestAssumptions: unknown targetTest ${JSON.stringify(targetTest)}`);
  }
  const alpha = opts?.alpha ?? 0.05;
  if (typeof alpha !== 'number' || !(alpha > 0 && alpha < 1)) {
    throw new RangeError('verifyTestAssumptions: alpha must be in (0, 1)');
  }

  const isMulti =
    Array.isArray(samplesInput) &&
    samplesInput.length > 0 &&
    (Array.isArray(samplesInput[0]) || ArrayBuffer.isView(samplesInput[0]));
  const samples: number[][] = isMulti
    ? nativeMatrixRows(samplesInput as NativeMatrixInput<readonly Vec[]>).map((g) =>
        numberVector('verifyTestAssumptions', g)
      )
    : [numberVector('verifyTestAssumptions', samplesInput as Vec | VectorMatrix)];

  if (samples.length === 0 || samples.some((s) => s.length < 2)) {
    throw new RangeError('verifyTestAssumptions: each sample must have at least 2 observations');
  }

  const checks: AssumptionCheck[] = [];

  const checkNormality = (sample: number[], label: string): void => {
    if (sample.length >= 8) {
      const ad = andersonDarlingTest(sample);
      checks.push({
        assumption: `normality (${label})`,
        test: 'andersonDarlingTest',
        statistic: ad.statistic,
        pValue: ad.pValue,
        passed: ad.pValue >= alpha,
      });
    } else {
      const jb = jarqueBera(sample);
      checks.push({
        assumption: `normality (${label})`,
        test: 'jarqueBera',
        statistic: jb.statistic,
        pValue: jb.pValue,
        passed: jb.pValue >= alpha,
      });
    }
  };

  if (
    targetTest === 't-test' ||
    targetTest === 'anova' ||
    targetTest === 'f-test' ||
    targetTest === 'bartlett' ||
    targetTest === 'pearson'
  ) {
    samples.forEach((s, idx) => checkNormality(s, `group ${idx + 1}`));
  }

  if (
    samples.length >= 2 &&
    (targetTest === 't-test' || targetTest === 'anova' || targetTest === 'mann-whitney')
  ) {
    const bf = brownForsytheTest(samples);
    checks.push({
      assumption: 'equal variance',
      test: 'brownForsytheTest',
      statistic: bf.statistic,
      pValue: bf.pValue,
      passed: bf.pValue >= alpha,
    });
  }

  if (targetTest === 'wilcoxon') {
    const target =
      samples.length >= 2 && samples[0].length === samples[1].length
        ? samples[0].map((v, i) => v - samples[1][i])
        : samples[0];
    if (target.length >= 8) {
      const sk = skewtest(target);
      checks.push({
        assumption: 'symmetry',
        test: 'skewtest',
        statistic: sk.statistic,
        pValue: sk.pValue,
        passed: sk.pValue >= alpha,
      });
    } else {
      const jb = jarqueBera(target);
      checks.push({
        assumption: 'symmetry',
        test: 'jarqueBera',
        statistic: jb.skewness,
        pValue: jb.pValue,
        passed: jb.pValue >= alpha,
      });
    }
  }

  return {
    passed: checks.every((c) => c.passed),
    alpha,
    targetTest,
    checks,
  };
}
