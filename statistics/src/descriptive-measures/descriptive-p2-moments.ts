/**
 * Descriptive statistics completion part 2 — moments, dispersion, frequency, quantiles, and clipping.
 *
 * Covers #1684 (`STAT-4-p2`) rows:
 * 2 (`ContraharmonicMean`), 10 (`cumfreq`), 18 (`expectile`), 19 (`FactorialMoment`),
 * 33 (`kstat`), 34 (`kstatvar`), 38 (`lmoment`), 46 (`MomentEvaluate`),
 * 50 (`obrientransform`), 57 (`PowerSymmetricPolynomial`), 62 (`QnDispersion`),
 * 64 (`QuartileDeviation`), 65 (`QuartileSkewness`), 67 (`relfreq`),
 * 70 (`scoreatpercentile`), 75 (`sigmaclip`), 79 (`SnDispersion`).
 *
 * @packageDocumentation
 */
import { hasNaN, numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import type { Distribution } from '../families/types.js';
import { _normalQuantileStd } from '../families/scalars.js';

/** Accepted 1-D numeric sequence input. */
export type NumericSeq = readonly number[] | Float64Array | VectorMatrix;

/** Wolfram parametric quantile specification `[[a, b], [c, d]]`. */
export type P2WolframQuantileParams = readonly [
  readonly [number, number],
  readonly [number, number],
];

const DEFAULT_WOLFRAM_QUARTILE_PARAMS: P2WolframQuantileParams = [
  [0.5, 0],
  [0, 1],
];

/** Exact asymptotic consistency constant for Rousseeuw-Croux Qn: `1 / (sqrt(2) * Phi^-1(5/8))`. */
const QN_ASYMPTOTIC_FACTOR = 1 / (Math.SQRT2 * _normalQuantileStd(0.625));

/** Standard Rousseeuw-Croux Sn asymptotic consistency factor. */
const SN_ASYMPTOTIC_FACTOR = 1.1926;

const QN_FINITE_FACTORS: Readonly<Record<number, number>> = {
  2: 0.399356,
  3: 0.99365,
  4: 0.51321,
  5: 0.84401,
  6: 0.6122,
  7: 0.85877,
  8: 0.66993,
  9: 0.87344,
  10: 0.72014,
  11: 0.88906,
  12: 0.75743,
};

const SN_FINITE_FACTORS: Readonly<Record<number, number>> = {
  2: 0.743,
  3: 1.851,
  4: 0.954,
  5: 1.351,
  6: 0.993,
  7: 1.198,
  8: 1.005,
  9: 1.131,
};

/** 16-point Gauss-Legendre nodes on `[-1, 1]` for distribution moment quadrature. */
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

function isDistributionLike(v: unknown): v is Distribution {
  return (
    v !== null &&
    typeof v === 'object' &&
    'cdf' in v &&
    typeof v.cdf === 'function' &&
    'quantile' in v &&
    typeof v.quantile === 'function'
  );
}

function isPlainObject(v: unknown): v is object {
  return v !== null && typeof v === 'object' && !Array.isArray(v) && !ArrayBuffer.isView(v);
}

function assertAllowedKeys(fn: string, obj: object, allowed: ReadonlySet<string>): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) throw new TypeError(`${fn}: unknown option "${key}"`);
  }
}

function sortedCopy(a: readonly number[]): number[] {
  return a.slice().sort((u, v) => u - v);
}

function wolframQuantileAt(
  sorted: readonly number[],
  q: number,
  params: P2WolframQuantileParams
): number {
  const n = sorted.length;
  if (n === 0) return NaN;
  if (n === 1) return sorted[0];
  const [[a, b], [c, d]] = params;
  const pos = a + (n + b) * q;
  if (pos <= 1) return sorted[0];
  if (pos >= n) return sorted[n - 1];
  const k = Math.floor(pos);
  const f = pos - k;
  const xk = sorted[k - 1];
  const xk1 = sorted[k];
  const weight = f === 0 ? 0 : c + d * f;
  return xk + (xk1 - xk) * weight;
}

function assertValidWolframParams(fn: string, params: unknown): P2WolframQuantileParams {
  if (
    !Array.isArray(params) ||
    params.length !== 2 ||
    !Array.isArray(params[0]) ||
    !Array.isArray(params[1]) ||
    params[0].length !== 2 ||
    params[1].length !== 2
  ) {
    throw new TypeError(`${fn}: params must be a [[a, b], [c, d]] pair of numeric pairs`);
  }
  const a = params[0][0];
  const b = params[0][1];
  const c = params[1][0];
  const d = params[1][1];
  if (
    typeof a !== 'number' ||
    typeof b !== 'number' ||
    typeof c !== 'number' ||
    typeof d !== 'number' ||
    !Number.isFinite(a) ||
    !Number.isFinite(b) ||
    !Number.isFinite(c) ||
    !Number.isFinite(d)
  ) {
    throw new TypeError(`${fn}: params entries must be finite numbers`);
  }
  return [
    [a, b],
    [c, d],
  ];
}

function expectOverDistribution(dist: Distribution, fn: (x: number) => number): number {
  const S = 26;
  const panels = 64;
  const h = (2 * S) / panels;
  let total = 0;
  for (let panel = 0; panel < panels; panel++) {
    const lo = -S + panel * h;
    const mid = lo + 0.5 * h;
    const half = 0.5 * h;
    let acc = 0;
    for (let i = 0; i < 16; i++) {
      const s = mid + half * GL16_X[i];
      const p = 1 / (1 + Math.exp(-s));
      const jac = p * (1 - p);
      if (jac <= 0) continue;
      const x = dist.quantile(p);
      if (Number.isFinite(x)) {
        const y = fn(x);
        if (Number.isFinite(y)) acc += GL16_W[i] * y * jac;
      }
    }
    total += half * acc;
  }
  return total;
}

// ============================================================================
// Row 2: ContraharmonicMean
// ============================================================================

/** Options for {@link ContraharmonicMean}. */
export interface ContraharmonicMeanOptions {
  /** Optional non-negative observation weights. */
  weights?: readonly number[] | Float64Array;
  /** Generalized Lehmer / contraharmonic order `p` (default `2`, i.e., `sum(x^2) / sum(x)`). */
  order?: number;
}

const CONTRAHARMONIC_KEYS: ReadonlySet<string> = new Set(['weights', 'order']);

/**
 * Contraharmonic mean: `sum(x_i^2) / sum(x_i)` (Wolfram `ContraharmonicMean`).
 *
 * When `order` (`p`) is supplied, evaluates the generalized contraharmonic (Lehmer) mean
 * `sum(w_i x_i^p) / sum(w_i x_i^(p-1))`.
 *
 * @param x - Non-empty numeric sample
 * @param opts - Optional `{ weights, order }`
 * @returns Contraharmonic mean (or `NaN` when the denominator is zero or NaN is present)
 * @throws RangeError when `x` is empty or `weights`/`order` is invalid
 * @throws TypeError when `opts` has unknown keys or invalid types
 */
