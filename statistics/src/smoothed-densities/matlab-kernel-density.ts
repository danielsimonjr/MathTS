import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import {
  assertOptions,
  finiteSample,
  kernelDist,
  type KernelDistOptions,
} from '../families/parametric-families/data-families.js';
import { type Distribution } from '../families/types.js';

/** Function that {@link ksdensity} estimates. */
export type KsdensityFunction = 'pdf' | 'cdf' | 'icdf' | 'survivor' | 'cumhazard';

/** Options of {@link ksdensity}. */
export interface KsdensityOptions {
  /** Function to estimate (default `'pdf'`). */
  function?: KsdensityFunction;
  /** Kernel, scaled to the variance 1 (default `'normal'`). */
  kernel?: KernelDistOptions['kernel'];
  /** Standard deviation of one kernel (default: `MAD/0.6745 (4/(3n))^(1/5)`). */
  bandwidth?: number;
  /** Support of the density: `'unbounded'` (default), `'positive'` or `[lower, upper]`. */
  support?: KernelDistOptions['support'];
  /** How a bounded support is handled: smooth the logarithm (default) or reflect the data. */
  boundaryCorrection?: 'log' | 'reflection';
  /** Non-negative weight of each observation. */
  weights?: ArrayLike<number>;
  /** Number of points when `pts` is not given (default 100). */
  numPoints?: number;
}

/** Result of {@link ksdensity}. */
export interface KsdensityResult {
  /** Estimates at `xi`. */
  f: number[];
  /** Points: those given, or a grid over the data. */
  xi: number[];
  /** Bandwidth, on the scale where the data are smoothed. */
  bandwidth: number;
}

/** Bounds of a support option. */
function supportBounds(fn: string, support: unknown): [number, number] {
  if (support === undefined || support === 'unbounded') return [-Infinity, Infinity];
  if (support === 'positive') return [0, Infinity];
  if (Array.isArray(support) && support.length === 2) {
    const [a, b]: unknown[] = support;
    if (typeof a === 'number' && typeof b === 'number' && a < b) return [a, b];
  }
  throw new TypeError(`${fn}: support must be 'unbounded', 'positive' or [lower, upper]`);
}

/** Half width of the grid beyond the data, in bandwidths: the kernel support, at most 3. */
const GRID_MARGIN: Record<NonNullable<KernelDistOptions['kernel']>, number> = {
  normal: 3,
  box: Math.sqrt(3),
  triangle: Math.sqrt(6),
  epanechnikov: Math.sqrt(5),
};

/** Kernel estimate on `[a, b]` by reflection of the data at the finite bounds. */
function reflected(
  data: number[],
  bounds: readonly [number, number],
  options: KsdensityOptions,
  bandwidth: number
): Pick<Distribution, 'pdf' | 'cdf' | 'sf' | 'quantile'> {
  const [a, b] = bounds;
  const mirrors = [a, b].filter(Number.isFinite);
  const all = [data, ...mirrors.map((m) => data.map((v) => 2 * m - v))].flat();
  const one = options.weights ? Array.from(options.weights) : data.map(() => 1);
  const dist = kernelDist(all, {
    kernel: options.kernel,
    bandwidth,
    frequency: [one, ...mirrors.map(() => one)].flat(),
  });
  // Mass inside the bounds; it is 1/copies up to the kernels that reach over both bounds.
  const below = a === -Infinity ? 0 : dist.cdf(a);
  const mass = (b === Infinity ? 1 : dist.cdf(b)) - below;
  const inside = (x: number): boolean => x >= a && x <= b;
  return {
    pdf: (x) => (inside(x) ? dist.pdf(x) / mass : Number.isNaN(x) ? NaN : 0),
    cdf: (x) => (x <= a ? 0 : x >= b ? 1 : (dist.cdf(x) - below) / mass),
    sf: (x) => (x <= a ? 1 : x >= b ? 0 : 1 - (dist.cdf(x) - below) / mass),
    quantile: (p) => (p === 0 ? a : p === 1 ? b : dist.quantile(below + p * mass)),
  };
}

