import { mulberry32 } from '@danielsimonjr/mathts-core';
import { type Distribution, type f64 } from '../families/types.js';
import { normalSfStd } from '../families/family-core/tail-math.js';
import { studentTTest } from '../tests-of-significance/student.js';
import { anova } from '../tests-of-significance/anova.js';
import { andersonDarlingTest } from '../tests-of-significance/normality.js';
import { leveneTest } from '../tests-of-significance/variance-homogeneity.js';
import { jarqueBera, kruskalWallis } from '../statistical-inference/hypothesis-tests.js';
import { _assertAllowedOptionKeys, _assertAlternative } from '../tests-of-significance/shared.js';
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';

/** Bootstrap interval construction method. */
export type BootstrapIntervalType = 'percentile' | 'basic' | 'BCa';

/** Configuration options for {@link BootstrapMethod}. */
export interface BootstrapMethodConfig {
  /** Number of bootstrap resamples (default `9999`). */
  nResamples?: number;
  /** Optional batch size hint (matches `scipy.stats.BootstrapMethod`). */
  batch?: number;
  /** Interval method: `'BCa'` (default), `'percentile'`, or `'basic'`. */
  method?: BootstrapIntervalType;
  /** Optional integer PRNG seed for reproducibility. */
  seed?: number;
}

/**
 * Configuration object selecting bootstrap resampling behavior (matching `scipy.stats.BootstrapMethod`).
 */
export class BootstrapMethod {
  readonly nResamples: number;
  readonly batch: number | undefined;
  readonly method: BootstrapIntervalType;
  readonly seed: number | undefined;

  constructor(opts: BootstrapMethodConfig = {}) {
    const nResamples = opts.nResamples ?? 9999;
    if (!Number.isInteger(nResamples) || nResamples < 1) {
      throw new RangeError('BootstrapMethod: nResamples must be a positive integer');
    }
    const method = opts.method ?? 'BCa';
    if (method !== 'percentile' && method !== 'basic' && method !== 'BCa') {
      throw new TypeError(`BootstrapMethod: unknown method "${String(method)}"`);
    }
    if (opts.batch !== undefined && (!Number.isInteger(opts.batch) || opts.batch < 1)) {
      throw new RangeError('BootstrapMethod: batch must be a positive integer');
    }
    this.nResamples = nResamples;
    this.batch = opts.batch;
    this.method = method;
    this.seed = opts.seed;
  }
}

/** Permutation scheme supported by {@link PermutationMethod}. */
export type PermutationType = 'independent' | 'samples' | 'pairings';

/** Configuration options for {@link PermutationMethod}. */
export interface PermutationMethodConfig {
  /** Number of random permutations (default `9999`). */
  nResamples?: number;
  /** Optional batch size hint (matches `scipy.stats.PermutationMethod`). */
  batch?: number;
  /** Permutation scheme: `'independent'` (default), `'samples'`, or `'pairings'`. */
  permutationType?: PermutationType;
  /** Optional integer PRNG seed for reproducibility. */
  seed?: number;
}

/**
 * Configuration object selecting permutation test resampling behavior
 * (matching `scipy.stats.PermutationMethod`).
 */
export class PermutationMethod {
  readonly nResamples: number;
  readonly batch: number | undefined;
  readonly permutationType: PermutationType;
  readonly seed: number | undefined;

  constructor(opts: PermutationMethodConfig = {}) {
    const nResamples = opts.nResamples ?? 9999;
    if (!Number.isInteger(nResamples) || nResamples < 1) {
      throw new RangeError('PermutationMethod: nResamples must be a positive integer');
    }
    const permutationType = opts.permutationType ?? 'independent';
    if (
      permutationType !== 'independent' &&
      permutationType !== 'samples' &&
      permutationType !== 'pairings'
    ) {
      throw new TypeError(
        `PermutationMethod: unknown permutationType "${String(permutationType)}"`
      );
    }
    if (opts.batch !== undefined && (!Number.isInteger(opts.batch) || opts.batch < 1)) {
      throw new RangeError('PermutationMethod: batch must be a positive integer');
    }
    this.nResamples = nResamples;
    this.batch = opts.batch;
    this.permutationType = permutationType;
    this.seed = opts.seed;
  }
}

/** Configuration options for {@link MonteCarloMethod}. */
export interface MonteCarloMethodConfig {
  /** Number of Monte Carlo draws under the null (default `9999`). */
  nResamples?: number;
  /** Optional batch size hint (matches `scipy.stats.MonteCarloMethod`). */
  batch?: number;
  /** Custom null-distribution sampler `(n, rng) => Float64Array`. */
  rvs?: (n: number, rng: () => number) => Float64Array;
  /** Optional integer PRNG seed for reproducibility. */
  seed?: number;
}