export function ContraharmonicMean(x: NumericSeq, opts?: ContraharmonicMeanOptions): number {
  const a = numberVector('ContraharmonicMean', x);
  if (a.length === 0) throw new RangeError('ContraharmonicMean: input must be non-empty');
  let weights: number[] | undefined;
  let order = 2;
  if (opts !== undefined) {
    if (!isPlainObject(opts))
      throw new TypeError('ContraharmonicMean: options must be a plain object');
    assertAllowedKeys('ContraharmonicMean', opts, CONTRAHARMONIC_KEYS);
    if (opts.weights !== undefined) {
      weights = numberVector('ContraharmonicMean weights', opts.weights);
      if (weights.length !== a.length) {
        throw new RangeError('ContraharmonicMean: weights length must match data length');
      }
      for (const w of weights) {
        if (!Number.isFinite(w) || w < 0) {
          throw new RangeError('ContraharmonicMean: weights must be finite and non-negative');
        }
      }
    }
    if (opts.order !== undefined) {
      if (typeof opts.order !== 'number' || !Number.isFinite(opts.order)) {
        throw new RangeError('ContraharmonicMean: order must be a finite number');
      }
      order = opts.order;
    }
  }
  if (hasNaN(a)) return NaN;
  let num = 0;
  let den = 0;
  if (order === 2) {
    if (weights) {
      for (let i = 0; i < a.length; i++) {
        num += weights[i] * a[i] * a[i];
        den += weights[i] * a[i];
      }
    } else {
      for (let i = 0; i < a.length; i++) {
        num += a[i] * a[i];
        den += a[i];
      }
    }
  } else {
    for (let i = 0; i < a.length; i++) {
      const wi = weights ? weights[i] : 1;
      num += wi * Math.pow(a[i], order);
      den += wi * Math.pow(a[i], order - 1);
    }
  }
  if (den === 0) return NaN;
  return num / den;
}

// ============================================================================
// Rows 10 & 67: cumfreq and relfreq (SciPy parity)
// ============================================================================

/** Options for {@link cumfreq} and {@link relfreq}. */
export interface FreqHistogramOptions {
  /** Number of histogram bins (default `10`). */
  numbins?: number;
  /** Explicit `[lower, upper]` histogram bounds; when omitted, matches SciPy's auto-expanded limits. */
  defaultreallimits?: readonly [number, number] | null;
  /** Optional per-element weights. */
  weights?: readonly number[] | Float64Array | null;
}

/** Result of {@link cumfreq} (`scipy.stats.cumfreq`). */
export interface CumfreqResult {
  cumcount: number[];
  lowerlimit: number;
  binsize: number;
  extrapoints: number;
}

/** Result of {@link relfreq} (`scipy.stats.relfreq`). */
export interface RelfreqResult {
  frequency: number[];
  lowerlimit: number;
  binsize: number;
  extrapoints: number;
}

const FREQ_OPTION_KEYS: ReadonlySet<string> = new Set(['numbins', 'defaultreallimits', 'weights']);

function computeSciPyHist(
  fn: string,
  a: NumericSeq,
  numbinsOrOpts?: number | FreqHistogramOptions,
  defaultreallimitsArg?: readonly [number, number] | null,
  weightsArg?: readonly number[] | Float64Array | null
): {
  counts: number[];
  lowerlimit: number;
  binsize: number;
  extrapoints: number;
  totalWeight: number;
} {
  const vals = numberVector(fn, a);
  if (vals.length === 0) throw new RangeError(`${fn}: input must be non-empty`);
  let numbins = 10;
  let limits: readonly [number, number] | null | undefined = defaultreallimitsArg;
  let weightsRaw: readonly number[] | Float64Array | null | undefined = weightsArg;

  if (isPlainObject(numbinsOrOpts)) {
    assertAllowedKeys(fn, numbinsOrOpts, FREQ_OPTION_KEYS);
    if (numbinsOrOpts.numbins !== undefined) numbins = numbinsOrOpts.numbins;
    if (numbinsOrOpts.defaultreallimits !== undefined) limits = numbinsOrOpts.defaultreallimits;
    if (numbinsOrOpts.weights !== undefined) weightsRaw = numbinsOrOpts.weights;
  } else if (numbinsOrOpts !== undefined) {
    if (typeof numbinsOrOpts !== 'number') {
      throw new TypeError(`${fn}: numbins must be a positive integer`);
    }
    numbins = numbinsOrOpts;
  }

  if (!Number.isInteger(numbins) || numbins < 1) {
    throw new RangeError(`${fn}: numbins must be a positive integer`);
  }

  let weights: number[] | undefined;
  if (weightsRaw !== undefined && weightsRaw !== null) {
    weights = numberVector(`${fn} weights`, weightsRaw);
    if (weights.length !== vals.length) {
      throw new RangeError(`${fn}: weights length must match input length`);
    }
  }

  let lo: number;
  let hi: number;
  if (limits !== undefined && limits !== null) {
    if (!Array.isArray(limits) || limits.length !== 2) {
      throw new TypeError(`${fn}: defaultreallimits must be a [lower, upper] pair`);
    }
    lo = limits[0];
    hi = limits[1];
    if (
      typeof lo !== 'number' ||
      typeof hi !== 'number' ||
      !Number.isFinite(lo) ||
      !Number.isFinite(hi) ||
      lo >= hi
    ) {
      throw new RangeError(`${fn}: defaultreallimits must satisfy -Inf < lower < upper < Inf`);
    }
  } else {
    let vmin = Infinity;
    let vmax = -Infinity;
    for (const v of vals) {
      if (!Number.isFinite(v)) {
        throw new RangeError(`${fn}: input must be finite when defaultreallimits is omitted`);
      }
      if (v < vmin) vmin = v;
      if (v > vmax) vmax = v;
    }
    if (vmin === vmax) {
      lo = vmin - 0.5;
      hi = vmax + 0.5;
    } else if (numbins === 1) {
      lo = vmin;
      hi = vmax;
    } else {
      const s = (0.5 * (vmax - vmin)) / (numbins - 1);
      lo = vmin - s;
      hi = vmax + s;
    }
  }

  const binsize = (hi - lo) / numbins;
  const counts = new Array<number>(numbins).fill(0);
  let extrapoints = 0;
  let totalWeight = 0;

  for (let i = 0; i < vals.length; i++) {
    const v = vals[i];
    const w = weights ? weights[i] : 1;
    totalWeight += w;
    if (Number.isNaN(v) || v < lo || v > hi) {
      extrapoints += 1;
      continue;
    }
    let idx = Math.floor((v - lo) / binsize);
    if (idx === numbins) idx = numbins - 1;
    counts[idx] += w;
  }

  return { counts, lowerlimit: lo, binsize, extrapoints, totalWeight };
}

