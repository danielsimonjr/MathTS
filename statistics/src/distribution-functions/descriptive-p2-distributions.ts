/**
 * Descriptive statistics completion part 2 — differential entropy, directional statistics,
 * estimated CDF, distribution transforms (`statsExp`/`statsLog`), log-rank test,
 * `make_distribution`, `mvsdist`, `order_statistic`, `sobol_indices`, and Wolfram
 * reliability importance measures.
 *
 * Covers #1684 (`STAT-4-p2`) rows:
 * 8 (`CriticalityFailureImportance`), 9 (`CriticalitySuccessImportance`),
 * 12 (`differential_entropy`), 13 (`directional_stats`), 16 (`estimated_cdf`),
 * 17 (`statsExp` / `rvExp`), 22 (`FussellVeselyImportance`), 27 (`ImprovementImportance`),
 * 39 (`statsLog` / `rvLog`), 40 (`logrank`), 42 (`make_distribution`), 47 (`mvsdist`),
 * 51 (`order_statistic`), 68 (`RiskAchievementImportance`), 69 (`RiskReductionImportance`),
 * 80 (`sobol_indices`), 88 (`StructuralImportance`).
 *
 * NOTE: Imports families directly from `../families/*` and never imports
 * `../api-bindings/distribution-objects.ts` to keep the dependency graph acyclic.
 *
 * @packageDocumentation
 */
import {
  _lgamma,
  betaincScalar,
  erfcSelfContained,
  gammaincpScalar,
} from '@danielsimonjr/mathts-core/special';
import { hasNaN, numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import type { Distribution, SampleNOptions } from '../families/types.js';
import { _contSample } from '../families/sampling.js';
import { buildDistribution } from '../families/family-core/distribution-builder.js';
import { _normalQuantileStd } from '../families/scalars.js';
import { normalDist } from '../families/normal.js';
import { exponentialDist } from '../families/exponential.js';
import { gammaDist } from '../families/gamma.js';
import { betaDist } from '../families/beta.js';
import { uniformDist } from '../families/uniform.js';
import { tDist } from '../families/student-t.js';
import { chiSquaredDist } from '../families/chi-squared.js';
import { fDist } from '../families/fisher-f.js';
import { weibullDist } from '../families/weibull.js';
import { logNormalDist } from '../families/log-normal.js';
import { gumbelDist } from '../families/gumbel.js';
import { paretoDist } from '../families/pareto.js';
import { rayleighDist } from '../families/rayleigh.js';
import { triangularDist } from '../families/triangular.js';
import { invGaussDist } from '../families/inverse-gaussian.js';
import { betaQuantile, gammaQuantile, studentTCDF, studentTQuantile } from './cdf-quantile.js';
import { createRng } from '../probability-laws/seeded.js';

/** Accepted 1-D numeric sequence. */
export type DistNumericSeq = readonly number[] | Float64Array | VectorMatrix;

/** 16-point Gauss-Legendre nodes on `[-1, 1]`. */
const GL16_X = [
  -0.9894009349916499, -0.9445750230732326, -0.8656312023878318, -0.755404408355003,
  -0.6178762444026438, -0.45801677765722737, -0.2816035507792589, -0.09501250983763744,
  0.09501250983763744, 0.2816035507792589, 0.45801677765722737, 0.6178762444026438,
  0.755404408355003, 0.8656312023878318, 0.9445750230732326, 0.9894009349916499,
];

/** 16-point Gauss-Legendre weights on `[-1, 1]`. */
const GL16_W = [
  0.027152459411754096, 0.062253523938647894, 0.09515851168249279, 0.12462897125553388,
  0.14959598881657674, 0.16915651939500254, 0.18260341504492358, 0.1894506104550685,
  0.1894506104550685, 0.18260341504492358, 0.16915651939500254, 0.14959598881657674,
  0.12462897125553388, 0.09515851168249279, 0.062253523938647894, 0.027152459411754096,
];

function isPlainObject(v: unknown): v is object {
  return v !== null && typeof v === 'object' && !Array.isArray(v) && !ArrayBuffer.isView(v);
}

function assertAllowedKeys(fn: string, obj: object, allowed: ReadonlySet<string>): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) throw new TypeError(`${fn}: unknown option "${key}"`);
  }
}

function isCensoredSample(v: unknown): v is CensoredSample {
  return isPlainObject(v) && 'uncensored' in v;
}

function isDistribution(v: unknown): v is Distribution | ExtendedDistribution {
  return (
    v !== null &&
    typeof v === 'object' &&
    'pdf' in v &&
    typeof v.pdf === 'function' &&
    'cdf' in v &&
    typeof v.cdf === 'function' &&
    'quantile' in v &&
    typeof v.quantile === 'function'
  );
}

function compositeGL(fn: (t: number) => number, a: number, b: number, panels = 48): number {
  const h = (b - a) / panels;
  let total = 0;
  for (let p = 0; p < panels; p++) {
    const lo = a + p * h;
    const mid = lo + 0.5 * h;
    const half = 0.5 * h;
    let acc = 0;
    for (let i = 0; i < 16; i++) {
      acc += GL16_W[i] * fn(mid + half * GL16_X[i]);
    }
    total += half * acc;
  }
  return total;
}

/** Smooth rational transform integrating `f(x)` over `(-Inf, +Inf)` via `x = center + scale * t / (1 - t^2)`. */
function integrateRealLine(fn: (x: number) => number, center = 0, scale = 1, panels = 48): number {
  const eps = 1e-9;
  return compositeGL(
    (t) => {
      const denom = 1 - t * t;
      if (denom <= 0) return 0;
      const x = center + (scale * t) / denom;
      const jac = (scale * (1 + t * t)) / (denom * denom);
      const val = fn(x);
      return Number.isFinite(val) ? val * jac : 0;
    },
    -1 + eps,
    1 - eps,
    panels
  );
}

/** Smooth rational transform integrating `f(x)` over `(0, +Inf)` via `x = scale * t / (1 - t)`. */
function integratePositiveLine(fn: (x: number) => number, scale = 1, panels = 48): number {
  const eps = 1e-10;
  return compositeGL(
    (t) => {
      const oneMinus = 1 - t;
      if (oneMinus <= 0) return 0;
      const x = (scale * t) / oneMinus;
      const jac = scale / (oneMinus * oneMinus);
      const val = fn(x);
      return Number.isFinite(val) ? val * jac : 0;
    },
    eps,
    1 - eps,
    panels
  );
}

