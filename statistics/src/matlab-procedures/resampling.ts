import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { assertOptions, normalizedWeights } from '../families/parametric-families/data-families.js';
import { type Generator } from '../random-generators/generator.js';
import { streamOf, type StreamOptions } from './random-stream.js';

/** Options of {@link bootstrp}. */
export interface BootstrpOptions extends StreamOptions {
  /** Relative probability of drawing each observation (default: equal). */
  weights?: ArrayLike<number>;
}

/** Result of {@link bootstrp}. */
export interface BootstrpResult {
  /** `nboot x p` matrix: row `b` holds the statistic of resample `b`. */
  bootstat: number[][];
  /** `n x nboot` matrix: column `b` holds the 0-based indices of the observations of resample `b`. */
  bootsam: number[][];
}

/** Function that draws an index with the given probabilities (they have the sum 1). */
function indexSampler(gen: Generator, weights: readonly number[]): () => number {
  const cumulative: number[] = [];
  let sum = 0;
  for (const w of weights) cumulative.push((sum += w));
  return () => {
    const u = gen.random() * sum;
    let [lo, hi] = [0, cumulative.length - 1];
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (u < cumulative[mid]) hi = mid;
      else lo = mid + 1;
    }
    // Rounding at the upper end must not select a value of weight 0.
    while (weights[lo] === 0) lo--;
    return lo;
  };
}

/** Uniform or weighted index sampler. */
function samplerOf(gen: Generator, n: number, weights: readonly number[] | null): () => number {
  return weights === null ? () => Math.floor(gen.random() * n) : indexSampler(gen, weights);
}