/**
 * Cumulative frequency histogram (`scipy.stats.cumfreq`).
 *
 * @param a - Non-empty numeric sample
 * @param numbinsOrOpts - Number of bins (default `10`) or {@link FreqHistogramOptions}
 * @param defaultreallimits - Optional `[lower, upper]` bounds
 * @param weights - Optional per-sample weights
 * @returns A {@link CumfreqResult} with `cumcount`, `lowerlimit`, `binsize`, `extrapoints`
 */
export function cumfreq(
  a: NumericSeq,
  numbinsOrOpts?: number | FreqHistogramOptions,
  defaultreallimits?: readonly [number, number] | null,
  weights?: readonly number[] | Float64Array | null
): CumfreqResult {
  const { counts, lowerlimit, binsize, extrapoints } = computeSciPyHist(
    'cumfreq',
    a,
    numbinsOrOpts,
    defaultreallimits,
    weights
  );
  const cumcount = new Array<number>(counts.length);
  let running = 0;
  for (let i = 0; i < counts.length; i++) {
    running += counts[i];
    cumcount[i] = running;
  }
  return { cumcount, lowerlimit, binsize, extrapoints };
}

/**
 * Relative frequency histogram (`scipy.stats.relfreq`).
 *
 * @param a - Non-empty numeric sample
 * @param numbinsOrOpts - Number of bins (default `10`) or {@link FreqHistogramOptions}
 * @param defaultreallimits - Optional `[lower, upper]` bounds
 * @param weights - Optional per-sample weights
 * @returns A {@link RelfreqResult} with `frequency`, `lowerlimit`, `binsize`, `extrapoints`
 */
export function relfreq(
  a: NumericSeq,
  numbinsOrOpts?: number | FreqHistogramOptions,
  defaultreallimits?: readonly [number, number] | null,
  weights?: readonly number[] | Float64Array | null
): RelfreqResult {
  const { counts, lowerlimit, binsize, extrapoints, totalWeight } = computeSciPyHist(
    'relfreq',
    a,
    numbinsOrOpts,
    defaultreallimits,
    weights
  );
  const frequency = counts.map((c) => (totalWeight === 0 ? NaN : c / totalWeight));
  return { frequency, lowerlimit, binsize, extrapoints };
}

// ============================================================================
// Row 18: expectile (SciPy parity)
// ============================================================================

/** Options for {@link expectile}. */
export interface ExpectileOptions {
  /** Non-negative observation weights. */
  weights?: readonly number[] | Float64Array;
}

const EXPECTILE_KEYS: ReadonlySet<string> = new Set(['weights']);

/**
 * Asymmetric least-squares expectile at level `alpha in (0, 1)` (`scipy.stats.expectile`).
 *
 * Solves `sum_i w_i * |alpha - 1_{a_i < t}| * (a_i - t) = 0` exactly in `O(n log n)`.
 *
 * @param a - Non-empty finite numeric sample
 * @param alpha - Expectile level in `(0, 1)` (default `0.5`, which equals the mean)
 * @param opts - Optional `{ weights }`
 * @returns The expectile at level `alpha`
 * @throws RangeError when `a` is empty, `alpha` is outside `(0, 1)`, or weights are invalid
 */
export function expectile(a: NumericSeq, alpha = 0.5, opts?: ExpectileOptions): number {
  if (typeof alpha !== 'number' || !Number.isFinite(alpha) || alpha <= 0 || alpha >= 1) {
    throw new RangeError(
      `expectile: alpha must be strictly between 0 and 1 (got ${String(alpha)})`
    );
  }
  const vals = numberVector('expectile', a);
  if (vals.length === 0) throw new RangeError('expectile: input must be non-empty');
  let weights: number[] | undefined;
  if (opts !== undefined) {
    if (!isPlainObject(opts)) throw new TypeError('expectile: options must be a plain object');
    assertAllowedKeys('expectile', opts, EXPECTILE_KEYS);
    if (opts.weights !== undefined) {
      weights = numberVector('expectile weights', opts.weights);
      if (weights.length !== vals.length) {
        throw new RangeError('expectile: weights length must match input length');
      }
      for (const w of weights) {
        if (!Number.isFinite(w) || w < 0) {
          throw new RangeError('expectile: weights must be finite and non-negative');
        }
      }
    }
  }
  if (hasNaN(vals)) return NaN;
  const n = vals.length;
  const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => vals[i] - vals[j]);
  const sx = new Float64Array(n);
  const sw = new Float64Array(n);
  let totalW = 0;
  let totalWX = 0;
  for (let i = 0; i < n; i++) {
    const idx = order[i];
    const x = vals[idx];
    const w = weights ? weights[idx] : 1;
    sx[i] = x;
    sw[i] = w;
    totalW += w;
    totalWX += w * x;
  }
  if (totalW <= 0) throw new RangeError('expectile: sum of weights must be positive');
  if (n === 1 || sx[0] === sx[n - 1]) return sx[0];

  // For candidate threshold t in [sx[k-1], sx[k]], elements 0..k-1 are < t (weight 1-alpha)
  // and elements k..n-1 are >= t (weight alpha).
  let prefixW = 0;
  let prefixWX = 0;
  for (let k = 1; k < n; k++) {
    prefixW += sw[k - 1];
    prefixWX += sw[k - 1] * sx[k - 1];
    const suffixW = totalW - prefixW;
    const suffixWX = totalWX - prefixWX;
    const num = (1 - alpha) * prefixWX + alpha * suffixWX;
    const den = (1 - alpha) * prefixW + alpha * suffixW;
    const t = num / den;
    if (t >= sx[k - 1] - 1e-12 && t <= sx[k] + 1e-12) {
      return Math.max(sx[k - 1], Math.min(sx[k], t));
    }
  }
  return totalWX / totalW;
}

// ============================================================================
// Row 19: FactorialMoment (Wolfram parity)
// ============================================================================

function fallingFactorial(x: number, r: number): number {
  let prod = 1;
  for (let j = 0; j < r; j++) prod *= x - j;
  return prod;
}

/**
 * Sample or distribution `r`-th falling factorial moment `E[X (X-1) ... (X-r+1)]`
 * (Wolfram `FactorialMoment`).
 *
 * @param input - Non-empty numeric sample or a {@link Distribution}
 * @param r - Non-negative integer order
 * @returns The `r`-th factorial moment
 * @throws RangeError when `r` is not a non-negative integer or sample is empty
 */