/** Monotone CDF inversion via adaptive bracketing and 80-step bisection on `[loSup, hiSup]`. */
function invertCdfBisect(
  cdf: (x: number) => number,
  p: number,
  loSup: number,
  hiSup: number
): number {
  let lo: number;
  let hi: number;
  if (Number.isFinite(loSup) && Number.isFinite(hiSup)) {
    lo = loSup;
    hi = hiSup;
  } else if (Number.isFinite(loSup)) {
    lo = loSup;
    hi = loSup + 1;
    for (let k = 0; k < 60 && cdf(hi) < p; k++) {
      lo = hi;
      hi = loSup + (hi - loSup) * 2;
    }
  } else if (Number.isFinite(hiSup)) {
    hi = hiSup;
    lo = hiSup - 1;
    for (let k = 0; k < 60 && cdf(lo) > p; k++) {
      hi = lo;
      lo = hiSup - (hiSup - lo) * 2;
    }
  } else {
    lo = -1;
    hi = 1;
    for (let k = 0; k < 60 && cdf(lo) > p; k++) lo *= 2;
    for (let k = 0; k < 60 && cdf(hi) < p; k++) hi *= 2;
  }
  for (let i = 0; i < 80; i++) {
    const mid = 0.5 * (lo + hi);
    if (mid === lo || mid === hi) break;
    if (cdf(mid) < p) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

// ============================================================================
// Row 12: differential_entropy (SciPy 1.18.1 parity)
// ============================================================================

/** Estimator method for {@link differential_entropy}. */
export type DifferentialEntropyMethod = 'auto' | 'vasicek' | 'van es' | 'ebrahimi' | 'correa';

/** Options for {@link differential_entropy}. */
export interface DifferentialEntropyOptions {
  /** Spacing window length `m` (default `floor(sqrt(n) + 0.5)`). */
  window_length?: number;
  /** CamelCase alias for `window_length`. */
  windowLength?: number;
  /** Logarithm base (default `Math.E`, i.e. nats). */
  base?: number;
  /** Estimator method (`'auto'` default, `'vasicek'`, `'van es'`, `'ebrahimi'`, `'correa'`). */
  method?: DifferentialEntropyMethod;
}

const DIFF_ENT_KEYS: ReadonlySet<string> = new Set([
  'window_length',
  'windowLength',
  'base',
  'method',
]);

/**
 * Sample differential entropy of a continuous distribution (`scipy.stats.differential_entropy`).
 *
 * Implements all four SciPy estimators (`'vasicek'`, `'van es'`, `'ebrahimi'`, `'correa'`)
 * and SciPy's `'auto'` selector (`n <= 10 -> 'van es'`, `n <= 1000 -> 'ebrahimi'`, `n > 1000 -> 'vasicek'`).
 *
 * @param values - Numeric sample (length >= 2)
 * @param opts - Optional `{ window_length, base, method }`
 * @returns Estimated differential entropy
 */
export function differential_entropy(
  values: DistNumericSeq,
  opts?: DifferentialEntropyOptions
): number {
  let mOpt: number | undefined;
  let base: number | undefined;
  let method: DifferentialEntropyMethod = 'auto';

  if (opts !== undefined) {
    if (!isPlainObject(opts))
      throw new TypeError('differential_entropy: options must be a plain object');
    assertAllowedKeys('differential_entropy', opts, DIFF_ENT_KEYS);
    mOpt = opts.window_length ?? opts.windowLength;
    if (opts.base !== undefined) {
      if (
        typeof opts.base !== 'number' ||
        !Number.isFinite(opts.base) ||
        opts.base <= 0 ||
        opts.base === 1
      ) {
        throw new RangeError('differential_entropy: base must be positive and not equal to 1');
      }
      base = opts.base;
    }
    if (opts.method !== undefined) {
      if (
        opts.method !== 'auto' &&
        opts.method !== 'vasicek' &&
        opts.method !== 'van es' &&
        opts.method !== 'ebrahimi' &&
        opts.method !== 'correa'
      ) {
        throw new TypeError(`differential_entropy: unknown method "${String(opts.method)}"`);
      }
      method = opts.method;
    }
  }

  const raw = numberVector('differential_entropy', values);
  const n = raw.length;
  if (n < 2) throw new RangeError('differential_entropy: need at least 2 observations');
  if (hasNaN(raw)) return NaN;

  const xs = raw.slice().sort((a, b) => a - b);
  const m = mOpt ?? Math.floor(Math.sqrt(n) + 0.5);
  if (!Number.isInteger(m) || m < 1 || 2 * m >= n) {
    throw new RangeError(
      `differential_entropy: window_length m must satisfy 1 <= m < n/2 (got m=${m}, n=${n})`
    );
  }

  const resolved: Exclude<DifferentialEntropyMethod, 'auto'> =
    method === 'auto' ? (n <= 10 ? 'van es' : n <= 1000 ? 'ebrahimi' : 'vasicek') : method;

  let h: number;
  if (resolved === 'vasicek') {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const hi = Math.min(n - 1, i + m);
      const lo = Math.max(0, i - m);
      sum += Math.log((n / (2 * m)) * (xs[hi] - xs[lo]));
    }
    h = sum / n;
  } else if (resolved === 'van es') {
    let sum = 0;
    const count = n - m;
    for (let i = 0; i < count; i++) {
      sum += Math.log(((n + 1) / m) * (xs[i + m] - xs[i]));
    }
    // psi(n + 1) - psi(m) = sum_{k=m}^{n} 1 / k
    let harmonic = 0;
    for (let k = m; k <= n; k++) harmonic += 1 / k;
    h = sum / count + harmonic + Math.log(m / (n + 1));
  } else if (resolved === 'ebrahimi') {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const hi = Math.min(n - 1, i + m);
      const lo = Math.max(0, i - m);
      let ci = 2;
      if (i < m) ci = 1 + i / m;
      else if (i >= n - m) ci = 1 + (n - 1 - i) / m;
      sum += Math.log((n / (ci * m)) * (xs[hi] - xs[lo]));
    }
    h = sum / n;
  } else {
    // Correa (1995): local linear regression of empirical CDF on order statistics
    let sum = 0;
    const wLen = 2 * m + 1;
    for (let i = 0; i < n; i++) {
      let xbar = 0;
      let fbar = 0;
      for (let dj = -m; dj <= m; dj++) {
        const rawJ = i + dj;
        const clampedJ = Math.max(0, Math.min(n - 1, rawJ));
        xbar += xs[clampedJ];
        fbar += (rawJ + 1) / n;
      }
      xbar /= wLen;
      fbar /= wLen;
      let num = 0;
      let den = 0;
      for (let dj = -m; dj <= m; dj++) {
        const rawJ = i + dj;
        const clampedJ = Math.max(0, Math.min(n - 1, rawJ));
        const dx = xs[clampedJ] - xbar;
        const df = (rawJ + 1) / n - fbar;
        num += dx * df;
        den += dx * dx;
      }
      sum += Math.log(num / den);
    }
    h = -sum / n;
  }

  return base !== undefined ? h / Math.log(base) : h;
}

// ============================================================================
// Row 13: directional_stats (SciPy parity)
// ============================================================================

/** Options for {@link directional_stats}. */
export interface DirectionalStatsOptions {
  /** Normalize input vectors to unit length first (default `true`, matching SciPy). */
  normalize?: boolean;
}

/** Result of {@link directional_stats} (`scipy.stats.directional_stats`). */
export interface DirectionalStatsResult {
  meanDirection: number[];
  meanResultantLength: number;
}

const DIRECTIONAL_KEYS: ReadonlySet<string> = new Set(['normalize']);

/**
 * Directional summary statistics for unit-sphere vector samples (`scipy.stats.directional_stats`).
 *
 * @param samples - `N x D` array of directional vectors (with `N >= 1`, `D >= 2`)
 * @param opts - Optional `{ normalize?: boolean }` (default `true`)
 * @returns A {@link DirectionalStatsResult} with `{ meanDirection, meanResultantLength }`
 */
export function directional_stats(
  samples: readonly (readonly number[] | Float64Array)[],
  opts?: DirectionalStatsOptions
): DirectionalStatsResult {
  let normalize = true;
  if (opts !== undefined) {
    if (!isPlainObject(opts))
      throw new TypeError('directional_stats: options must be a plain object');
    assertAllowedKeys('directional_stats', opts, DIRECTIONAL_KEYS);
    if (opts.normalize !== undefined) {
      if (typeof opts.normalize !== 'boolean') {
        throw new TypeError('directional_stats: normalize must be boolean');
      }
      normalize = opts.normalize;
    }
  }
  if (!Array.isArray(samples) || samples.length === 0) {
    throw new RangeError('directional_stats: samples must be a non-empty 2-D array');
  }
  const rows = samples.map((r, i) => numberVector(`directional_stats row ${i}`, r));
  const d = rows[0].length;
  if (d < 2) throw new RangeError('directional_stats: vectors must have dimension >= 2');
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].length !== d) {
      throw new RangeError('directional_stats: all sample vectors must have equal dimension');
    }
  }

  const meanVec = new Array<number>(d).fill(0);
  for (const r of rows) {
    let norm = 0;
    for (let j = 0; j < d; j++) norm += r[j] * r[j];
    norm = Math.sqrt(norm);
    if (normalize) {
      if (norm === 0)
        throw new RangeError('directional_stats: zero-length vector cannot be normalized');
      for (let j = 0; j < d; j++) meanVec[j] += r[j] / norm;
    } else {
      for (let j = 0; j < d; j++) meanVec[j] += r[j];
    }
  }
  const n = rows.length;
  for (let j = 0; j < d; j++) meanVec[j] /= n;

  let rLen = 0;
  for (let j = 0; j < d; j++) rLen += meanVec[j] * meanVec[j];
  rLen = Math.sqrt(rLen);
  const meanDirection = rLen === 0 ? meanVec.map(() => NaN) : meanVec.map((v) => v / rLen);
  return { meanDirection, meanResultantLength: rLen };
}

// ============================================================================
// Row 16: estimated_cdf (SciPy EmpiricalDistributionFunction wrapper)
// ============================================================================

/** Right-censored sample input for {@link estimated_cdf} and {@link logrank}. */
export interface CensoredSample {
  /** Uncensored event times. */
  uncensored: readonly number[] | Float64Array;
  /** Right-censored observation times. */
  right?: readonly number[] | Float64Array;
}

/** Confidence interval returned by `estimated_cdf(...).confidenceInterval`. */
export interface EstimatedCdfCI {
  low: number[];
  high: number[];
  confidenceLevel: number;
}

/** Result of {@link estimated_cdf} (`scipy.stats.ecdf().cdf`). */
export interface EstimatedCdfResult {
  quantiles: number[];
  probabilities: number[];
  evaluate: (x: number) => number;
  sf: (x: number) => number;
  confidenceInterval: (confidenceLevel?: number, method?: 'linear' | 'log-log') => EstimatedCdfCI;
}

/**
 * Empirical or Kaplan-Meier estimated CDF (`scipy.stats.ecdf` / `estimated_cdf`).
 *
 * Accepts a plain numeric sample (empirical step CDF) or right-censored `{ uncensored, right }`
 * (Kaplan-Meier product-limit estimator with Greenwood confidence intervals).
 *
 * @param sample - Numeric sample or {@link CensoredSample}
 * @returns An {@link EstimatedCdfResult}
 */