/**
 * Configuration object selecting Monte Carlo hypothesis test behavior
 * (matching `scipy.stats.MonteCarloMethod`).
 */
export class MonteCarloMethod {
  readonly nResamples: number;
  readonly batch: number | undefined;
  readonly rvs: ((n: number, rng: () => number) => Float64Array) | undefined;
  readonly seed: number | undefined;

  constructor(opts: MonteCarloMethodConfig = {}) {
    const nResamples = opts.nResamples ?? 9999;
    if (!Number.isInteger(nResamples) || nResamples < 1) {
      throw new RangeError('MonteCarloMethod: nResamples must be a positive integer');
    }
    if (opts.batch !== undefined && (!Number.isInteger(opts.batch) || opts.batch < 1)) {
      throw new RangeError('MonteCarloMethod: batch must be a positive integer');
    }
    if (opts.rvs !== undefined && typeof opts.rvs !== 'function') {
      throw new TypeError('MonteCarloMethod: rvs must be a function');
    }
    this.nResamples = nResamples;
    this.batch = opts.batch;
    this.rvs = opts.rvs;
    this.seed = opts.seed;
  }
}

// =============================================================================
// 3. monteCarloTest (scipy.stats.monte_carlo_test)
// =============================================================================

const MC_TEST_ALLOWED_KEYS = new Set(['resamples', 'alternative', 'seed']);

/**
 * Perform a one-sample Monte Carlo hypothesis test (`scipy.stats.monte_carlo_test`).
 *
 * Evaluates `statistic(data)`, draws `resamples` null samples of size `data.length` from
 * `rvs(n, rng)`, and computes the empirical Monte Carlo p-value with the `(count + 1) / (B + 1)`
 * adjustment matching SciPy.
 */