export function FactorialMoment(input: NumericSeq | Distribution, r: number): number {
  if (typeof r !== 'number' || !Number.isInteger(r) || r < 0) {
    throw new RangeError(
      `FactorialMoment: order r must be a non-negative integer (got ${String(r)})`
    );
  }
  if (r === 0) return 1;
  if (isDistributionLike(input)) {
    return expectOverDistribution(input, (x) => fallingFactorial(x, r));
  }
  const a = numberVector('FactorialMoment', input);
  if (a.length === 0) throw new RangeError('FactorialMoment: input must be non-empty');
  if (hasNaN(a)) return NaN;
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    sum += fallingFactorial(a[i], r);
  }
  return sum / a.length;
}

// ============================================================================
// Rows 33 & 34: kstat and kstatvar (SciPy parity)
// ============================================================================

/**
 * Unbiased `n`-th k-statistic (cumulant estimator) for `n in {1, 2, 3, 4}` (`scipy.stats.kstat`).
 *
 * @param data - Numeric sample (requires at least `n` observations)
 * @param n - Order `1`, `2` (default), `3`, or `4`
 * @returns The `n`-th k-statistic
 * @throws RangeError when `n` is not in `{1, 2, 3, 4}` or sample has fewer than `n` values
 */
export function kstat(data: NumericSeq, n = 2): number {
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > 4) {
    throw new RangeError(`kstat: order n must be 1, 2, 3, or 4 (got ${String(n)})`);
  }
  const a = numberVector('kstat', data);
  const N = a.length;
  if (N < n) {
    throw new RangeError(`kstat: need at least ${n} observations for order ${n} (got ${N})`);
  }
  if (hasNaN(a)) return NaN;
  let mean = 0;
  for (let i = 0; i < N; i++) mean += a[i];
  mean /= N;
  if (n === 1) return mean;
  let s2 = 0;
  let s3 = 0;
  let s4 = 0;
  for (let i = 0; i < N; i++) {
    const d = a[i] - mean;
    const d2 = d * d;
    s2 += d2;
    if (n >= 3) s3 += d2 * d;
    if (n === 4) s4 += d2 * d2;
  }
  if (n === 2) return s2 / (N - 1);
  if (n === 3) return (N * s3) / ((N - 1) * (N - 2));
  return (N * (N + 1) * s4 - 3 * (N - 1) * s2 * s2) / ((N - 1) * (N - 2) * (N - 3));
}

/**
 * Unbiased estimator of the variance of the `n`-th k-statistic (`scipy.stats.kstatvar`).
 *
 * Supports `n = 1` (`k_2 / N`) and `n = 2` (`(2 N k_2^2 + (N - 1) k_4) / (N (N + 1))`).
 *
 * @param data - Numeric sample (requires at least `2` observations for `n = 1`, `4` for `n = 2`)
 * @param n - Order `1` or `2` (default `2`)
 * @returns Unbiased variance estimate of `kstat(data, n)`
 * @throws RangeError when `n` is not `1` or `2` or sample is too short
 */
export function kstatvar(data: NumericSeq, n = 2): number {
  if (n !== 1 && n !== 2) {
    throw new RangeError(`kstatvar: order n must be 1 or 2 (got ${String(n)})`);
  }
  const a = numberVector('kstatvar', data);
  const N = a.length;
  if (n === 1) {
    if (N < 2) throw new RangeError(`kstatvar: need at least 2 observations for n=1 (got ${N})`);
    return kstat(a, 2) / N;
  }
  if (N < 4) throw new RangeError(`kstatvar: need at least 4 observations for n=2 (got ${N})`);
  const k2 = kstat(a, 2);
  const k4 = kstat(a, 4);
  return (2 * N * k2 * k2 + (N - 1) * k4) / (N * (N + 1));
}

// ============================================================================
// Row 38: lmoment (SciPy 1.18.1 / Hosking 1990 parity)
// ============================================================================

/** Options for {@link lmoment}. */
export interface LMomentOptions {
  /** Order or list of positive integer orders (default `[1, 2, 3, 4]`). */
  order?: number | readonly number[];
  /** If `true` (default, matching SciPy), standardize orders `r >= 3` by dividing by `l_2`. */
  standardize?: boolean;
  /** If `true`, assume `sample` is already sorted ascending. */
  sorted?: boolean;
}

const LMOMENT_KEYS: ReadonlySet<string> = new Set(['order', 'standardize', 'sorted']);

function binomFloat(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  if (k === 0 || k === n) return 1;
  const m = Math.min(k, n - k);
  let res = 1;
  for (let i = 1; i <= m; i++) {
    res = (res * (n - m + i)) / i;
  }
  return res;
}

function sampleLMomentOrder(xs: readonly number[], r: number): number {
  const n = xs.length;
  if (r > n) return NaN;
  // Hosking (1990) unbiased probability-weighted moments:
  // b_k = (1/n) * sum_{i=k}^{n-1} C(i, k) / C(n-1, k) * xs[i]
  // l_r = sum_{k=0}^{r-1} (-1)^{r-1-k} C(r-1, k) C(r-1+k, k) b_k
  let l = 0;
  for (let k = 0; k < r; k++) {
    let bk = 0;
    const denom = binomFloat(n - 1, k);
    for (let i = k; i < n; i++) {
      bk += (binomFloat(i, k) / denom) * xs[i];
    }
    bk /= n;
    const sign = (r - 1 - k) % 2 === 0 ? 1 : -1;
    const coeff = sign * binomFloat(r - 1, k) * binomFloat(r - 1 + k, k);
    l += coeff * bk;
  }
  return l;
}

/**
 * Sample L-moments or L-moment ratios (`scipy.stats.lmoment`).
 *
 * When `standardize` is `true` (the default, matching SciPy 1.18.1), orders `r >= 3`
 * are returned as L-moment ratios `t_r = l_r / l_2` (L-skewness `t_3`, L-kurtosis `t_4`).
 *
 * @param sample - Numeric sample
 * @param orderOrOpts - Positive integer order, array of orders, or {@link LMomentOptions}
 * @param optsArg - Optional {@link LMomentOptions} when `order` is passed as 2nd argument
 * @returns Scalar L-moment (when scalar order is passed) or array of L-moments
 */