export function estimated_cdf(sample: DistNumericSeq | CensoredSample): EstimatedCdfResult {
  let uncensored: number[];
  let right: number[];

  if (isCensoredSample(sample)) {
    uncensored = numberVector('estimated_cdf uncensored', sample.uncensored);
    right = sample.right !== undefined ? numberVector('estimated_cdf right', sample.right) : [];
  } else {
    uncensored = numberVector('estimated_cdf', sample);
    right = [];
  }

  if (uncensored.length === 0 && right.length === 0) {
    throw new RangeError('estimated_cdf: sample must be non-empty');
  }
  if (hasNaN(uncensored) || hasNaN(right)) {
    throw new RangeError('estimated_cdf: sample must not contain NaN');
  }

  const allTimes = [...uncensored, ...right];
  const uniqueTimes = [...new Set(allTimes)].sort((a, b) => a - b);
  const quantiles: number[] = [];
  const probabilities: number[] = [];
  const greenwood: number[] = [];

  let surv = 1;
  let gwSum = 0;
  for (const t of uniqueTimes) {
    let atRisk = 0;
    let events = 0;
    for (const v of allTimes) if (v >= t) atRisk++;
    for (const v of uncensored) if (v === t) events++;
    if (atRisk > 0) {
      surv *= 1 - events / atRisk;
      if (atRisk > events) {
        gwSum += events / (atRisk * (atRisk - events));
      }
      quantiles.push(t);
      probabilities.push(1 - surv);
      greenwood.push(gwSum);
    }
  }

  const evaluate = (x: number): number => {
    if (Number.isNaN(x)) return NaN;
    if (quantiles.length === 0 || x < quantiles[0]) return 0;
    let lo = 0;
    let hi = quantiles.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (quantiles[mid] <= x) lo = mid;
      else hi = mid - 1;
    }
    return probabilities[lo];
  };

  const sf = (x: number): number => 1 - evaluate(x);

  const confidenceInterval = (
    confidenceLevel = 0.95,
    method: 'linear' | 'log-log' = 'linear'
  ): EstimatedCdfCI => {
    if (confidenceLevel <= 0 || confidenceLevel >= 1) {
      throw new RangeError('estimated_cdf: confidenceLevel must be in (0, 1)');
    }
    const z = _normalQuantileStd(0.5 + confidenceLevel / 2);
    const low: number[] = [];
    const high: number[] = [];
    for (let i = 0; i < probabilities.length; i++) {
      const f = probabilities[i];
      const s = 1 - f;
      const se = s * Math.sqrt(greenwood[i]);
      if (method === 'linear') {
        low.push(Math.max(0, f - z * se));
        high.push(Math.min(1, f + z * se));
      } else {
        if (s <= 0 || s >= 1 || greenwood[i] === 0) {
          low.push(f);
          high.push(f);
        } else {
          const theta = Math.exp((z * Math.sqrt(greenwood[i])) / Math.abs(Math.log(s)));
          const sLo = Math.pow(s, theta);
          const sHi = Math.pow(s, 1 / theta);
          low.push(Math.max(0, 1 - sHi));
          high.push(Math.min(1, 1 - sLo));
        }
      }
    }
    return { low, high, confidenceLevel };
  };

  return { quantiles, probabilities, evaluate, sf, confidenceInterval };
}

// ============================================================================
// Rows 17 & 39: statsExp / rvExp and statsLog / rvLog (scipy.stats.exp / log)
// ============================================================================

/** Extended distribution object with SciPy-style `logpdf`, `sf`, `icdf`, `std`, `median`. */
export interface ExtendedDistribution extends Omit<Distribution, 'median'> {
  logpdf: (x: number) => number;
  sf: (x: number) => number;
  icdf: (p: number) => number;
  std: number;
  median: number;
}

function wrapExtended(
  pdf: (x: number) => number,
  cdf: (x: number) => number,
  quantile: (p: number) => number,
  mean: number,
  variance: number
): ExtendedDistribution {
  const sampleN = async (n: number, opts?: SampleNOptions): Promise<Float64Array> => {
    if (!Number.isInteger(n) || n < 0) {
      throw new RangeError(`sampleN: n must be a non-negative integer (got ${n})`);
    }
    const rng = opts?.seed !== undefined ? createRng(opts.seed) : Math.random;
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) out[i] = _contSample(quantile, rng);
    return out;
  };
  const logpdf = (x: number): number => {
    const p = pdf(x);
    return p > 0 ? Math.log(p) : -Infinity;
  };
  const sf = (x: number): number => 1 - cdf(x);
  const base = buildDistribution({
    kind: 'continuous',
    support: [-Infinity, Infinity],
    pdf,
    logpdf,
    cdf,
    sf,
    quantile,
    mean,
    variance,
    skewness: NaN,
    kurtosis: NaN,
    mode: NaN,
    sample: () => _contSample(quantile, Math.random),
    sampleN,
  });
  return {
    ...base,
    logpdf,
    sf,
    icdf: quantile,
    std: variance >= 0 ? Math.sqrt(variance) : NaN,
    median: quantile(0.5),
  };
}

/**
 * Exponential transform `Y = exp(X)` of a continuous random variable (`scipy.stats.exp`).
 *
 * Named `statsExp` (and aliased as `rvExp`) so the exported arithmetic `exp` keeps its exact contract.
 *
 * @param dist - Source continuous {@link Distribution} `X`
 * @returns An {@link ExtendedDistribution} representing `Y = exp(X)`
 */
export function statsExp(dist: Distribution | ExtendedDistribution): ExtendedDistribution {
  if (!isDistribution(dist)) {
    throw new TypeError('statsExp: expected a Distribution object with pdf, cdf, and quantile');
  }
  const pdf = (y: number): number => {
    if (Number.isNaN(y)) return NaN;
    if (y <= 0 || !Number.isFinite(y)) return 0;
    return dist.pdf(Math.log(y)) / y;
  };
  const cdf = (y: number): number => {
    if (Number.isNaN(y)) return NaN;
    if (y <= 0) return 0;
    if (y === Infinity) return 1;
    return dist.cdf(Math.log(y));
  };
  const quantile = (p: number): number => {
    if (Number.isNaN(p) || p < 0 || p > 1) return NaN;
    if (p === 0) return 0;
    if (p === 1) return Infinity;
    return Math.exp(dist.quantile(p));
  };

  // Compute E[exp(X)] and E[exp(2X)] by smooth integration over X's real line
  const center = Number.isFinite(dist.mean) ? dist.mean : dist.quantile(0.5);
  const spread = Number.isFinite(dist.variance) && dist.variance > 0 ? Math.sqrt(dist.variance) : 1;
  const mean = integrateRealLine((x) => Math.exp(x) * dist.pdf(x), center, spread, 64);
  const second = integrateRealLine((x) => Math.exp(2 * x) * dist.pdf(x), center, spread, 64);
  const variance = Math.max(0, second - mean * mean);

  return wrapExtended(pdf, cdf, quantile, mean, variance);
}

/** Alias of {@link statsExp} (`scipy.stats.exp`). */
export const rvExp = statsExp;

/**
 * Natural logarithm transform `Y = ln(X)` of a positive-support random variable (`scipy.stats.log`).
 *
 * Named `statsLog` (and aliased as `rvLog`) so the exported arithmetic `log` keeps its exact contract.
 *
 * @param dist - Source positive-support {@link Distribution} `X`
 * @returns An {@link ExtendedDistribution} representing `Y = ln(X)`
 */
export function statsLog(dist: Distribution | ExtendedDistribution): ExtendedDistribution {
  if (!isDistribution(dist)) {
    throw new TypeError('statsLog: expected a Distribution object with pdf, cdf, and quantile');
  }
  if (dist.cdf(0) > 1e-12) {
    throw new RangeError('statsLog: source distribution must have positive support (cdf(0) === 0)');
  }
  const pdf = (y: number): number => {
    if (Number.isNaN(y)) return NaN;
    if (!Number.isFinite(y)) return 0;
    const ex = Math.exp(y);
    return dist.pdf(ex) * ex;
  };
  const cdf = (y: number): number => {
    if (Number.isNaN(y)) return NaN;
    if (y === -Infinity) return 0;
    if (y === Infinity) return 1;
    return dist.cdf(Math.exp(y));
  };
  const quantile = (p: number): number => {
    if (Number.isNaN(p) || p < 0 || p > 1) return NaN;
    if (p === 0) return -Infinity;
    if (p === 1) return Infinity;
    return Math.log(dist.quantile(p));
  };

  const scale =
    Number.isFinite(dist.mean) && dist.mean > 0 ? dist.mean : Math.max(1e-3, dist.quantile(0.5));
  const mean = integratePositiveLine((x) => Math.log(x) * dist.pdf(x), scale, 64);
  const second = integratePositiveLine(
    (x) => {
      const lx = Math.log(x);
      return lx * lx * dist.pdf(x);
    },
    scale,
    64
  );
  const variance = Math.max(0, second - mean * mean);

  return wrapExtended(pdf, cdf, quantile, mean, variance);
}