/**
 * Kernel smoothing estimate of a density or another function of a sample (MATLAB `ksdensity`).
 *
 * The default bandwidth is the MATLAB rule: `MAD/0.6745 (4/(3n))^(1/5)`, with the median absolute
 * deviation `MAD`. (`gaussianKDE` has the rule `0.9 min(sd, IQR/1.34) n^(-1/5)`.) `kernelDist` gives
 * the same estimate as a distribution object, and {@link mvksdensity} is the multivariate form.
 *
 * @param x - Observations
 * @param pts - Points to evaluate; probabilities for `'icdf'`. By default 100 points, equally
 *   spaced on the scale where the data are smoothed, that cover the data and three bandwidths
 *   more (less for a kernel with a shorter support); for `'icdf'` the probabilities `i/(m + 1)`
 * @param options - Function, kernel, bandwidth, support, weights
 * @returns Estimates, points and bandwidth
 *
 * @example
 * ```ts
 * ksdensity([1, 2, 3, 4, 5, 9], [3]).bandwidth; // 1.6461...
 * ```
 */
export function ksdensity(
  x: ArrayLike<number> | VectorMatrix,
  pts?: ArrayLike<number> | null,
  options: KsdensityOptions = {}
): KsdensityResult {
  const fn = 'ksdensity';
  assertOptions(fn, options, [
    'function',
    'kernel',
    'bandwidth',
    'support',
    'boundaryCorrection',
    'weights',
    'numPoints',
  ]);
  const data = finiteSample(fn, numberVector(fn, x), 'x');
  const which = options.function ?? 'pdf';
  if (!['pdf', 'cdf', 'icdf', 'survivor', 'cumhazard'].includes(which)) {
    throw new TypeError(`${fn}: function must be 'pdf', 'cdf', 'icdf', 'survivor' or 'cumhazard'`);
  }
  const correction = options.boundaryCorrection ?? 'log';
  if (correction !== 'log' && correction !== 'reflection') {
    throw new TypeError(`${fn}: boundaryCorrection must be 'log' or 'reflection'`);
  }
  const [a, b] = supportBounds(fn, options.support);
  const bounded = a !== -Infinity || b !== Infinity;
  if (data.some((v) => v < a || v > b)) {
    throw new RangeError(`${fn}: every observation must be inside the support`);
  }
  const { kernel, bandwidth, weights: frequency } = options;
  if (bandwidth !== undefined && !(bandwidth > 0 && bandwidth < Infinity)) {
    throw new RangeError(`${fn}: bandwidth must be a positive finite number`);
  }
  const useReflection = bounded && correction === 'reflection';
  const base = kernelDist(data, {
    kernel,
    bandwidth,
    // Weights that do not sum to n must not change the size n of the bandwidth rule.
    frequency: frequency && scaledWeights(fn, frequency, data.length),
    support: useReflection ? undefined : options.support,
  });
  const estimate = useReflection ? reflected(data, [a, b], options, base.bandwidth) : base;

  const m = options.numPoints ?? 100;
  if (!Number.isInteger(m) || m < 1) {
    throw new RangeError(`${fn}: numPoints must be a positive integer`);
  }
  let xi: number[];
  if (pts !== undefined && pts !== null) {
    xi = Array.from(numberVector(fn, pts));
  } else if (which === 'icdf') {
    xi = Array.from({ length: m }, (_, i) => (i + 1) / (m + 1));
  } else {
    const smoothedInLog = bounded && !useReflection;
    const forward = (v: number): number =>
      !smoothedInLog ? v : b === Infinity ? Math.log(v - a) : Math.log((v - a) / (b - v));
    const back = (y: number): number =>
      !smoothedInLog
        ? Math.min(b, Math.max(a, y))
        : b === Infinity
          ? a + Math.exp(y)
          : a + (b - a) / (1 + Math.exp(-y));
    const y = data.map(forward);
    const margin = GRID_MARGIN[kernel ?? 'normal'] * base.bandwidth;
    let [from, to] = [Infinity, -Infinity];
    for (const v of y) [from, to] = [Math.min(from, v), Math.max(to, v)];
    [from, to] = [from - margin, to + margin];
    if (useReflection) [from, to] = [Math.max(from, a), Math.min(to, b)];
    xi = Array.from({ length: m }, (_, i) =>
      back(m === 1 ? (from + to) / 2 : from + ((to - from) * i) / (m - 1))
    );
  }
  const value = (v: number): number => {
    switch (which) {
      case 'pdf':
        return estimate.pdf(v);
      case 'cdf':
        return estimate.cdf(v);
      case 'survivor':
        return estimate.sf(v);
      case 'cumhazard':
        return -Math.log(estimate.sf(v));
      case 'icdf':
        return v < 0 || v > 1 ? NaN : estimate.quantile(v);
    }
  };
  return { f: xi.map(value), xi, bandwidth: base.bandwidth };
}