function readCount(fn: string, name: string, value: unknown): number {
  if (typeof value !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
  if (!Number.isInteger(value) || value < 1) {
    throw new RangeError(`${fn}: ${name} must be a positive integer`);
  }
  return value;
}

/** The numbers of a statistic: a number, or a nested array read row by row. */
export function flattenStatistic(fn: string, value: unknown): number[] {
  if (typeof value === 'number') return [value];
  if (Array.isArray(value)) return value.flatMap((v: unknown) => flattenStatistic(fn, v));
  if (ArrayBuffer.isView(value) && !(value instanceof DataView)) {
    return Array.from(value as Float64Array, Number);
  }
  throw new TypeError(`${fn}: bootfun must return a number or an array of numbers`);
}

/** The data sets of a bootstrap, checked for the same positive number of observations. */
export function columnsOf(
  fn: string,
  data: readonly unknown[] | { sets: readonly (readonly unknown[])[] }
): unknown[][] {
  if (typeof data !== 'object' || data === null)
    throw new TypeError(`${fn}: data must be an array`);
  const sets: readonly unknown[] = 'sets' in data ? data.sets : [data];
  const columns = sets.map((set) => {
    if (Array.isArray(set)) return set as unknown[];
    if (ArrayBuffer.isView(set) && !(set instanceof DataView))
      return Array.from(set as Float64Array);
    throw new TypeError(`${fn}: data must be an array`);
  });
  const n = columns[0]?.length ?? 0;
  if (n === 0) throw new RangeError(`${fn}: data must not be empty`);
  if (columns.some((c) => c.length !== n)) {
    throw new RangeError(`${fn}: the data sets must have the same number of observations`);
  }
  return columns;
}

/**
 * Bootstrap replicates of a statistic (MATLAB `bootstrp`).
 *
 * Draws `nboot` resamples of the observations with replacement and applies `bootfun` to each. An
 * observation is an element of a vector or a row of a matrix. `data` can hold several data sets
 * with the same number of observations: give them as `{ sets: [...] }`; each resample then takes
 * the same observations from each set, so pairs stay together. `bootstrapCI` gives a confidence
 * interval instead.
 *
 * @param nboot - Number of resamples
 * @param bootfun - Statistic: a number or an array of numbers from the resampled data
 * @param data - One data set, or `{ sets }` for several
 * @param options - `weights`, and the random stream (`seed` or `stream`)
 *
 * @example
 * ```ts
 * const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
 * bootstrp(100, mean, [1, 2, 3, 4], { seed: 1 }).bootstat.length; // 100
 * ```
 */
export function bootstrp<T>(
  nboot: number,
  bootfun: (sample: T[]) => unknown,
  data: readonly T[],
  options?: BootstrpOptions
): BootstrpResult;
export function bootstrp<S extends readonly (readonly unknown[])[]>(
  nboot: number,
  bootfun: (...samples: { -readonly [K in keyof S]: S[K][number][] }) => unknown,
  data: { sets: readonly [...S] },
  options?: BootstrpOptions
): BootstrpResult;
export function bootstrp(
  nboot: number,
  bootfun: (...samples: never[]) => unknown,
  data: readonly unknown[] | { sets: readonly (readonly unknown[])[] },
  options: BootstrpOptions = {}
): BootstrpResult {
  const fn = 'bootstrp';
  assertOptions(fn, options, ['weights', 'stream', 'seed']);
  const replicates = readCount(fn, 'nboot', nboot);
  if (typeof bootfun !== 'function') throw new TypeError(`${fn}: bootfun must be a function`);
  const columns = columnsOf(fn, data);
  const n = columns[0].length;
  const weights = options.weights === undefined ? null : normalizedWeights(fn, options.weights, n);
  const next = samplerOf(streamOf(fn, options), n, weights);
  const statistic = bootfun as (...samples: unknown[][]) => unknown;
  const bootstat: number[][] = [];
  const bootsam = Array.from({ length: n }, () => new Array<number>(replicates));
  for (let b = 0; b < replicates; b++) {
    const index = Array.from({ length: n }, next);
    index.forEach((v, i) => (bootsam[i][b] = v));
    bootstat.push(flattenStatistic(fn, statistic(...columns.map((c) => index.map((i) => c[i])))));
  }
  return { bootstat, bootsam };
}

/** Options of {@link datasample}. */
export interface DatasampleOptions extends StreamOptions {
  /** 0-based dimension to sample along (default 0: elements of a vector, rows of a matrix). */
  dim?: number;
  /** Draw with replacement (default `true`). */
  replace?: boolean;
  /** Relative probability of drawing each observation (default: equal). */
  weights?: ArrayLike<number>;
}

/** Result of {@link datasample}. */
export interface DatasampleResult<T> {
  /** The drawn observations. */
  sample: T[];
  /** Their 0-based indices in the data. */
  indices: number[];
}

/**
 * Draw `k` observations from data, with or without replacement (MATLAB `datasample`).
 *
 * Without replacement and with weights, each draw is proportional to the weights of the
 * observations that are left. `pickRandom` always draws with replacement.
 *
 * @param data - Vector, matrix or nested array
 * @param k - Number of observations
 * @param options - `dim`, `replace`, `weights`, and the random stream (`seed` or `stream`)
 *
 * @example
 * ```ts
 * datasample([10, 20, 30], 3, { replace: false, seed: 1 }).sample.sort(); // [10, 20, 30]
 * ```
 */
export function datasample<T>(
  data: readonly T[],
  k: number,
  options: DatasampleOptions = {}
): DatasampleResult<T> {
  const fn = 'datasample';
  assertOptions(fn, options, ['dim', 'replace', 'weights', 'stream', 'seed']);
  const { dim = 0, replace = true } = options;
  const count = readCount(fn, 'k', k);
  if (typeof replace !== 'boolean') throw new TypeError(`${fn}: replace must be a boolean`);
  if (!Array.isArray(data)) throw new TypeError(`${fn}: data must be an array`);
  if (!Number.isInteger(dim) || dim < 0) {
    throw new RangeError(`${fn}: dim must be a non-negative integer`);
  }
  let level: readonly unknown[] = data;
  for (let d = 0; d < dim; d++) {
    const next: unknown = level[0];
    if (!Array.isArray(next)) throw new RangeError(`${fn}: the data have no dimension ${dim}`);
    level = next;
  }
  const n = level.length;
  if (n === 0) throw new RangeError(`${fn}: data must not be empty`);
  const weights = options.weights === undefined ? null : normalizedWeights(fn, options.weights, n);
  const gen = streamOf(fn, options);
  let indices: number[];
  if (replace) {
    indices = Array.from({ length: count }, samplerOf(gen, n, weights));
  } else {
    const available = weights === null ? n : weights.filter((w) => w > 0).length;
    if (count > available) {
      throw new RangeError(`${fn}: k must be at most ${available} without replacement`);
    }
    indices = weights === null ? partialShuffle(gen, n, count) : weightedDraws(gen, weights, count);
  }
  const take = (node: unknown, depth: number): unknown => {
    if (!Array.isArray(node)) throw new RangeError(`${fn}: the data must be a full array`);
    if (depth > 0) return node.map((v: unknown) => take(v, depth - 1));
    if (node.length !== n) throw new RangeError(`${fn}: the data must be a full array`);
    return indices.map((i) => node[i] as unknown);
  };
  return { sample: take(data, dim) as T[], indices };
}

/** The first `k` entries of a random permutation of `0 .. n-1`. */
function partialShuffle(gen: Generator, n: number, k: number): number[] {
  const all = Array.from({ length: n }, (_, i) => i);
  for (let i = 0; i < k; i++) {
    const j = i + Math.floor(gen.random() * (n - i));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all.slice(0, k);
}

/** `k` distinct indices, each draw proportional to the weights that are left. */
function weightedDraws(gen: Generator, weights: readonly number[], k: number): number[] {
  const left = weights.slice();
  return Array.from({ length: k }, () => {
    const i = indexSampler(gen, left)();
    left[i] = 0;
    return i;
  });
}

/** Function that {@link ecdf} estimates. */
export type EcdfFunction = 'cdf' | 'survivor' | 'cumulative hazard';

/** Options of the Kaplan-Meier form of `ecdf`. */
export interface EcdfOptions {
  /** 1 (or `true`) for a right-censored observation, 0 for an exact one. */
  censoring?: ArrayLike<number | boolean>;
  /** Count of each observation. */
  frequency?: ArrayLike<number>;
  /** What to estimate (default `'cdf'`). */
  function?: EcdfFunction;
  /** Significance level of the confidence bounds (default 0.05). */
  alpha?: number;
}

/** Step estimate of a distribution, survivor or cumulative hazard function. */
export interface EcdfEstimate {
  /** The smallest observation, then the distinct uncensored observations. */
  x: number[];
  /** Value of the estimate from each `x` on; the first one is the value before any event. */
  y: number[];
  /** Pointwise lower confidence bound (Greenwood); NaN where there is no standard error. */
  lower: number[];
  /** Pointwise upper confidence bound. */
  upper: number[];
  /** Value of the step function at `t`. */
  evaluate: (t: number) => number;
}

/** Kaplan-Meier estimate with normal confidence bounds: the options form of `ecdf`. */
export function productLimitEstimate(
  data: ArrayLike<number> | VectorMatrix,
  options: EcdfOptions,
  normalQuantile: (p: number) => number
): EcdfEstimate {
  const fn = 'ecdf';
  assertOptions(fn, options, ['censoring', 'frequency', 'function', 'alpha']);
  const what = options.function ?? 'cdf';
  if (what !== 'cdf' && what !== 'survivor' && what !== 'cumulative hazard') {
    throw new TypeError(`${fn}: function must be 'cdf', 'survivor' or 'cumulative hazard'`);
  }
  const { alpha = 0.05 } = options;
  if (typeof alpha !== 'number') throw new TypeError(`${fn}: alpha must be a number`);
  if (!(alpha > 0 && alpha < 1)) throw new RangeError(`${fn}: alpha must be in (0, 1)`);
  const x = numberVector(fn, data);
  const read = (
    name: string,
    v: ArrayLike<number | boolean> | undefined,
    value: number
  ): number[] => {
    const out = v === undefined ? new Array<number>(x.length).fill(value) : Array.from(v, Number);
    if (out.length !== x.length) throw new RangeError(`${fn}: ${name} must have the length of x`);
    return out;
  };
  const censored = read('censoring', options.censoring, 0);
  const frequency = read('frequency', options.frequency, 1);
  if (censored.some((c) => c !== 0 && c !== 1 && !Number.isNaN(c))) {
    throw new RangeError(`${fn}: censoring must hold 0 and 1`);
  }
  if (frequency.some((f) => f < 0)) throw new RangeError(`${fn}: frequency must be non-negative`);
  const order = Array.from(x.keys())
    .filter((i) => !Number.isNaN(x[i]) && !Number.isNaN(censored[i]) && frequency[i] > 0)
    .sort((a, b) => x[a] - x[b]);
  if (order.length === 0) throw new RangeError(`${fn}: x has no valid observation`);

  let atRisk = order.reduce((s, i) => s + frequency[i], 0);
  const steps: { x: number; deaths: number; risk: number }[] = [];
  for (let i = 0; i < order.length;) {
    const at = x[order[i]];
    let [deaths, gone] = [0, 0];
    for (; i < order.length && x[order[i]] === at; i++) {
      gone += frequency[order[i]];
      if (censored[order[i]] === 0) deaths += frequency[order[i]];
    }
    if (deaths > 0) steps.push({ x: at, deaths, risk: atRisk });
    atRisk -= gone;
  }

  const z = normalQuantile(1 - alpha / 2);
  const start = what === 'survivor' ? 1 : 0;
  const out: Omit<EcdfEstimate, 'evaluate'> = {
    x: [x[order[0]]],
    y: [start],
    lower: [NaN],
    upper: [NaN],
  };
  let [survivor, greenwood, hazard, hazardVariance] = [1, 0, 0, 0];
  for (const { x: at, deaths, risk } of steps) {
    survivor *= 1 - deaths / risk;
    greenwood += deaths / (risk * (risk - deaths));
    hazard += deaths / risk;
    hazardVariance += deaths / (risk * risk);
    const value = what === 'cdf' ? 1 - survivor : what === 'survivor' ? survivor : hazard;
    const se =
      what === 'cumulative hazard'
        ? Math.sqrt(hazardVariance)
        : risk === deaths
          ? NaN
          : survivor * Math.sqrt(greenwood);
    out.x.push(at);
    out.y.push(value);
    out.lower.push(Math.max(0, value - z * se));
    out.upper.push(what === 'cumulative hazard' ? value + z * se : Math.min(1, value + z * se));
  }
  const evaluate = (t: number): number => {
    if (Number.isNaN(t)) return NaN;
    let i = 0;
    while (i + 1 < out.x.length && out.x[i + 1] <= t) i++;
    return out.y[i];
  };
  return { ...out, evaluate };
}