export function _monteCarloRvsTest(
  dataInput: ArrayLike<number> | VectorMatrix,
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
  const rng = opts?.seed !== undefined ? mulberry32(opts.seed >>> 0) : Math.random;

  const data = numberVector('monteCarloTest', dataInput);
  const n = data.length;
  if (n < 1) throw new RangeError('monteCarloTest: data must be non-empty');
  if (data.some(Number.isNaN)) {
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

/** Result returned by {@link monteCarloTest}. */
export interface MonteCarloTestResult {
  /** Observed test statistic on the sample. */
  readonly statistic: f64;
  /** Monte Carlo p-value `(extreme + 1) / (nResamples + 1)`. */
  readonly pValue: f64;
  /** Null distribution values drawn during simulation. */
  readonly nullDistribution: Float64Array;
}

/** Options for {@link monteCarloTest}. */
export interface MonteCarloTestOptions {
  /** Number of Monte Carlo null draws (default `9999`, matching SciPy; used by the `rvs` overload). */
  resamples?: number;
  /** Alternative hypothesis: `'two-sided'` (default), `'greater'`, or `'less'`. */
  alternative?: 'two-sided' | 'greater' | 'less';
  /** Deterministic PRNG seed (used by the `rvs` overload when no `MonteCarloMethod` is passed). */
  seed?: number;
}

/**
 * Perform a Monte Carlo hypothesis test comparing an observed statistic against simulated null
 * samples from `distOrMethod` (matching `scipy.stats.monte_carlo_test`).
 *
 * @param sample - Observed 1-D sample
 * @param statistic - Statistic function `sample => number`
 * @param distOrMethod - Null {@link Distribution} or {@link MonteCarloMethod} (with `.rvs`)
 * @param methodOrOpts - Optional {@link MonteCarloMethod} (when 3rd arg is a `Distribution`) or options
 * @param maybeOpts - Optional `{ alternative }`
 */
export function monteCarloTest(
  sample: ArrayLike<f64>,
  statistic: (x: f64[]) => f64,
  distOrMethod: Distribution | MonteCarloMethod,
  methodOrOpts?: MonteCarloMethod | MonteCarloTestOptions,
  maybeOpts?: MonteCarloTestOptions
): MonteCarloTestResult;
export function monteCarloTest(
  sample: ArrayLike<f64> | VectorMatrix,
  rvs: (n: number, rng: () => number) => number[],
  statistic: (sample: number[]) => number,
  opts?: MonteCarloTestOptions
): MonteCarloTestResult;
export function monteCarloTest(
  sample: ArrayLike<f64> | VectorMatrix,
  statistic: ((x: f64[]) => f64) | ((n: number, rng: () => number) => number[]),
  distOrMethod: Distribution | MonteCarloMethod | ((sample: number[]) => number),
  methodOrOpts?: MonteCarloMethod | MonteCarloTestOptions,
  maybeOpts?: MonteCarloTestOptions
): MonteCarloTestResult {
  if (typeof statistic === 'function' && typeof distOrMethod === 'function') {
    return _monteCarloRvsTest(
      sample as Parameters<typeof _monteCarloRvsTest>[0],
      statistic as (n: number, rng: () => number) => number[],
      distOrMethod as (sample: number[]) => number,
      methodOrOpts as MonteCarloTestOptions | undefined
    );
  }
  const statFn = statistic as (x: f64[]) => f64;
  const distOrMeth = distOrMethod as Distribution | MonteCarloMethod;
  if (
    sample === null ||
    sample === undefined ||
    (!Array.isArray(sample) && !ArrayBuffer.isView(sample))
  ) {
    throw new TypeError('monteCarloTest: sample must be an array or typed array');
  }
  if ((sample as ArrayLike<f64>).length === 0)
    throw new RangeError('monteCarloTest: sample must be non-empty');
  if (typeof statFn !== 'function') {
    throw new TypeError('monteCarloTest: statistic must be a function');
  }

  let method: MonteCarloMethod;
  let rvs: (n: number, rng: () => number) => Float64Array;
  let opts: MonteCarloTestOptions;

  if (distOrMeth instanceof MonteCarloMethod) {
    method = distOrMeth;
    if (!method.rvs) {
      throw new TypeError(
        'monteCarloTest: MonteCarloMethod must specify rvs when no Distribution is provided'
      );
    }
    rvs = method.rvs;
    opts = (methodOrOpts as MonteCarloTestOptions | undefined) ?? {};
  } else {
    const dist = distOrMeth;
    method = methodOrOpts instanceof MonteCarloMethod ? methodOrOpts : new MonteCarloMethod();
    opts = (methodOrOpts instanceof MonteCarloMethod ? maybeOpts : methodOrOpts) ?? {};
    rvs =
      method.rvs ??
      ((count: number, rng: () => number): Float64Array => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) out[i] = dist.quantile(rng());
        return out;
      });
  }

  const alternative = opts.alternative ?? 'two-sided';
  if (alternative !== 'two-sided' && alternative !== 'greater' && alternative !== 'less') {
    throw new TypeError(`monteCarloTest: unknown alternative "${String(alternative)}"`);
  }

  const data = Array.from(sample as ArrayLike<f64>);
  const n = data.length;
  const observed = statFn(data);
  const B = opts.resamples ?? method.nResamples;
  const effSeed = opts.seed ?? method.seed;
  const rng = effSeed !== undefined ? mulberry32(effSeed >>> 0) : Math.random;
  const nullDist = new Float64Array(B);

  let greaterCount = 0;
  let lessCount = 0;
  for (let b = 0; b < B; b++) {
    const draw = rvs(n, rng);
    const stat = statFn(Array.from(draw));
    nullDist[b] = stat;
    if (stat >= observed - 1e-12) greaterCount++;
    if (stat <= observed + 1e-12) lessCount++;
  }

  let pValue: f64;
  if (alternative === 'greater') {
    pValue = (greaterCount + 1) / (B + 1);
  } else if (alternative === 'less') {
    pValue = (lessCount + 1) / (B + 1);
  } else {
    const pGreater = (greaterCount + 1) / (B + 1);
    const pLess = (lessCount + 1) / (B + 1);
    pValue = Math.min(1, 2 * Math.min(pGreater, pLess));
  }
  return { statistic: observed, pValue, nullDistribution: nullDist };
}

/** Method choice for {@link locationEquivalenceTest}. */
export type LocationEquivalenceMethod =
  'auto' | 'anova' | 'kruskalWallis' | 'tTest' | 'mannWhitney';

/** Options for {@link locationEquivalenceTest}. */
export interface LocationEquivalenceOptions {
  /** Test selection: `'auto'` (default), `'anova'`, `'kruskalWallis'`, `'tTest'`, or `'mannWhitney'`. */
  method?: LocationEquivalenceMethod;
  /** Significance level `alpha` (default `0.05`). */
  alpha?: f64;
}

/** Result returned by {@link locationEquivalenceTest}. */
export interface LocationEquivalenceResult {
  /** Selected test name. */
  readonly method: Exclude<LocationEquivalenceMethod, 'auto'>;
  /** Test statistic. */
  readonly statistic: f64;
  /** P-value of the location equivalence hypothesis test. */
  readonly pValue: f64;
  /** Whether the null hypothesis of equal group locations is rejected at `alpha`. */
  readonly reject: boolean;
  /** Significance level used. */
  readonly alpha: f64;
}