/** Alias of {@link statsLog} (`scipy.stats.log`). */
export const rvLog = statsLog;

// ============================================================================
// Row 40: logrank (SciPy 1.18.1 parity)
// ============================================================================

/** Options for {@link logrank}. */
export interface SurvivalLogRankOptions {
  /** Alternative hypothesis (`'two-sided'` default, `'less'`, or `'greater'`). */
  alternative?: 'two-sided' | 'less' | 'greater';
}

/** Result of {@link logrank} (`scipy.stats.logrank`). */
export interface SurvivalLogRankResult {
  statistic: number;
  pValue: number;
}

const LOGRANK_KEYS: ReadonlySet<string> = new Set(['alternative']);

function unpackCensored(
  fn: string,
  sample: DistNumericSeq | CensoredSample
): { events: number[]; all: number[] } {
  if (isCensoredSample(sample)) {
    const events = numberVector(`${fn} uncensored`, sample.uncensored);
    const right = sample.right !== undefined ? numberVector(`${fn} right`, sample.right) : [];
    return { events, all: [...events, ...right] };
  }
  const events = numberVector(fn, sample);
  return { events, all: events };
}

/**
 * Two-sample Mantel-Haenszel log-rank survival test (`scipy.stats.logrank`).
 *
 * Accepts uncensored arrays or right-censored `{ uncensored, right }` sample objects.
 *
 * @param x - First group survival times (uncensored array or {@link CensoredSample})
 * @param y - Second group survival times (uncensored array or {@link CensoredSample})
 * @param opts - Optional `{ alternative?: 'two-sided' | 'less' | 'greater' }`
 * @returns A {@link LogRankResult} with `{ statistic, pValue }`
 */
export function logrank(
  x: DistNumericSeq | CensoredSample,
  y: DistNumericSeq | CensoredSample,
  opts?: SurvivalLogRankOptions
): SurvivalLogRankResult {
  let alternative: 'two-sided' | 'less' | 'greater' = 'two-sided';
  if (opts !== undefined) {
    if (!isPlainObject(opts)) throw new TypeError('logrank: options must be a plain object');
    assertAllowedKeys('logrank', opts, LOGRANK_KEYS);
    if (opts.alternative !== undefined) {
      if (
        opts.alternative !== 'two-sided' &&
        opts.alternative !== 'less' &&
        opts.alternative !== 'greater'
      ) {
        throw new TypeError(`logrank: invalid alternative "${String(opts.alternative)}"`);
      }
      alternative = opts.alternative;
    }
  }
  const gx = unpackCensored('logrank x', x);
  const gy = unpackCensored('logrank y', y);
  if (gx.all.length === 0 || gy.all.length === 0) {
    throw new RangeError('logrank: both samples must be non-empty');
  }
  if (hasNaN(gx.all) || hasNaN(gy.all)) {
    return { statistic: NaN, pValue: NaN };
  }

  const times = [...new Set([...gx.events, ...gy.events])].sort((a, b) => a - b);
  let num = 0;
  let variance = 0;
  for (const t of times) {
    let n1 = 0;
    let n2 = 0;
    let d1 = 0;
    let d2 = 0;
    for (const v of gx.all) if (v >= t) n1++;
    for (const v of gy.all) if (v >= t) n2++;
    for (const v of gx.events) if (v === t) d1++;
    for (const v of gy.events) if (v === t) d2++;
    const nt = n1 + n2;
    const dt = d1 + d2;
    if (nt <= 0) continue;
    const e1 = (n1 * dt) / nt;
    num += d1 - e1;
    if (nt > 1) {
      variance += (n1 * n2 * dt * (nt - dt)) / (nt * nt * (nt - 1));
    }
  }
  if (variance <= 0) return { statistic: NaN, pValue: NaN };
  const z = num / Math.sqrt(variance);
  let pValue: number;
  if (alternative === 'two-sided') {
    pValue = erfcSelfContained(Math.abs(z) / Math.SQRT2);
  } else if (alternative === 'greater') {
    pValue = 0.5 * erfcSelfContained(z / Math.SQRT2);
  } else {
    pValue = 0.5 * erfcSelfContained(-z / Math.SQRT2);
  }
  return { statistic: z, pValue };
}

// ============================================================================
// Row 42: make_distribution (SciPy 1.18.1 parity)
// ============================================================================

/** Built-in continuous distribution family names supported by {@link make_distribution}. */
export type BuiltinDistFamily =
  | 'norm'
  | 'normal'
  | 'expon'
  | 'exponential'
  | 'gamma'
  | 'beta'
  | 'uniform'
  | 't'
  | 'chi2'
  | 'f'
  | 'weibull'
  | 'weibull_min'
  | 'lognorm'
  | 'gumbel'
  | 'pareto'
  | 'rayleigh'
  | 'triang'
  | 'invgauss';

/** Custom continuous distribution specification for {@link make_distribution}. */
export interface CustomDistributionSpec {
  pdf: (x: number) => number;
  cdf?: (x: number) => number;
  quantile?: (p: number) => number;
  support?: readonly [number, number];
}

/** Parameters passed to a factory returned by {@link make_distribution}. */
export interface MakeDistParams {
  loc?: number;
  scale?: number;
  a?: number;
  b?: number;
  c?: number;
  df?: number;
  d1?: number;
  d2?: number;
  shape?: number;
  rate?: number;
  mu?: number;
  sigma?: number;
  s?: number;
  k?: number;
  lambda?: number;
  xm?: number;
}

function shiftScaleDist(base: Distribution, loc: number, scale: number): ExtendedDistribution {
  if (!Number.isFinite(loc) || !Number.isFinite(scale) || scale <= 0) {
    throw new RangeError('make_distribution: loc must be finite and scale must be positive');
  }
  const pdf = (x: number): number => base.pdf((x - loc) / scale) / scale;
  const cdf = (x: number): number => base.cdf((x - loc) / scale);
  const quantile = (p: number): number => loc + scale * base.quantile(p);
  const mean = loc + scale * base.mean;
  const variance = scale * scale * base.variance;
  return wrapExtended(pdf, cdf, quantile, mean, variance);
}

/**
 * Create a standardized continuous distribution factory or instance (`scipy.stats.make_distribution`).
 *
 * - Pass a built-in family name (`'norm'`, `'gamma'`, `'beta'`, `'expon'`, `'t'`, `'chi2'`, etc.)
 *   to obtain a callable factory `(params?: MakeDistParams) => ExtendedDistribution`.
 * - Pass a {@link CustomDistributionSpec} (`{ pdf, cdf?, quantile?, support? }`) to construct an
 *   {@link ExtendedDistribution} directly (automatically deriving CDF/quantile/moments when omitted).
 *
 * @param spec - Built-in family name or custom distribution specification
 * @returns A distribution factory function (for built-in names) or an {@link ExtendedDistribution}
 */