/** Weights with the sum `n`. */
function scaledWeights(fn: string, weights: ArrayLike<number>, n: number): number[] {
  const w = finiteSample(fn, weights, 'weights');
  if (w.length !== n) throw new RangeError(`${fn}: weights must have one entry for each row`);
  if (w.some((v) => v < 0)) throw new RangeError(`${fn}: weights must not be negative`);
  const total = w.reduce((s, v) => s + v, 0);
  if (!(total > 0)) throw new RangeError(`${fn}: the weights must have a positive sum`);
  return w.map((v) => (v * n) / total);
}

/** Options of {@link mvksdensity}. */
export interface MvksdensityOptions {
  /** Function to estimate (default `'pdf'`). */
  function?: 'pdf' | 'cdf' | 'survivor';
  /** Kernel of each coordinate, scaled to the variance 1 (default `'normal'`). */
  kernel?: KernelDistOptions['kernel'];
  /**
   * Standard deviation of one kernel: a number, or one for each coordinate. The default is the
   * rule of Silverman, `sd (4/((d + 2) n))^(1/(d + 4))` (MATLAB has no default).
   */
  bandwidth?: number | ArrayLike<number>;
  /** Support of each coordinate, or one support for all (default `'unbounded'`). */
  support?: 'unbounded' | 'positive' | readonly (readonly [number, number])[];
  /** Non-negative weight of each observation. */
  weights?: ArrayLike<number>;
}

/** Result of {@link mvksdensity}. */
export interface MvksdensityResult {
  /** Estimate at each row of `pts`. */
  f: number[];
  /** Bandwidth of each coordinate, on the scale where the data are smoothed. */
  bandwidth: number[];
}

type Rows = readonly (readonly number[])[];

function numericRows(fn: string, name: string, value: unknown): number[][] {
  let source = value;
  if (typeof source === 'object' && source !== null && 'toArray' in source) {
    const { toArray } = source;
    if (typeof toArray === 'function') source = toArray.call(source);
  }
  if (!Array.isArray(source) || source.some((r) => !Array.isArray(r))) {
    throw new TypeError(`${fn}: ${name} must be an array of rows`);
  }
  const width: number = source[0]?.length ?? 0;
  return source.map((row: unknown[]) => {
    if (row.length !== width) throw new RangeError(`${fn}: the rows of ${name} differ in length`);
    return row.map((v) => {
      if (typeof v !== 'number') throw new TypeError(`${fn}: ${name} must hold numbers`);
      return v;
    });
  });
}

/**
 * Multivariate kernel smoothing estimate with a product kernel (MATLAB `mvksdensity`).
 *
 * @param x - Observations, as rows
 * @param pts - Points to evaluate, as rows
 * @param options - Function, kernel, bandwidth, support and weights
 * @returns One estimate for each point, and the bandwidths
 *
 * @example
 * ```ts
 * mvksdensity([[0, 0]], [[0, 0]], { bandwidth: 1 }).f; // [0.15915494309189537]
 * ```
 */