export function lmoment(
  sample: NumericSeq,
  order: number,
  opts?: Omit<LMomentOptions, 'order'>
): number;
export function lmoment(
  sample: NumericSeq,
  orderOrOpts?: readonly number[] | LMomentOptions,
  optsArg?: Omit<LMomentOptions, 'order'>
): number[];
export function lmoment(
  sample: NumericSeq,
  orderOrOpts?: number | readonly number[] | LMomentOptions,
  optsArg?: Omit<LMomentOptions, 'order'>
): number | number[] {
  const vals = numberVector('lmoment', sample);
  if (vals.length === 0) throw new RangeError('lmoment: sample must be non-empty');

  let orderSpec: number | readonly number[] = [1, 2, 3, 4];
  let standardize = true;
  let isSorted = false;

  const isLMomentOpts = (v: unknown): v is LMomentOptions => isPlainObject(v);
  if (isLMomentOpts(orderOrOpts)) {
    assertAllowedKeys('lmoment', orderOrOpts, LMOMENT_KEYS);
    if (orderOrOpts.order !== undefined) orderSpec = orderOrOpts.order;
    if (orderOrOpts.standardize !== undefined) standardize = orderOrOpts.standardize;
    if (orderOrOpts.sorted !== undefined) isSorted = orderOrOpts.sorted;
  } else {
    if (orderOrOpts !== undefined) orderSpec = orderOrOpts;
    if (optsArg !== undefined) {
      if (!isPlainObject(optsArg)) throw new TypeError('lmoment: options must be a plain object');
      assertAllowedKeys('lmoment', optsArg, LMOMENT_KEYS);
      if (optsArg.standardize !== undefined) standardize = optsArg.standardize;
      if (optsArg.sorted !== undefined) isSorted = optsArg.sorted;
    }
  }

  const scalarOrder = typeof orderSpec === 'number';
  const orders: number[] = typeof orderSpec === 'number' ? [orderSpec] : Array.from(orderSpec);
  if (orders.length === 0) throw new RangeError('lmoment: order list must be non-empty');
  for (const r of orders) {
    if (typeof r !== 'number' || !Number.isInteger(r) || r < 1) {
      throw new RangeError(`lmoment: order must be a positive integer (got ${String(r)})`);
    }
  }

  if (hasNaN(vals)) {
    return scalarOrder ? NaN : orders.map(() => NaN);
  }

  const xs = isSorted ? vals : sortedCopy(vals);
  const needL2 = standardize && orders.some((r) => r >= 3);
  const l2 = needL2 ? sampleLMomentOrder(xs, 2) : 1;

  const out = orders.map((r) => {
    const lr = sampleLMomentOrder(xs, r);
    if (standardize && r >= 3) return l2 === 0 ? NaN : lr / l2;
    return lr;
  });
  return scalarOrder ? out[0] : out;
}

// ============================================================================
// Row 46: MomentEvaluate (Wolfram parity)
// ============================================================================

/** Descriptor for a single moment request in {@link MomentEvaluate}. */
export interface MomentDescriptor {
  kind: 'raw' | 'central' | 'factorial' | 'cumulant' | 'kstat';
  order: number;
}

/** Evaluation context passed to a custom formula callback in {@link MomentEvaluate}. */
export interface MomentContext {
  raw: (r: number) => number;
  central: (r: number) => number;
  factorial: (r: number) => number;
  cumulant: (r: number) => number;
  kstat: (r: number) => number;
  mean: number;
  variance: number;
}

function sampleRawMoment(a: readonly number[], r: number): number {
  if (r === 0) return 1;
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.pow(a[i], r);
  return sum / a.length;
}

function sampleCentralMoment(a: readonly number[], r: number): number {
  if (r === 0) return 1;
  if (r === 1) return 0;
  const m = sampleRawMoment(a, 1);
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.pow(a[i] - m, r);
  return sum / a.length;
}

function cumulantFromRaw(rawFn: (k: number) => number, r: number): number {
  if (r < 1 || !Number.isInteger(r)) {
    throw new RangeError(`MomentEvaluate: cumulant order must be a positive integer (got ${r})`);
  }
  const kappa = new Array<number>(r + 1).fill(0);
  const raw = new Array<number>(r + 1).fill(1);
  for (let k = 1; k <= r; k++) raw[k] = rawFn(k);
  for (let n = 1; n <= r; n++) {
    let sum = raw[n];
    for (let m = 1; m < n; m++) {
      sum -= binomFloat(n - 1, m - 1) * kappa[m] * raw[n - m];
    }
    kappa[n] = sum;
  }
  return kappa[r];
}

/**
 * Evaluate sample or distribution moment/cumulant expressions (Wolfram `MomentEvaluate`).
 *
 * Accepts a {@link MomentDescriptor}, an array of descriptors, or a callback `(ctx: MomentContext) => number`.
 *
 * @param spec - Moment descriptor, array of descriptors, or custom callback
 * @param input - Numeric sample or {@link Distribution}
 * @returns Evaluated scalar moment value (or array of values for a descriptor list)
 */
export function MomentEvaluate(spec: MomentDescriptor, input: NumericSeq | Distribution): number;
export function MomentEvaluate(
  spec: readonly MomentDescriptor[],
  input: NumericSeq | Distribution
): number[];
export function MomentEvaluate(
  spec: (ctx: MomentContext) => number,
  input: NumericSeq | Distribution
): number;
export function MomentEvaluate(
  spec: MomentDescriptor | readonly MomentDescriptor[] | ((ctx: MomentContext) => number),
  input: NumericSeq | Distribution
): number | number[] {
  let ctx: MomentContext;
  if (isDistributionLike(input)) {
    const mu = Number.isFinite(input.mean) ? input.mean : expectOverDistribution(input, (x) => x);
    const v = Number.isFinite(input.variance)
      ? input.variance
      : expectOverDistribution(input, (x) => (x - mu) * (x - mu));
    const raw = (r: number): number =>
      r === 0
        ? 1
        : r === 1
          ? mu
          : r === 2
            ? v + mu * mu
            : expectOverDistribution(input, (x) => Math.pow(x, r));
    const central = (r: number): number =>
      r === 0
        ? 1
        : r === 1
          ? 0
          : r === 2
            ? v
            : expectOverDistribution(input, (x) => Math.pow(x - mu, r));
    ctx = {
      raw,
      central,
      factorial: (r: number) => FactorialMoment(input, r),
      cumulant: (r: number) => cumulantFromRaw(raw, r),
      kstat: (r: number) => cumulantFromRaw(raw, r),
      mean: mu,
      variance: v,
    };
  } else {
    const a = numberVector('MomentEvaluate', input);
    if (a.length === 0) throw new RangeError('MomentEvaluate: input must be non-empty');
    const mu = sampleRawMoment(a, 1);
    const v = sampleCentralMoment(a, 2);
    const raw = (r: number): number => sampleRawMoment(a, r);
    const central = (r: number): number => sampleCentralMoment(a, r);
    ctx = {
      raw,
      central,
      factorial: (r: number) => FactorialMoment(a, r),
      cumulant: (r: number) => cumulantFromRaw(raw, r),
      kstat: (r: number) => kstat(a, r),
      mean: mu,
      variance: v,
    };
  }

  const evalOne = (d: MomentDescriptor): number => {
    if (!isPlainObject(d) || typeof d.kind !== 'string' || typeof d.order !== 'number') {
      throw new TypeError('MomentEvaluate: descriptor must have { kind, order }');
    }
    if (!Number.isInteger(d.order) || d.order < 0) {
      throw new RangeError(`MomentEvaluate: order must be a non-negative integer (got ${d.order})`);
    }
    switch (d.kind) {
      case 'raw':
        return ctx.raw(d.order);
      case 'central':
        return ctx.central(d.order);
      case 'factorial':
        return ctx.factorial(d.order);
      case 'cumulant':
        return ctx.cumulant(d.order);
      case 'kstat':
        return ctx.kstat(d.order);
      default:
        throw new TypeError(`MomentEvaluate: unknown moment kind "${String(d.kind)}"`);
    }
  };

  if (typeof spec === 'function') return spec(ctx);
  if (Array.isArray(spec)) return spec.map((d: MomentDescriptor) => evalOne(d));
  return evalOne(spec as MomentDescriptor);
}