function mannWhitneySync(a: readonly f64[], b: readonly f64[]): { statistic: f64; pValue: f64 } {
  const n1 = a.length;
  const n2 = b.length;
  const n = n1 + n2;
  const tagged: Array<{ v: f64; g: 0 | 1 }> = [];
  for (let i = 0; i < n1; i++) tagged.push({ v: a[i], g: 0 });
  for (let i = 0; i < n2; i++) tagged.push({ v: b[i], g: 1 });
  tagged.sort((p, q) => p.v - q.v);
  let r1 = 0;
  let tieTerm = 0;
  let i = 0;
  while (i < n) {
    let j = i + 1;
    while (j < n && tagged[j].v === tagged[i].v) j++;
    const count = j - i;
    if (count > 1) tieTerm += count * count * count - count;
    const avgRank = 0.5 * (i + 1 + j);
    for (let k = i; k < j; k++) {
      if (tagged[k].g === 0) r1 += avgRank;
    }
    i = j;
  }
  const u1 = r1 - (n1 * (n1 + 1)) / 2;
  const u = Math.min(u1, n1 * n2 - u1);
  const sigma = Math.sqrt(((n1 * n2) / 12) * (n + 1 - tieTerm / (n * (n - 1))));
  if (!(sigma > 0)) return { statistic: u, pValue: 1 };
  const z = (0.5 * n1 * n2 - u - 0.5) / sigma;
  return { statistic: u, pValue: Math.min(1, 2 * normalSfStd(Math.max(0, z))) };
}

/**
 * Test whether two or more groups have equal location parameters (Wolfram `LocationEquivalenceTest`).
 *
 * In `'auto'` mode, checks group normality via Anderson-Darling / Jarque-Bera and variance
 * homogeneity via Levene's test to select between parametric (`tTest` / `anova`) and
 * non-parametric (`mannWhitney` / `kruskalWallis`) tests.
 *
 * @param groups - Array of `k >= 2` numeric samples
 * @param opts - Optional `{ method, alpha }`
 * @returns The {@link LocationEquivalenceResult} summary
 */
export function locationEquivalenceTest(
  groups: readonly (readonly f64[])[],
  opts: LocationEquivalenceOptions = {}
): LocationEquivalenceResult {
  if (!Array.isArray(groups) || groups.length < 2) {
    throw new RangeError('locationEquivalenceTest: require at least 2 groups');
  }
  const cleanGroups = groups.map((g, idx) => {
    if (!Array.isArray(g) || g.length === 0) {
      throw new RangeError(`locationEquivalenceTest: group[${idx}] must be a non-empty array`);
    }
    return Array.from(g, (v, j) => {
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        throw new RangeError(
          `locationEquivalenceTest: group[${idx}][${j}] must be a finite number`
        );
      }
      return v;
    });
  });

  const alpha = opts.alpha ?? 0.05;
  if (!(alpha > 0 && alpha < 1)) {
    throw new RangeError('locationEquivalenceTest: alpha must be in (0, 1)');
  }
  const requested = opts.method ?? 'auto';
  const k = cleanGroups.length;

  let chosen: Exclude<LocationEquivalenceMethod, 'auto'>;
  if (requested === 'auto') {
    let normalOk = true;
    for (let i = 0; i < k; i++) {
      const g = cleanGroups[i];
      if (g.length >= 8) {
        const ad = andersonDarlingTest(g);
        if (ad.pValue < 0.05) {
          normalOk = false;
          break;
        }
      } else if (g.length >= 3) {
        const jb = jarqueBera(g);
        if (jb.pValue < 0.05) {
          normalOk = false;
          break;
        }
      }
    }
    if (k === 2) {
      chosen = normalOk ? 'tTest' : 'mannWhitney';
    } else {
      let equalVarOk = true;
      if (normalOk && cleanGroups.every((g) => g.length >= 2)) {
        const lev = leveneTest(cleanGroups);
        if (lev.pValue < 0.05) equalVarOk = false;
      }
      chosen = normalOk && equalVarOk ? 'anova' : 'kruskalWallis';
    }
  } else {
    chosen = requested;
  }

  let statistic: f64;
  let pValue: f64;
  switch (chosen) {
    case 'tTest': {
      if (k !== 2) throw new RangeError('locationEquivalenceTest: tTest requires exactly 2 groups');
      const r = studentTTest(cleanGroups[0], cleanGroups[1]);
      statistic = r.statistic;
      pValue = r.pValue;
      break;
    }
    case 'mannWhitney': {
      if (k !== 2) {
        throw new RangeError('locationEquivalenceTest: mannWhitney requires exactly 2 groups');
      }
      const r = mannWhitneySync(cleanGroups[0], cleanGroups[1]);
      statistic = r.statistic;
      pValue = r.pValue;
      break;
    }
    case 'anova': {
      const r = anova(cleanGroups);
      statistic = r.fStatistic;
      pValue = r.pValue;
      break;
    }
    case 'kruskalWallis': {
      const r = kruskalWallis(...cleanGroups);
      statistic = r.statistic;
      pValue = r.pValue;
      break;
    }
    default: {
      const exhaustive: never = chosen;
      throw new TypeError(`locationEquivalenceTest: unknown method "${String(exhaustive)}"`);
    }
  }

  return { method: chosen, statistic, pValue, reject: pValue < alpha, alpha };
}