export function make_distribution(
  spec: BuiltinDistFamily
): (params?: MakeDistParams) => ExtendedDistribution;
export function make_distribution(spec: CustomDistributionSpec): ExtendedDistribution;
export function make_distribution(
  spec: BuiltinDistFamily | CustomDistributionSpec
): ((params?: MakeDistParams) => ExtendedDistribution) | ExtendedDistribution {
  if (typeof spec === 'string') {
    const key = spec.toLowerCase();
    return (params: MakeDistParams = {}): ExtendedDistribution => {
      const loc = params.loc ?? 0;
      const scale = params.scale ?? 1;
      switch (key) {
        case 'norm':
        case 'normal':
          return shiftScaleDist(normalDist(params.mu ?? 0, params.sigma ?? 1), loc, scale);
        case 'expon':
        case 'exponential':
          return shiftScaleDist(exponentialDist(params.rate ?? 1), loc, scale);
        case 'gamma': {
          const a = params.a ?? params.shape ?? 1;
          const base = params.rate !== undefined ? gammaDist(a, params.rate) : gammaDist(a, 1);
          return shiftScaleDist(base, loc, scale);
        }
        case 'beta':
          return shiftScaleDist(betaDist(params.a ?? 1, params.b ?? 1), loc, scale);
        case 'uniform':
          return shiftScaleDist(uniformDist(params.a ?? 0, params.b ?? 1), loc, scale);
        case 't':
          return shiftScaleDist(tDist(params.df ?? 1), loc, scale);
        case 'chi2':
          return shiftScaleDist(chiSquaredDist(params.df ?? 1), loc, scale);
        case 'f':
          return shiftScaleDist(fDist(params.d1 ?? 1, params.d2 ?? 1), loc, scale);
        case 'weibull':
        case 'weibull_min':
          return shiftScaleDist(
            weibullDist(params.c ?? params.k ?? 1, params.lambda ?? 1),
            loc,
            scale
          );
        case 'lognorm':
          return shiftScaleDist(
            logNormalDist(params.mu ?? 0, params.s ?? params.sigma ?? 1),
            loc,
            scale
          );
        case 'gumbel':
          return shiftScaleDist(gumbelDist(params.mu ?? 0, params.b ?? 1), loc, scale);
        case 'pareto':
          return shiftScaleDist(paretoDist(params.b ?? 1, params.xm ?? 1), loc, scale);
        case 'rayleigh':
          return shiftScaleDist(rayleighDist(params.sigma ?? 1), loc, scale);
        case 'triang':
          return shiftScaleDist(
            triangularDist(params.a ?? 0, params.c ?? 0.5, params.b ?? 1),
            loc,
            scale
          );
        case 'invgauss':
          return shiftScaleDist(invGaussDist(params.mu ?? 1, params.lambda ?? 1), loc, scale);
        default:
          throw new TypeError(`make_distribution: unknown family "${spec}"`);
      }
    };
  }

  if (!isPlainObject(spec) || typeof spec.pdf !== 'function') {
    throw new TypeError('make_distribution: expected a family name or { pdf } specification');
  }
  const pdf = spec.pdf;
  const [loSup, hiSup] = spec.support ?? [-Infinity, Infinity];
  if (loSup >= hiSup) throw new RangeError('make_distribution: support must satisfy lo < hi');

  const cdf: (x: number) => number =
    spec.cdf ??
    ((x: number): number => {
      if (Number.isNaN(x)) return NaN;
      if (x <= loSup) return 0;
      if (x >= hiSup) return 1;
      if (Number.isFinite(loSup)) {
        return Math.max(0, Math.min(1, compositeGL(pdf, loSup, x, 32)));
      }
      // Integrate from -Inf to x via t in (0, 1): u = x - t/(1-t)
      const val = integratePositiveLine((d) => pdf(x - d), 1, 40);
      return Math.max(0, Math.min(1, val));
    });

  const quantile: (p: number) => number =
    spec.quantile ??
    ((p: number): number => {
      if (Number.isNaN(p) || p < 0 || p > 1) return NaN;
      if (p === 0) return loSup;
      if (p === 1) return hiSup;
      return invertCdfBisect(cdf, p, loSup, hiSup);
    });

  let mean: number;
  let second: number;
  if (Number.isFinite(loSup) && Number.isFinite(hiSup)) {
    mean = compositeGL((x) => x * pdf(x), loSup, hiSup, 48);
    second = compositeGL((x) => x * x * pdf(x), loSup, hiSup, 48);
  } else if (Number.isFinite(loSup)) {
    mean = integratePositiveLine((d) => (loSup + d) * pdf(loSup + d), 1, 64);
    second = integratePositiveLine((d) => (loSup + d) * (loSup + d) * pdf(loSup + d), 1, 64);
  } else {
    mean = integrateRealLine((x) => x * pdf(x), 0, 1, 64);
    second = integrateRealLine((x) => x * x * pdf(x), 0, 1, 64);
  }
  const variance = Math.max(0, second - mean * mean);

  return wrapExtended(pdf, cdf, quantile, mean, variance);
}

// ============================================================================
// Row 47: mvsdist (SciPy 1.18.1 parity)
// ============================================================================

/** Bayesian posterior distribution returned in {@link MvsDistResult} (includes `.interval(alpha)`). */
export interface MvsPosteriorDist extends ExtendedDistribution {
  /** Equal-tailed credible interval at confidence level `alpha in (0, 1)`. */
  interval: (alpha: number) => [number, number];
}

/** Result of {@link mvsdist} (`scipy.stats.mvsdist`). */
export interface MvsDistResult {
  mean: MvsPosteriorDist;
  variance: MvsPosteriorDist;
  std: MvsPosteriorDist;
}

function attachInterval(dist: ExtendedDistribution): MvsPosteriorDist {
  return {
    ...dist,
    interval: (alpha: number): [number, number] => {
      if (typeof alpha !== 'number' || !Number.isFinite(alpha) || alpha <= 0 || alpha >= 1) {
        throw new RangeError(`mvsdist.interval: alpha must be in (0, 1) (got ${String(alpha)})`);
      }
      const tail = (1 - alpha) / 2;
      return [dist.quantile(tail), dist.quantile(1 - tail)];
    },
  };
}

/**
 * Bayesian posterior distributions for the mean, variance, and standard deviation
 * under a non-informative Jeffreys prior (`scipy.stats.mvsdist`).
 *
 * Requires at least 4 observations for finite variance posterior moments (`n >= 2` for mean).
 *
 * @param data - Numeric sample (length >= 2)
 * @returns An {@link MvsDistResult} containing `{ mean, variance, std }` posterior distributions
 */
export function mvsdist(data: DistNumericSeq): MvsDistResult {
  const a = numberVector('mvsdist', data);
  const n = a.length;
  if (n < 2) throw new RangeError(`mvsdist: need at least 2 observations (got ${n})`);
  if (hasNaN(a)) throw new RangeError('mvsdist: data must not contain NaN');

  let xbar = 0;
  for (let i = 0; i < n; i++) xbar += a[i];
  xbar /= n;
  let S2 = 0;
  for (let i = 0; i < n; i++) {
    const d = a[i] - xbar;
    S2 += d * d;
  }
  if (S2 <= 0) throw new RangeError('mvsdist: sample variance must be positive');

  // 1. Posterior for mean: Student-t(df = n - 1, loc = xbar, scale = sqrt(S2 / (n * (n - 1))))
  const df = n - 1;
  const meanScale = Math.sqrt(S2 / (n * df));
  const tBase = tDist(df);
  const meanDist = attachInterval(
    wrapExtended(
      (x) => tBase.pdf((x - xbar) / meanScale) / meanScale,
      (x) => studentTCDF((x - xbar) / meanScale, df),
      (p) => xbar + meanScale * studentTQuantile(p, df),
      xbar,
      df > 2 ? (meanScale * meanScale * df) / (df - 2) : Infinity
    )
  );

  // 2. Posterior for variance: InvGamma(alpha = (n - 1)/2, scale = S2 / 2)
  // pdf(v) = (beta^alpha / Gamma(alpha)) * v^(-alpha - 1) * exp(-beta / v)
  // cdf(v) = Q(alpha, beta / v) = gammaincpScalar(alpha, beta / v)
  // quantile(p) = beta / gammaQuantile(1 - p, alpha, 1)
  const alpha = df / 2;
  const beta = S2 / 2;
  const logNormIG = alpha * Math.log(beta) - _lgamma(alpha);
  const igPdf = (v: number): number => {
    if (Number.isNaN(v)) return NaN;
    if (v <= 0 || !Number.isFinite(v)) return 0;
    return Math.exp(logNormIG - (alpha + 1) * Math.log(v) - beta / v);
  };
  const igCdf = (v: number): number => {
    if (Number.isNaN(v)) return NaN;
    if (v <= 0) return 0;
    if (v === Infinity) return 1;
    return gammaincpScalar(alpha, beta / v);
  };
  const igQuantile = (p: number): number => {
    if (Number.isNaN(p) || p < 0 || p > 1) return NaN;
    if (p === 0) return 0;
    if (p === 1) return Infinity;
    return beta / gammaQuantile(1 - p, alpha, 1);
  };
  const varMean = alpha > 1 ? beta / (alpha - 1) : Infinity;
  const varVar = alpha > 2 ? (beta * beta) / ((alpha - 1) * (alpha - 1) * (alpha - 2)) : Infinity;
  const varianceDist = attachInterval(wrapExtended(igPdf, igCdf, igQuantile, varMean, varVar));

  // 3. Posterior for std: S = sqrt(V) where V ~ InvGamma(alpha, beta)
  const stdPdf = (s: number): number => {
    if (Number.isNaN(s)) return NaN;
    if (s <= 0 || !Number.isFinite(s)) return 0;
    return 2 * s * igPdf(s * s);
  };
  const stdCdf = (s: number): number => {
    if (Number.isNaN(s)) return NaN;
    if (s <= 0) return 0;
    if (s === Infinity) return 1;
    return igCdf(s * s);
  };
  const stdQuantile = (p: number): number => {
    if (Number.isNaN(p) || p < 0 || p > 1) return NaN;
    if (p === 0) return 0;
    if (p === 1) return Infinity;
    return Math.sqrt(igQuantile(p));
  };
  const stdMean =
    alpha > 0.5 ? Math.sqrt(beta) * Math.exp(_lgamma(alpha - 0.5) - _lgamma(alpha)) : Infinity;
  const stdVar = alpha > 1 ? varMean - stdMean * stdMean : Infinity;
  const stdDist = attachInterval(wrapExtended(stdPdf, stdCdf, stdQuantile, stdMean, stdVar));

  return { mean: meanDist, variance: varianceDist, std: stdDist };
}