// ============================================================================
// Row 50: obrientransform (SciPy parity)
// ============================================================================

/**
 * O'Brien (1979) transform for testing homogeneity of variance (`scipy.stats.obrientransform`).
 *
 * Each sample of length `n >= 3` is transformed so that the mean of the transformed values
 * equals the sample variance (`ddof = 1`) of the original sample.
 *
 * @param samples - One or more numeric samples (each of length at least 3)
 * @returns Array of transformed sample vectors
 * @throws RangeError when no samples are given or any sample has fewer than 3 observations
 */
export function obrientransform(...samples: NumericSeq[]): number[][] {
  if (samples.length === 0) {
    throw new RangeError('obrientransform: at least one sample is required');
  }
  return samples.map((raw, idx) => {
    const a = numberVector(`obrientransform sample ${idx}`, raw);
    const n = a.length;
    if (n < 3) {
      throw new RangeError(
        `obrientransform: sample ${idx} needs at least 3 observations (got ${n})`
      );
    }
    if (hasNaN(a)) return a.map(() => NaN);
    let m = 0;
    for (let i = 0; i < n; i++) m += a[i];
    m /= n;
    let ss = 0;
    for (let i = 0; i < n; i++) {
      const d = a[i] - m;
      ss += d * d;
    }
    const v = ss / (n - 1);
    const denom = (n - 1) * (n - 2);
    const out = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      const d = a[i] - m;
      out[i] = ((n - 1.5) * n * d * d - 0.5 * v * (n - 1)) / denom;
    }
    return out;
  });
}

// ============================================================================
// Row 57: PowerSymmetricPolynomial (Wolfram parity)
// ============================================================================

/**
 * Power-sum symmetric polynomial `p_r(x) = sum_i x_i^r` (Wolfram `PowerSymmetricPolynomial`).
 *
 * When `r` is an integer partition array `[r_1, r_2, ...]`, returns the product
 * `p_{r_1}(x) * p_{r_2}(x) * ...`.
 *
 * @param r - Non-negative integer order or array of non-negative integer orders
 * @param x - Numeric vector of variables
 * @returns Value of the power-sum symmetric polynomial
 */
export function PowerSymmetricPolynomial(r: number | readonly number[], x: NumericSeq): number {
  const a = numberVector('PowerSymmetricPolynomial', x);
  if (hasNaN(a)) return NaN;
  const evalSingle = (k: number): number => {
    if (typeof k !== 'number' || !Number.isInteger(k) || k < 0) {
      throw new RangeError(
        `PowerSymmetricPolynomial: order must be a non-negative integer (got ${String(k)})`
      );
    }
    if (k === 0) return a.length;
    let sum = 0;
    for (let i = 0; i < a.length; i++) sum += Math.pow(a[i], k);
    return sum;
  };
  if (Array.isArray(r)) {
    let prod = 1;
    for (const k of r) prod *= evalSingle(k);
    return prod;
  }
  if (typeof r !== 'number') {
    throw new TypeError(
      'PowerSymmetricPolynomial: order r must be a non-negative integer or array of integers'
    );
  }
  return evalSingle(r);
}

// ============================================================================
// Rows 62 & 79: QnDispersion and SnDispersion (Wolfram / Rousseeuw-Croux parity)
// ============================================================================

/** Options for {@link QnDispersion} and {@link SnDispersion}. */
export interface RobustDispersionOptions {
  /**
   * Apply Rousseeuw-Croux finite-sample consistency correction factor `c_n` (default `false`
   * to match Wolfram Language asymptotic scaling).
   */
  finiteSampleCorrection?: boolean;
  /** Custom consistency constant overriding the asymptotic Gaussian factor. */
  scale?: number;
}

const ROBUST_DISPERSION_KEYS: ReadonlySet<string> = new Set(['finiteSampleCorrection', 'scale']);

function lowMedian(sorted: readonly number[]): number {
  const n = sorted.length;
  return sorted[Math.floor((n - 1) / 2)];
}

function highMedian(sorted: readonly number[]): number {
  const n = sorted.length;
  return sorted[Math.floor(n / 2)];
}

/**
 * Rousseeuw-Croux `Q_n` robust scale estimator (Wolfram `QnDispersion`).
 *
 * Computes `c * {|x_i - x_j| : i < j}_{(k)}` with `k = C(floor(n/2) + 1, 2)` and
 * asymptotic Gaussian consistency factor `c = 1 / (sqrt(2) * Phi^-1(5/8)) ~= 2.219144465985076`.
 *
 * @param x - Numeric sample of length at least 2
 * @param opts - Optional `{ finiteSampleCorrection, scale }`
 * @returns Robust `Q_n` dispersion estimate
 */