export function mvksdensity(
  x: Rows | VectorMatrix,
  pts: Rows | VectorMatrix,
  options: MvksdensityOptions = {}
): MvksdensityResult {
  const fn = 'mvksdensity';
  assertOptions(fn, options, ['function', 'kernel', 'bandwidth', 'support', 'weights']);
  const data = numericRows(fn, 'x', x);
  const points = numericRows(fn, 'pts', pts);
  const n = data.length;
  const d = data[0]?.length ?? 0;
  if (n === 0 || d === 0) throw new RangeError(`${fn}: x must not be empty`);
  if (data.some((row) => !row.every(Number.isFinite))) {
    throw new RangeError(`${fn}: x must hold finite numbers`);
  }
  if (points.some((row) => row.length !== d)) {
    throw new RangeError(`${fn}: the rows of pts must have ${d} numbers`);
  }
  const which = options.function ?? 'pdf';
  if (which !== 'pdf' && which !== 'cdf' && which !== 'survivor') {
    throw new TypeError(`${fn}: function must be 'pdf', 'cdf' or 'survivor'`);
  }
  const perAxis = Array.isArray(options.support) ? options.support : undefined;
  if (perAxis && perAxis.length !== d) {
    throw new RangeError(`${fn}: support must have one [lower, upper] for each coordinate`);
  }
  const axes = Array.from({ length: d }, (_, j) => {
    const [a, b] = supportBounds(fn, perAxis ? perAxis[j] : options.support);
    if (a === -Infinity && b !== Infinity) {
      throw new RangeError(`${fn}: a support with only an upper bound is not defined`);
    }
    const free = a === -Infinity;
    return {
      a,
      b,
      map: (v: number): number =>
        free ? v : b === Infinity ? Math.log(v - a) : Math.log((v - a) / (b - v)),
      slope: (v: number): number =>
        free ? 1 : b === Infinity ? 1 / (v - a) : (b - a) / ((v - a) * (b - v)),
    };
  });
  const smoothed = data.map((row) =>
    row.map((v, j) => {
      if (v <= axes[j].a || v >= axes[j].b) {
        throw new RangeError(`${fn}: every observation must be strictly inside the support`);
      }
      return axes[j].map(v);
    })
  );
  const weights = options.weights
    ? scaledWeights(fn, options.weights, n).map((w) => w / n)
    : data.map(() => 1 / n);

  const given = options.bandwidth;
  let bandwidth: number[];
  if (given === undefined) {
    if (n < 2) throw new RangeError(`${fn}: the default bandwidth needs at least two rows`);
    const factor = (4 / ((d + 2) * n)) ** (1 / (d + 4));
    bandwidth = axes.map((_, j) => {
      const mean = smoothed.reduce((s, row) => s + row[j], 0) / n;
      const variance = smoothed.reduce((s, row) => s + (row[j] - mean) ** 2, 0) / (n - 1);
      return Math.sqrt(variance) * factor;
    });
  } else {
    bandwidth = typeof given === 'number' ? axes.map(() => given) : Array.from(given);
  }
  if (bandwidth.length !== d) {
    throw new RangeError(`${fn}: bandwidth must have one entry for each coordinate`);
  }
  if (bandwidth.some((h) => !(h > 0) || h === Infinity)) {
    throw new RangeError(`${fn}: bandwidth must be positive and finite`);
  }

  // One kernel with the bandwidth 1 at 0; it also checks the kernel name.
  const unit = kernelDist([0], { kernel: options.kernel, bandwidth: 1 });
  const f = points.map((point) => {
    if (point.some(Number.isNaN)) return NaN;
    if (which === 'pdf' && point.some((v, j) => v <= axes[j].a || v >= axes[j].b)) return 0;
    if (which === 'cdf' && point.some((v, j) => v <= axes[j].a)) return 0;
    if (which === 'survivor' && point.some((v, j) => v >= axes[j].b)) return 0;
    const y = point.map((v, j) =>
      v <= axes[j].a ? -Infinity : v >= axes[j].b ? Infinity : axes[j].map(v)
    );
    let sum = 0;
    for (let i = 0; i < n; i++) {
      let product = weights[i];
      for (let j = 0; j < d && product !== 0; j++) {
        const u = (y[j] - smoothed[i][j]) / bandwidth[j];
        product *=
          which === 'pdf'
            ? (unit.pdf(u) * axes[j].slope(point[j])) / bandwidth[j]
            : which === 'cdf'
              ? unit.cdf(u)
              : unit.sf(u);
      }
      sum += product;
    }
    return sum;
  });
  return { f, bandwidth };
}