// ============================================================================
// Row 51: order_statistic (SciPy 1.18.1 parity)
// ============================================================================

/**
 * Distribution of the `r`-th order statistic `X_(r)` from `n` i.i.d. draws of `dist`
 * (`scipy.stats.order_statistic`).
 *
 * Uses exact Beta-transformed CDF `I_{F(x)}(r, n - r + 1)`, exact quantile
 * `Q_X(I^-1_p(r, n - r + 1))`, and high-precision quadrature for `mean` and `variance`.
 *
 * @param dist - Parent continuous {@link Distribution} `X`
 * @param r - 1-based rank (`1 <= r <= n`)
 * @param n - Sample size (`n >= 1`)
 * @returns An {@link ExtendedDistribution} for the `r`-th order statistic
 */
export function order_statistic(
  dist: Distribution | ExtendedDistribution,
  r: number,
  n: number
): ExtendedDistribution {
  if (!isDistribution(dist)) {
    throw new TypeError('order_statistic: expected a Distribution object');
  }
  if (!Number.isInteger(n) || n < 1) {
    throw new RangeError(`order_statistic: n must be a positive integer (got ${String(n)})`);
  }
  if (!Number.isInteger(r) || r < 1 || r > n) {
    throw new RangeError(`order_statistic: r must be an integer in [1, ${n}] (got ${String(r)})`);
  }
  const a = r;
  const b = n - r + 1;
  const logCoeff = _lgamma(n + 1) - _lgamma(a) - _lgamma(b);

  const pdf = (x: number): number => {
    if (Number.isNaN(x)) return NaN;
    const fx = dist.pdf(x);
    if (fx <= 0 || !Number.isFinite(fx)) return 0;
    const u = dist.cdf(x);
    if (u <= 0) return a === 1 ? n * fx : 0;
    if (u >= 1) return b === 1 ? n * fx : 0;
    return Math.exp(logCoeff + (a - 1) * Math.log(u) + (b - 1) * Math.log(1 - u)) * fx;
  };
  const cdf = (x: number): number => {
    if (Number.isNaN(x)) return NaN;
    const u = dist.cdf(x);
    if (u <= 0) return 0;
    if (u >= 1) return 1;
    return betaincScalar(a, b, u);
  };
  const quantile = (p: number): number => {
    if (Number.isNaN(p) || p < 0 || p > 1) return NaN;
    if (p === 0) return dist.quantile(0);
    if (p === 1) return dist.quantile(1);
    return dist.quantile(betaQuantile(p, a, b));
  };

  // Integrate E[X_(r)] and E[X_(r)^2] cleanly in u-space via u = F(x) ~ Beta(a, b):
  // E[g(X_(r))] = int_0^1 g(Q_X(u)) * BetaPDF(u; a, b) du
  const eps = 1e-12;
  const betaPdf = (u: number): number =>
    Math.exp(logCoeff + (a - 1) * Math.log(u) + (b - 1) * Math.log(1 - u));
  const mean = compositeGL(
    (u) => {
      const q = dist.quantile(u);
      return Number.isFinite(q) ? q * betaPdf(u) : 0;
    },
    eps,
    1 - eps,
    64
  );
  const second = compositeGL(
    (u) => {
      const q = dist.quantile(u);
      return Number.isFinite(q) ? q * q * betaPdf(u) : 0;
    },
    eps,
    1 - eps,
    64
  );
  const variance = Math.max(0, second - mean * mean);

  return wrapExtended(pdf, cdf, quantile, mean, variance);
}

// ============================================================================
// Row 80: sobol_indices (SciPy 1.18.1 Saltelli 2010 parity)
// ============================================================================

/** Options for {@link sobol_indices}. */
export interface SobolIndicesOptions {
  /** Base sample size `n` (default `1024`; total evaluations = `n * (d + 2)`). */
  n?: number;
  /** Deterministic PRNG seed (default `42`). */
  seed?: number;
}

/** Result of {@link sobol_indices} (`scipy.stats.sobol_indices`). */
export interface SobolIndicesResult {
  firstOrder: number[];
  totalOrder: number[];
  totalVariance: number;
  n: number;
}

const SOBOL_KEYS: ReadonlySet<string> = new Set(['n', 'seed']);

/**
 * Sobol global sensitivity indices (`scipy.stats.sobol_indices`, Saltelli 2010 estimator).
 *
 * Computes first-order (`firstOrder`) and total-effect (`totalOrder`) variance-based sensitivity
 * indices for `func(x)` over independent input distributions `dists`.
 *
 * @param func - Scalar model `f(x_1, ..., x_d) -> number` taking an array of length `d`
 * @param dists - Array of `d` independent input {@link Distribution} objects
 * @param opts - Optional `{ n, seed }`
 * @returns A {@link SobolIndicesResult} with `{ firstOrder, totalOrder, totalVariance, n }`
 */
export function sobol_indices(
  func: (x: readonly number[]) => number,
  dists: readonly (Distribution | ExtendedDistribution)[],
  opts?: SobolIndicesOptions
): SobolIndicesResult {
  if (typeof func !== 'function') {
    throw new TypeError('sobol_indices: func must be a function');
  }
  if (!Array.isArray(dists) || dists.length === 0) {
    throw new RangeError('sobol_indices: dists must be a non-empty array of Distribution objects');
  }
  for (const d of dists) {
    if (!isDistribution(d)) {
      throw new TypeError('sobol_indices: every entry of dists must be a Distribution');
    }
  }
  let n = 1024;
  let seed = 42;
  if (opts !== undefined) {
    if (!isPlainObject(opts)) throw new TypeError('sobol_indices: options must be a plain object');
    assertAllowedKeys('sobol_indices', opts, SOBOL_KEYS);
    if (opts.n !== undefined) {
      if (!Number.isInteger(opts.n) || opts.n < 8) {
        throw new RangeError('sobol_indices: n must be an integer >= 8');
      }
      n = opts.n;
    }
    if (opts.seed !== undefined) seed = opts.seed;
  }

  const d = dists.length;
  const rng = createRng(seed);

  // Stratified Latin-hypercube sampling for independent A and B matrices (low variance!)
  const drawLHS = (): number[][] => {
    const mat = Array.from({ length: n }, () => new Array<number>(d));
    for (let j = 0; j < d; j++) {
      const perm = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i--) {
        const k = Math.floor(rng() * (i + 1));
        const tmp = perm[i];
        perm[i] = perm[k];
        perm[k] = tmp;
      }
      for (let i = 0; i < n; i++) {
        const u = (perm[i] + rng()) / n;
        const clamped = Math.max(1e-12, Math.min(1 - 1e-12, u));
        mat[i][j] = dists[j].quantile(clamped);
      }
    }
    return mat;
  };

  const A = drawLHS();
  const B = drawLHS();
  const fA = new Float64Array(n);
  const fB = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    fA[i] = func(A[i]);
    fB[i] = func(B[i]);
  }

  // Pooled variance across fA and fB
  let meanAll = 0;
  for (let i = 0; i < n; i++) meanAll += fA[i] + fB[i];
  meanAll /= 2 * n;
  let varAll = 0;
  for (let i = 0; i < n; i++) {
    const da = fA[i] - meanAll;
    const db = fB[i] - meanAll;
    varAll += da * da + db * db;
  }
  varAll /= 2 * n;

  const firstOrder = new Array<number>(d);
  const totalOrder = new Array<number>(d);
  const rowBuf = new Array<number>(d);

  for (let j = 0; j < d; j++) {
    let s1Acc = 0;
    let stAcc = 0;
    for (let i = 0; i < n; i++) {
      // A_B^(j): all columns from A except column j from B
      for (let c = 0; c < d; c++) rowBuf[c] = c === j ? B[i][c] : A[i][c];
      const fAB = func(rowBuf);
      // Saltelli (2010) Table 2 estimators:
      // V_i = (1/n) * sum fB * (fAB - fA)
      // E_Ti = (1/(2n)) * sum (fA - fAB)^2
      s1Acc += fB[i] * (fAB - fA[i]);
      const diff = fA[i] - fAB;
      stAcc += diff * diff;
    }
    if (varAll === 0) {
      firstOrder[j] = 0;
      totalOrder[j] = 0;
    } else {
      firstOrder[j] = s1Acc / (n * varAll);
      totalOrder[j] = stAcc / (2 * n * varAll);
    }
  }

  return { firstOrder, totalOrder, totalVariance: varAll, n };
}

// ============================================================================
// Rows 8, 9, 22, 27, 68, 69, 88: Wolfram Reliability Importance Measures
// ============================================================================