export function QnDispersion(x: NumericSeq, opts?: RobustDispersionOptions): number {
  let finiteCorr = false;
  let customScale: number | undefined;
  if (opts !== undefined) {
    if (!isPlainObject(opts)) throw new TypeError('QnDispersion: options must be a plain object');
    assertAllowedKeys('QnDispersion', opts, ROBUST_DISPERSION_KEYS);
    if (opts.finiteSampleCorrection !== undefined) {
      if (typeof opts.finiteSampleCorrection !== 'boolean') {
        throw new TypeError('QnDispersion: finiteSampleCorrection must be boolean');
      }
      finiteCorr = opts.finiteSampleCorrection;
    }
    if (opts.scale !== undefined) {
      if (typeof opts.scale !== 'number' || !Number.isFinite(opts.scale) || opts.scale <= 0) {
        throw new RangeError('QnDispersion: scale must be a positive finite number');
      }
      customScale = opts.scale;
    }
  }
  const a = numberVector('QnDispersion', x);
  const n = a.length;
  if (n < 2) throw new RangeError(`QnDispersion: need at least 2 observations (got ${n})`);
  if (hasNaN(a)) return NaN;

  const diffs: number[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      diffs.push(Math.abs(a[i] - a[j]));
    }
  }
  diffs.sort((u, v) => u - v);
  const h = Math.floor(n / 2) + 1;
  const k = (h * (h - 1)) / 2;
  const base = diffs[k - 1];
  const c = customScale ?? QN_ASYMPTOTIC_FACTOR;
  if (!finiteCorr) return c * base;
  const cn = QN_FINITE_FACTORS[n] ?? (n % 2 === 1 ? n / (n + 1.4) : n / (n + 3.8));
  return c * cn * base;
}

/**
 * Rousseeuw-Croux `S_n` robust scale estimator (Wolfram `SnDispersion`).
 *
 * Computes `1.1926 * lomed_i(himed_{j != i} |x_i - x_j|)`.
 *
 * @param x - Numeric sample of length at least 2
 * @param opts - Optional `{ finiteSampleCorrection, scale }`
 * @returns Robust `S_n` dispersion estimate
 */
export function SnDispersion(x: NumericSeq, opts?: RobustDispersionOptions): number {
  let finiteCorr = false;
  let customScale: number | undefined;
  if (opts !== undefined) {
    if (!isPlainObject(opts)) throw new TypeError('SnDispersion: options must be a plain object');
    assertAllowedKeys('SnDispersion', opts, ROBUST_DISPERSION_KEYS);
    if (opts.finiteSampleCorrection !== undefined) {
      if (typeof opts.finiteSampleCorrection !== 'boolean') {
        throw new TypeError('SnDispersion: finiteSampleCorrection must be boolean');
      }
      finiteCorr = opts.finiteSampleCorrection;
    }
    if (opts.scale !== undefined) {
      if (typeof opts.scale !== 'number' || !Number.isFinite(opts.scale) || opts.scale <= 0) {
        throw new RangeError('SnDispersion: scale must be a positive finite number');
      }
      customScale = opts.scale;
    }
  }
  const a = numberVector('SnDispersion', x);
  const n = a.length;
  if (n < 2) throw new RangeError(`SnDispersion: need at least 2 observations (got ${n})`);
  if (hasNaN(a)) return NaN;

  const innerMedians = new Array<number>(n);
  const row = new Array<number>(n - 1);
  for (let i = 0; i < n; i++) {
    let idx = 0;
    for (let j = 0; j < n; j++) {
      if (i !== j) row[idx++] = Math.abs(a[i] - a[j]);
    }
    row.sort((u, v) => u - v);
    innerMedians[i] = highMedian(row);
  }
  innerMedians.sort((u, v) => u - v);
  const base = lowMedian(innerMedians);
  const c = customScale ?? SN_ASYMPTOTIC_FACTOR;
  if (!finiteCorr) return c * base;
  const cn = SN_FINITE_FACTORS[n] ?? (n % 2 === 1 ? n / (n - 0.9) : 1);
  return c * cn * base;
}

// ============================================================================
// Rows 64 & 65: QuartileDeviation and QuartileSkewness (Wolfram parity)
// ============================================================================

/** Options for {@link QuartileDeviation} and {@link QuartileSkewness}. */
export interface QuartileMetricOptions {
  /** Wolfram quantile parameter matrix `[[a, b], [c, d]]` (default `[[0.5, 0], [0, 1]]`). */
  params?: P2WolframQuantileParams;
}

const QUARTILE_METRIC_KEYS: ReadonlySet<string> = new Set(['params']);

function computeQuartilesFor(
  fn: string,
  input: NumericSeq | Distribution,
  paramsOrOpts?: P2WolframQuantileParams | QuartileMetricOptions
): [number, number, number] {
  let params: P2WolframQuantileParams = DEFAULT_WOLFRAM_QUARTILE_PARAMS;
  const isQuartileOpts = (v: unknown): v is QuartileMetricOptions => isPlainObject(v);
  if (paramsOrOpts !== undefined) {
    if (Array.isArray(paramsOrOpts)) {
      params = assertValidWolframParams(fn, paramsOrOpts);
    } else if (isQuartileOpts(paramsOrOpts)) {
      assertAllowedKeys(fn, paramsOrOpts, QUARTILE_METRIC_KEYS);
      if (paramsOrOpts.params !== undefined) {
        params = assertValidWolframParams(fn, paramsOrOpts.params);
      }
    } else {
      throw new TypeError(`${fn}: options must be a [[a, b], [c, d]] matrix or options object`);
    }
  }
  if (isDistributionLike(input)) {
    return [input.quantile(0.25), input.quantile(0.5), input.quantile(0.75)];
  }
  const a = numberVector(fn, input);
  if (a.length === 0) throw new RangeError(`${fn}: input must be non-empty`);
  if (hasNaN(a)) return [NaN, NaN, NaN];
  const s = sortedCopy(a);
  return [
    wolframQuantileAt(s, 0.25, params),
    wolframQuantileAt(s, 0.5, params),
    wolframQuantileAt(s, 0.75, params),
  ];
}

/**
 * Semi-interquartile range `(Q_3 - Q_1) / 2` (Wolfram `QuartileDeviation`).
 *
 * Uses Wolfram's default quartile parameter matrix `[[0.5, 0], [0, 1]]` unless overridden.
 *
 * @param input - Non-empty numeric sample or {@link Distribution}
 * @param paramsOrOpts - Optional `[[a, b], [c, d]]` parameter matrix or `{ params }`
 * @returns Quartile deviation `(Q_3 - Q_1) / 2`
 */
export function QuartileDeviation(
  input: NumericSeq | Distribution,
  paramsOrOpts?: P2WolframQuantileParams | QuartileMetricOptions
): number {
  const [q1, , q3] = computeQuartilesFor('QuartileDeviation', input, paramsOrOpts);
  return 0.5 * (q3 - q1);
}

/**
 * Bowley / Yule quartile skewness `(Q_1 - 2 Q_2 + Q_3) / (Q_3 - Q_1)` (Wolfram `QuartileSkewness`).
 *
 * Uses Wolfram's default quartile parameter matrix `[[0.5, 0], [0, 1]]` unless overridden.
 *
 * @param input - Non-empty numeric sample or {@link Distribution}
 * @param paramsOrOpts - Optional `[[a, b], [c, d]]` parameter matrix or `{ params }`
 * @returns Quartile skewness in `[-1, 1]` (or `NaN` if `Q_3 === Q_1`)
 */
export function QuartileSkewness(
  input: NumericSeq | Distribution,
  paramsOrOpts?: P2WolframQuantileParams | QuartileMetricOptions
): number {
  const [q1, q2, q3] = computeQuartilesFor('QuartileSkewness', input, paramsOrOpts);
  const denom = q3 - q1;
  if (denom === 0) return NaN;
  return (q1 - 2 * q2 + q3) / denom;
}

// ============================================================================
// Row 70: scoreatpercentile (SciPy parity)
// ============================================================================

/** Interpolation method supported by {@link scoreatpercentile}. */
export type ScoreAtPercentileMethod = 'fraction' | 'lower' | 'higher';

/** Options for {@link scoreatpercentile}. */
export interface ScoreAtPercentileOptions {
  /** Optional inclusive `[lower, upper]` value limits; values outside are ignored. */
  limit?: readonly [number, number] | null;
  /** Interpolation mode: `'fraction'` (default, linear), `'lower'`, or `'higher'`. */
  interpolation_method?: ScoreAtPercentileMethod;
  /** CamelCase alias of `interpolation_method`. */
  interpolationMethod?: ScoreAtPercentileMethod;
}

const SCORE_AT_PCT_KEYS: ReadonlySet<string> = new Set([
  'limit',
  'interpolation_method',
  'interpolationMethod',
]);

/**
 * Compute the score at a given percentile `per in [0, 100]` (`scipy.stats.scoreatpercentile`).
 *
 * @param a - Numeric sample
 * @param per - Percentile in `[0, 100]` or array of percentiles
 * @param opts - Optional `{ limit, interpolation_method }`
 * @returns Scalar percentile score or array of scores
 */
export function scoreatpercentile(
  a: NumericSeq,
  per: number,
  opts?: ScoreAtPercentileOptions
): number;
export function scoreatpercentile(
  a: NumericSeq,
  per: readonly number[],
  opts?: ScoreAtPercentileOptions
): number[];
export function scoreatpercentile(
  a: NumericSeq,
  per: number | readonly number[],
  opts?: ScoreAtPercentileOptions
): number | number[] {
  let limit: readonly [number, number] | null | undefined;
  let method: ScoreAtPercentileMethod = 'fraction';

  if (opts !== undefined) {
    if (!isPlainObject(opts))
      throw new TypeError('scoreatpercentile: options must be a plain object');
    assertAllowedKeys('scoreatpercentile', opts, SCORE_AT_PCT_KEYS);
    if (opts.limit !== undefined) limit = opts.limit;
    const rawMethod = opts.interpolation_method ?? opts.interpolationMethod;
    if (rawMethod !== undefined) {
      if (rawMethod !== 'fraction' && rawMethod !== 'lower' && rawMethod !== 'higher') {
        throw new TypeError(
          `scoreatpercentile: invalid interpolation_method "${String(rawMethod)}"; expected 'fraction', 'lower', or 'higher'`
        );
      }
      method = rawMethod;
    }
  }

  let vals = numberVector('scoreatpercentile', a);
  if (limit !== undefined && limit !== null) {
    if (!Array.isArray(limit) || limit.length !== 2 || limit[0] > limit[1]) {
      throw new RangeError(
        'scoreatpercentile: limit must be a [lower, upper] pair with lower <= upper'
      );
    }
    const [lo, hi] = limit;
    vals = vals.filter((v) => v >= lo && v <= hi);
  }
  if (vals.length === 0) {
    throw new RangeError('scoreatpercentile: no values available within limit');
  }

  const isScalar = typeof per === 'number';
  const pcts = isScalar ? [per] : Array.from(per);
  for (const p of pcts) {
    if (typeof p !== 'number' || !Number.isFinite(p) || p < 0 || p > 100) {
      throw new RangeError(`scoreatpercentile: percentile must be in [0, 100] (got ${String(p)})`);
    }
  }
  if (hasNaN(vals)) {
    return isScalar ? NaN : pcts.map(() => NaN);
  }

  const s = sortedCopy(vals);
  const n = s.length;
  const evalPct = (p: number): number => {
    const idx = (p / 100) * (n - 1);
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    if (lo === hi) return s[lo];
    if (method === 'lower') return s[lo];
    if (method === 'higher') return s[hi];
    const frac = idx - lo;
    return s[lo] + frac * (s[hi] - s[lo]);
  };

  const out = pcts.map(evalPct);
  return isScalar ? out[0] : out;
}

// ============================================================================
// Row 75: sigmaclip (SciPy parity)
// ============================================================================

/** Result of {@link sigmaclip} (`scipy.stats.sigmaclip`). */
export interface SigmaClipResult {
  clipped: number[];
  lower: number;
  upper: number;
}

/**
 * Iterative sigma-clipping of outliers (`scipy.stats.sigmaclip`).
 *
 * Repeatedly removes elements outside `(mean - low * std, mean + high * std)` (using population
 * `std`, `ddof = 0`) until no further elements are removed.
 *
 * @param a - Numeric sample
 * @param low - Lower threshold multiplier in standard deviations (default `4.0`)
 * @param high - Upper threshold multiplier in standard deviations (default `4.0`)
 * @returns A {@link SigmaClipResult} with `{ clipped, lower, upper }`
 */
export function sigmaclip(a: NumericSeq, low = 4.0, high = 4.0): SigmaClipResult {
  if (typeof low !== 'number' || !Number.isFinite(low) || low <= 0) {
    throw new RangeError(`sigmaclip: low must be a positive finite number (got ${String(low)})`);
  }
  if (typeof high !== 'number' || !Number.isFinite(high) || high <= 0) {
    throw new RangeError(`sigmaclip: high must be a positive finite number (got ${String(high)})`);
  }
  let c = numberVector('sigmaclip', a);
  if (c.length === 0) return { clipped: [], lower: NaN, upper: NaN };
  if (hasNaN(c)) return { clipped: [], lower: NaN, upper: NaN };

  let lower = -Infinity;
  let upper = Infinity;
  let delta = 1;
  while (delta > 0 && c.length > 0) {
    const n = c.length;
    let m = 0;
    for (let i = 0; i < n; i++) m += c[i];
    m /= n;
    let ss = 0;
    for (let i = 0; i < n; i++) {
      const d = c[i] - m;
      ss += d * d;
    }
    const sigma = Math.sqrt(ss / n);
    lower = m - low * sigma;
    upper = m + high * sigma;
    const next: number[] = [];
    for (let i = 0; i < n; i++) {
      if (c[i] > lower && c[i] < upper) next.push(c[i]);
    }
    delta = n - next.length;
    c = next;
  }
  return { clipped: c, lower, upper };
}