/** Coherent reliability system structure specification. */
export type CoherentSystemSpec =
  | 'series'
  | 'parallel'
  | { kind: 'series'; n?: number }
  | { kind: 'parallel'; n?: number }
  | { kind: 'kOfN'; k: number; n?: number }
  | { kind: 'structure'; n: number; evaluate: (state: readonly number[]) => boolean | number }
  | { kind: 'minCutSets'; n: number; cutSets: readonly (readonly number[])[] };

/** Options for risk achievement / reduction importance measures. */
export interface RiskImportanceOptions {
  /**
   * `'ratio'` (default, matching Wolfram Language Risk Achievement Worth `F_S(0_i)/F_S`
   * and Risk Reduction Worth `F_S/F_S(1_i)`) or `'difference'` (`F_S(0_i) - F_S` / `F_S - F_S(1_i)`).
   */
  form?: 'ratio' | 'difference';
}

function resolveReliabilities(
  fn: string,
  reliabilitiesOrDists:
    readonly number[] | Float64Array | readonly (Distribution | ExtendedDistribution)[],
  t?: number
): number[] {
  if (
    Array.isArray(reliabilitiesOrDists) &&
    reliabilitiesOrDists.length > 0 &&
    isDistribution(reliabilitiesOrDists[0])
  ) {
    if (typeof t !== 'number' || !Number.isFinite(t) || t < 0) {
      throw new RangeError(
        `${fn}: time t must be a finite non-negative number when passing distributions`
      );
    }
    const dists = reliabilitiesOrDists as readonly (Distribution | ExtendedDistribution)[];
    return dists.map((d) => Math.max(0, Math.min(1, 1 - d.cdf(t))));
  }
  const probs = numberVector(fn, reliabilitiesOrDists as DistNumericSeq);
  if (probs.length === 0) throw new RangeError(`${fn}: component reliabilities must be non-empty`);
  for (const r of probs) {
    if (!Number.isFinite(r) || r < 0 || r > 1) {
      throw new RangeError(`${fn}: component reliabilities must be in [0, 1] (got ${r})`);
    }
  }
  return probs;
}

/** State function of a coherent system: whether it works for the component states 0 and 1. */
export function buildStructureEvaluator(
  fn: string,
  system: CoherentSystemSpec,
  n: number
): (state: readonly number[]) => boolean {
  if (system === 'series' || (isPlainObject(system) && system.kind === 'series')) {
    return (s) => s.every((v) => v === 1);
  }
  if (system === 'parallel' || (isPlainObject(system) && system.kind === 'parallel')) {
    return (s) => s.some((v) => v === 1);
  }
  if (isPlainObject(system) && system.kind === 'kOfN') {
    const k = system.k;
    if (!Number.isInteger(k) || k < 1 || k > n) {
      throw new RangeError(`${fn}: kOfN requires 1 <= k <= n (got k=${k}, n=${n})`);
    }
    return (s) => {
      let up = 0;
      for (const v of s) if (v === 1) up++;
      return up >= k;
    };
  }
  if (isPlainObject(system) && system.kind === 'structure') {
    if (system.n !== n) {
      throw new RangeError(
        `${fn}: structure n (${system.n}) does not match component count (${n})`
      );
    }
    return (s) => Boolean(system.evaluate(s));
  }
  if (isPlainObject(system) && system.kind === 'minCutSets') {
    if (system.n !== n) {
      throw new RangeError(
        `${fn}: minCutSets n (${system.n}) does not match component count (${n})`
      );
    }
    const cuts = system.cutSets;
    return (s) => {
      // System works iff NO minimal cut set has all its components failed
      for (const cut of cuts) {
        if (cut.every((idx) => s[idx] === 0)) return false;
      }
      return true;
    };
  }
  throw new TypeError(`${fn}: invalid system specification`);
}

function systemReliabilityExact(
  fn: string,
  system: CoherentSystemSpec,
  R: readonly number[]
): number {
  const n = R.length;
  if (system === 'series' || (isPlainObject(system) && system.kind === 'series')) {
    let prod = 1;
    for (const r of R) prod *= r;
    return prod;
  }
  if (system === 'parallel' || (isPlainObject(system) && system.kind === 'parallel')) {
    let failProd = 1;
    for (const r of R) failProd *= 1 - r;
    return 1 - failProd;
  }
  if (isPlainObject(system) && system.kind === 'kOfN') {
    const k = system.k;
    if (!Number.isInteger(k) || k < 1 || k > n) {
      throw new RangeError(`${fn}: kOfN requires 1 <= k <= n`);
    }
    // Exact O(n^2) DP for probability that at least k components work
    const dp = new Float64Array(n + 1);
    dp[0] = 1;
    for (let i = 0; i < n; i++) {
      const ri = R[i];
      const fi = 1 - ri;
      for (let j = i + 1; j >= 1; j--) {
        dp[j] = dp[j] * fi + dp[j - 1] * ri;
      }
      dp[0] *= fi;
    }
    let up = 0;
    for (let j = k; j <= n; j++) up += dp[j];
    return up;
  }
  if (n > 20) {
    throw new RangeError(
      `${fn}: general Boolean structure supports up to 20 components (got ${n})`
    );
  }
  const phi = buildStructureEvaluator(fn, system, n);
  const state = new Array<number>(n).fill(0);
  const totalStates = 1 << n;
  let rel = 0;
  for (let mask = 0; mask < totalStates; mask++) {
    let prob = 1;
    for (let i = 0; i < n; i++) {
      const up = (mask >> i) & 1;
      state[i] = up;
      prob *= up === 1 ? R[i] : 1 - R[i];
    }
    if (phi(state)) rel += prob;
  }
  return rel;
}

function reliabilityAtPin(
  fn: string,
  system: CoherentSystemSpec,
  R: readonly number[],
  idx: number,
  pinned: 0 | 1
): number {
  const copy = R.slice();
  copy[idx] = pinned;
  return systemReliabilityExact(fn, system, copy);
}

/**
 * Criticality failure importance for every component (Wolfram `CriticalityFailureImportance`).
 *
 * `I_i^CF = I_i^B * F_i / F_S`, the conditional probability that component `i` caused
 * system failure given that the system has failed.
 *
 * @param system - Coherent system specification
 * @param reliabilitiesOrDists - Component reliabilities `R_i in [0, 1]` or lifetime distributions
 * @param t - Evaluation time (required when passing distributions)
 * @returns Array of criticality failure importances, one per component
 */
export function CriticalityFailureImportance(
  system: CoherentSystemSpec,
  reliabilitiesOrDists:
    readonly number[] | Float64Array | readonly (Distribution | ExtendedDistribution)[],
  t?: number
): number[] {
  const R = resolveReliabilities('CriticalityFailureImportance', reliabilitiesOrDists, t);
  const Rs = systemReliabilityExact('CriticalityFailureImportance', system, R);
  const Fs = 1 - Rs;
  return R.map((ri, i) => {
    const birnbaum =
      reliabilityAtPin('CriticalityFailureImportance', system, R, i, 1) -
      reliabilityAtPin('CriticalityFailureImportance', system, R, i, 0);
    return Fs === 0 ? 0 : (birnbaum * (1 - ri)) / Fs;
  });
}

/**
 * Criticality success importance for every component (Wolfram `CriticalitySuccessImportance`).
 *
 * `I_i^CS = I_i^B * R_i / R_S`.
 *
 * @param system - Coherent system specification
 * @param reliabilitiesOrDists - Component reliabilities `R_i in [0, 1]` or lifetime distributions
 * @param t - Evaluation time (required when passing distributions)
 * @returns Array of criticality success importances, one per component
 */
export function CriticalitySuccessImportance(
  system: CoherentSystemSpec,
  reliabilitiesOrDists:
    readonly number[] | Float64Array | readonly (Distribution | ExtendedDistribution)[],
  t?: number
): number[] {
  const R = resolveReliabilities('CriticalitySuccessImportance', reliabilitiesOrDists, t);
  const Rs = systemReliabilityExact('CriticalitySuccessImportance', system, R);
  return R.map((ri, i) => {
    const birnbaum =
      reliabilityAtPin('CriticalitySuccessImportance', system, R, i, 1) -
      reliabilityAtPin('CriticalitySuccessImportance', system, R, i, 0);
    return Rs === 0 ? 0 : (birnbaum * ri) / Rs;
  });
}

function extractMinimalCutSets(fn: string, system: CoherentSystemSpec, n: number): number[][] {
  if (system === 'series' || (isPlainObject(system) && system.kind === 'series')) {
    return Array.from({ length: n }, (_, i) => [i]);
  }
  if (system === 'parallel' || (isPlainObject(system) && system.kind === 'parallel')) {
    return [Array.from({ length: n }, (_, i) => i)];
  }
  if (isPlainObject(system) && system.kind === 'minCutSets') {
    return system.cutSets.map((c) => Array.from(c));
  }
  if (n > 16) {
    throw new RangeError(`${fn}: minimal cut-set extraction supports up to 16 components`);
  }
  const phi = buildStructureEvaluator(fn, system, n);
  const failMasks: number[] = [];
  const state = new Array<number>(n);
  const total = 1 << n;
  // A bit mask of FAILED components: bit i = 1 means component i failed (state[i] = 0)
  for (let failMask = 1; failMask < total; failMask++) {
    for (let i = 0; i < n; i++) state[i] = (failMask >> i) & 1 ? 0 : 1;
    if (!phi(state)) failMasks.push(failMask);
  }
  // Keep inclusion-minimal failure sets
  const minMasks: number[] = [];
  for (const m of failMasks) {
    let minimal = true;
    for (const sub of failMasks) {
      if (sub !== m && (sub & m) === sub) {
        minimal = false;
        break;
      }
    }
    if (minimal) minMasks.push(m);
  }
  return minMasks.map((m) => {
    const cut: number[] = [];
    for (let i = 0; i < n; i++) if ((m >> i) & 1) cut.push(i);
    return cut;
  });
}

/**
 * Fussell-Vesely component importance (Wolfram `FussellVeselyImportance`).
 *
 * `I_i^FV = P(at least one minimal cut set containing i has failed) / F_S`.
 *
 * @param system - Coherent system specification
 * @param reliabilitiesOrDists - Component reliabilities `R_i in [0, 1]` or lifetime distributions
 * @param t - Evaluation time (required when passing distributions)
 * @returns Array of Fussell-Vesely importances, one per component
 */
export function FussellVeselyImportance(
  system: CoherentSystemSpec,
  reliabilitiesOrDists:
    readonly number[] | Float64Array | readonly (Distribution | ExtendedDistribution)[],
  t?: number
): number[] {
  const R = resolveReliabilities('FussellVeselyImportance', reliabilitiesOrDists, t);
  const n = R.length;
  const Fs = 1 - systemReliabilityExact('FussellVeselyImportance', system, R);
  if (Fs === 0) return R.map(() => 0);

  // Fast closed-form for series & parallel
  if (system === 'series' || (isPlainObject(system) && system.kind === 'series')) {
    return R.map((ri) => (1 - ri) / Fs);
  }
  if (system === 'parallel' || (isPlainObject(system) && system.kind === 'parallel')) {
    return R.map(() => 1);
  }

  const cuts = extractMinimalCutSets('FussellVeselyImportance', system, n);
  const totalStates = 1 << n;
  const numProb = new Float64Array(n);
  for (let failMask = 1; failMask < totalStates; failMask++) {
    let prob = 1;
    for (let i = 0; i < n; i++) {
      prob *= (failMask >> i) & 1 ? 1 - R[i] : R[i];
    }
    for (let comp = 0; comp < n; comp++) {
      if (((failMask >> comp) & 1) === 0) continue;
      let hit = false;
      for (const cut of cuts) {
        if (!cut.includes(comp)) continue;
        if (cut.every((idx) => ((failMask >> idx) & 1) === 1)) {
          hit = true;
          break;
        }
      }
      if (hit) numProb[comp] += prob;
    }
  }
  return Array.from(numProb, (p) => p / Fs);
}

/**
 * Improvement potential importance for every component (Wolfram `ImprovementImportance`).
 *
 * `I_i^Imp = R_S(1_i, R) - R_S(R)`, the increase in system reliability when component `i`
 * is replaced by a perfectly reliable component.
 *
 * @param system - Coherent system specification
 * @param reliabilitiesOrDists - Component reliabilities `R_i in [0, 1]` or lifetime distributions
 * @param t - Evaluation time (required when passing distributions)
 * @returns Array of improvement importances, one per component
 */
export function ImprovementImportance(
  system: CoherentSystemSpec,
  reliabilitiesOrDists:
    readonly number[] | Float64Array | readonly (Distribution | ExtendedDistribution)[],
  t?: number
): number[] {
  const R = resolveReliabilities('ImprovementImportance', reliabilitiesOrDists, t);
  const Rs = systemReliabilityExact('ImprovementImportance', system, R);
  return R.map((_, i) => reliabilityAtPin('ImprovementImportance', system, R, i, 1) - Rs);
}

/**
 * Risk achievement importance / worth for every component (Wolfram `RiskAchievementImportance`).
 *
 * Defaults to the ratio form `F_S(0_i, R) / F_S(R)` (Risk Achievement Worth, Wolfram default);
 * pass `{ form: 'difference' }` for `F_S(0_i, R) - F_S(R)`.
 *
 * @param system - Coherent system specification
 * @param reliabilitiesOrDists - Component reliabilities `R_i in [0, 1]` or lifetime distributions
 * @param tOrOpts - Evaluation time `t` (with distributions) or {@link RiskImportanceOptions}
 * @param optsArg - Optional {@link RiskImportanceOptions} when `t` is passed as 3rd argument
 * @returns Array of risk achievement importances, one per component
 */
export function RiskAchievementImportance(
  system: CoherentSystemSpec,
  reliabilitiesOrDists:
    readonly number[] | Float64Array | readonly (Distribution | ExtendedDistribution)[],
  tOrOpts?: number | RiskImportanceOptions,
  optsArg?: RiskImportanceOptions
): number[] {
  const t = typeof tOrOpts === 'number' ? tOrOpts : undefined;
  const opts = isPlainObject(tOrOpts) ? tOrOpts : optsArg;
  const form = opts?.form ?? 'ratio';
  if (form !== 'ratio' && form !== 'difference') {
    throw new TypeError(`RiskAchievementImportance: form must be 'ratio' or 'difference'`);
  }
  const R = resolveReliabilities('RiskAchievementImportance', reliabilitiesOrDists, t);
  const Fs = 1 - systemReliabilityExact('RiskAchievementImportance', system, R);
  return R.map((_, i) => {
    const fFail = 1 - reliabilityAtPin('RiskAchievementImportance', system, R, i, 0);
    if (form === 'difference') return fFail - Fs;
    return Fs === 0 ? Infinity : fFail / Fs;
  });
}

/**
 * Risk reduction importance / worth for every component (Wolfram `RiskReductionImportance`).
 *
 * Defaults to the ratio form `F_S(R) / F_S(1_i, R)` (Risk Reduction Worth, Wolfram default);
 * pass `{ form: 'difference' }` for `F_S(R) - F_S(1_i, R)`.
 *
 * @param system - Coherent system specification
 * @param reliabilitiesOrDists - Component reliabilities `R_i in [0, 1]` or lifetime distributions
 * @param tOrOpts - Evaluation time `t` (with distributions) or {@link RiskImportanceOptions}
 * @param optsArg - Optional {@link RiskImportanceOptions} when `t` is passed as 3rd argument
 * @returns Array of risk reduction importances, one per component
 */
export function RiskReductionImportance(
  system: CoherentSystemSpec,
  reliabilitiesOrDists:
    readonly number[] | Float64Array | readonly (Distribution | ExtendedDistribution)[],
  tOrOpts?: number | RiskImportanceOptions,
  optsArg?: RiskImportanceOptions
): number[] {
  const t = typeof tOrOpts === 'number' ? tOrOpts : undefined;
  const opts = isPlainObject(tOrOpts) ? tOrOpts : optsArg;
  const form = opts?.form ?? 'ratio';
  if (form !== 'ratio' && form !== 'difference') {
    throw new TypeError(`RiskReductionImportance: form must be 'ratio' or 'difference'`);
  }
  const R = resolveReliabilities('RiskReductionImportance', reliabilitiesOrDists, t);
  const Fs = 1 - systemReliabilityExact('RiskReductionImportance', system, R);
  return R.map((_, i) => {
    const fPerf = 1 - reliabilityAtPin('RiskReductionImportance', system, R, i, 1);
    if (form === 'difference') return Fs - fPerf;
    return fPerf === 0 ? (Fs === 0 ? 1 : Infinity) : Fs / fPerf;
  });
}

/**
 * Structural component importance independent of component lifetime distributions
 * (Wolfram `StructuralImportance`).
 *
 * Equals Birnbaum importance evaluated at `R_j = 1/2` for all components: the fraction
 * of the `2^(n-1)` state vectors of the remaining components in which component `i` is critical.
 *
 * @param system - Coherent system specification
 * @param n - Number of components (optional if embedded in `system`)
 * @returns Array of structural importances in `[0, 1]`, one per component
 */
export function StructuralImportance(system: CoherentSystemSpec, n?: number): number[] {
  const count =
    n ??
    (isPlainObject(system) && 'n' in system && typeof system.n === 'number' ? system.n : undefined);
  if (count === undefined || !Number.isInteger(count) || count < 1) {
    throw new RangeError('StructuralImportance: component count n must be a positive integer');
  }
  const half = new Array<number>(count).fill(0.5);
  return half.map(
    (_, i) =>
      reliabilityAtPin('StructuralImportance', system, half, i, 1) -
      reliabilityAtPin('StructuralImportance', system, half, i, 0)
  );
}
