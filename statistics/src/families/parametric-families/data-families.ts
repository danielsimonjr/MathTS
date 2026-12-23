/**
 * Distributions that a sample defines: the empirical distribution and the kernel estimates.
 *
 * @packageDocumentation
 */
import { type Distribution, type f64 } from '../types.js';
import { gammaSampleRng, normalSampleRng } from '../../probability-laws/gamma-sample.js';
import { rvDiscrete } from '../derived/rv-discrete.js';
import {
  logSumExpArray,
  normalLogCdfStd,
  normalLogSfStd,
  normalSfStd,
} from '../family-core/tail-math.js';
import { defineContinuousFamily, requirePositive } from './family-helper.js';

/** Read a non-empty sample of finite numbers. */
export function finiteSample(fn: string, data: unknown, name = 'data'): number[] {
  if (!Array.isArray(data) && !(ArrayBuffer.isView(data) && 'length' in data)) {
    throw new TypeError(`${fn}: ${name} must be an array of numbers`);
  }
  const out: number[] = Array.from(data as ArrayLike<number>);
  if (out.length === 0) throw new RangeError(`${fn}: ${name} must not be empty`);
  out.forEach((v, i) => {
    if (typeof v !== 'number') throw new TypeError(`${fn}: ${name}[${i}] must be a number`);
    if (!Number.isFinite(v)) throw new RangeError(`${fn}: ${name}[${i}] must be finite`);
  });
  return out;
}

/** Read `n` non-negative weights and scale them to the sum 1. */
export function normalizedWeights(fn: string, weights: unknown, n: number): number[] {
  if (weights === undefined) return new Array<number>(n).fill(1 / n);
  const w = finiteSample(fn, weights, 'weights');
  if (w.length !== n) throw new RangeError(`${fn}: weights must have the length of the data`);
  if (w.some((v) => v < 0)) throw new RangeError(`${fn}: weights must be non-negative`);
  const total = w.reduce((a, b) => a + b, 0);
  if (!(total > 0)) throw new RangeError(`${fn}: weights must have a positive sum`);
  return w.map((v) => v / total);
}

/** Options of {@link empiricalDist}. */
export interface EmpiricalDistOptions {
  /** Non-negative weight of each observation (default: equal weights). */
  weights?: ArrayLike<number>;
}

/**
 * Create the empirical distribution of a sample: a discrete law with the mass `count/n` at each
 * distinct observation. `ecdf` gives the step points of its distribution function.
 *
 * Wolfram: `EmpiricalDistribution[data]`, and `EmpiricalDistribution[weights -> data]` with
 * `options.weights`. The variance is the population variance (divisor `n`).
 *
 * @param data - Finite observations, not empty
 * @param options - Optional `weights`
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * const d = empiricalDist([1, 2, 2, 3]);
 * d.cdf(2); // 0.75
 * d.quantile(0.5); // 2
 * ```
 */
export function empiricalDist(
  data: ArrayLike<number>,
  options: EmpiricalDistOptions = {}
): Distribution {
  const values = finiteSample('empiricalDist', data);
  assertOptions('empiricalDist', options, ['weights']);
  const probs = normalizedWeights('empiricalDist', options.weights, values.length);
  return rvDiscrete({ values, probs });
}

/** Throw a `TypeError` for an options value that is not an object or that has an unknown key. */
export function assertOptions(fn: string, options: unknown, keys: readonly string[]): void {
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new TypeError(`${fn}: options must be an object`);
  }
  for (const key of Object.keys(options)) {
    if (!keys.includes(key)) {
      throw new TypeError(`${fn}: unknown option '${key}' (expected ${keys.join(', ')})`);
    }
  }
}

/** A symmetric smoothing kernel in its usual form (support `[-1, 1]`, or the unit normal). */
interface SmoothingKernel {
  pdf: (u: f64) => f64;
  /** Distribution function on `(-1, 1)`. */
  cdf: (u: f64) => f64;
  /** Second and fourth moment. */
  m2: f64;
  m4: f64;
  draw: (rng: () => number) => f64;
}

/** Draw from the density proportional to `(1 - u^2)^(shape - 1)`. */
const symmetricBeta =
  (shape: f64) =>
  (rng: () => number): f64 => {
    const a = gammaSampleRng(shape, rng);
    const b = gammaSampleRng(shape, rng);
    return (a - b) / (a + b);
  };

const KERNELS = {
  gaussian: {
    pdf: (u) => Math.exp(-0.5 * u * u) / Math.sqrt(2 * Math.PI),
    cdf: (u) => normalSfStd(-u),
    m2: 1,
    m4: 3,
    draw: normalSampleRng,
  },
  uniform: {
    pdf: () => 0.5,
    cdf: (u) => 0.5 * (1 + u),
    m2: 1 / 3,
    m4: 1 / 5,
    draw: (rng) => 2 * rng() - 1,
  },
  triangular: {
    pdf: (u) => 1 - Math.abs(u),
    cdf: (u) => (u < 0 ? 0.5 * (1 + u) ** 2 : 1 - 0.5 * (1 - u) ** 2),
    m2: 1 / 6,
    m4: 1 / 15,
    draw: (rng) => rng() - rng(),
  },
  epanechnikov: {
    pdf: (u) => 0.75 * (1 - u * u),
    cdf: (u) => 0.25 * (1 + u) ** 2 * (2 - u),
    m2: 1 / 5,
    m4: 3 / 35,
    draw: symmetricBeta(2),
  },
  biweight: {
    pdf: (u) => (15 / 16) * (1 - u * u) ** 2,
    cdf: (u) => ((1 + u) ** 3 * (8 - 9 * u + 3 * u * u)) / 16,
    m2: 1 / 7,
    m4: 1 / 21,
    draw: symmetricBeta(3),
  },
  triweight: {
    pdf: (u) => (35 / 32) * (1 - u * u) ** 3,
    cdf: (u) => ((1 + u) ** 4 * (16 - 29 * u + 20 * u * u - 5 * u ** 3)) / 32,
    m2: 1 / 9,
    m4: 1 / 33,
    draw: symmetricBeta(4),
  },
  cosine: {
    pdf: (u) => (Math.PI / 4) * Math.cos((Math.PI * u) / 2),
    cdf: (u) => Math.sin((Math.PI * (1 + u)) / 4) ** 2,
    m2: 1 - 8 / Math.PI ** 2,
    m4: 1 - 48 / Math.PI ** 2 + 384 / Math.PI ** 4,
    draw: (rng) => (2 / Math.PI) * Math.asin(2 * rng() - 1),
  },
  semicircle: {
    pdf: (u) => (2 / Math.PI) * Math.sqrt(1 - u * u),
    cdf: (u) => 0.5 + (u * Math.sqrt(1 - u * u) + Math.asin(u)) / Math.PI,
    m2: 1 / 4,
    m4: 1 / 8,
    draw: symmetricBeta(1.5),
  },
} satisfies Record<string, SmoothingKernel>;

/** Kernels of {@link kernelMixtureDist}. */
export type KernelMixtureKernel = keyof typeof KERNELS;

/** A change of variable that maps the support of the data onto the real line. */
interface SupportMap {
  support: readonly [f64, f64];
  forward: (x: f64) => f64;
  backward: (y: f64) => f64;
  /** `log(d forward / dx)`. */
  logJacobian: (x: f64) => f64;
}

/** The mixture of kernels of half width `h` at `centers`, seen through an optional map. */
function kernelMixture(
  kernelName: KernelMixtureKernel,
  h: f64,
  centers: readonly f64[],
  weights: readonly f64[],
  map?: SupportMap
): Distribution {
  const kernel: SmoothingKernel = KERNELS[kernelName];
  const gaussian = kernelName === 'gaussian';
  const n = centers.length;
  const mix = (term: (u: f64) => f64, y: f64): f64 => {
    let total = 0;
    for (let i = 0; i < n; i++) total += weights[i] * term((y - centers[i]) / h);
    return total;
  };
  const logMix = (term: (u: f64) => f64, y: f64): f64 =>
    logSumExpArray(centers.map((c, i) => Math.log(weights[i]) + term((y - c) / h)));
  const kernelCdf = (u: f64): f64 =>
    gaussian ? kernel.cdf(u) : u <= -1 ? 0 : u >= 1 ? 1 : kernel.cdf(u);
  const density = (y: f64): f64 =>
    mix((u) => (gaussian || Math.abs(u) < 1 ? kernel.pdf(u) : 0), y) / h;
  const logDensity = (y: f64): f64 =>
    gaussian
      ? logMix((u) => -0.5 * u * u, y) - 0.5 * Math.log(2 * Math.PI) - Math.log(h)
      : Math.log(density(y));

  let lowest = Infinity;
  let highest = -Infinity;
  for (const c of centers) {
    lowest = Math.min(lowest, c);
    highest = Math.max(highest, c);
  }
  const reach: readonly [f64, f64] = gaussian ? [-Infinity, Infinity] : [lowest - h, highest + h];

  let mean = 0;
  for (let i = 0; i < n; i++) mean += weights[i] * centers[i];
  let [variance, third, fourth] = [0, 0, 0];
  const [k2, k4] = [kernel.m2 * h * h, kernel.m4 * h ** 4];
  for (let i = 0; i < n; i++) {
    const d = centers[i] - mean;
    variance += weights[i] * (d * d + k2);
    third += weights[i] * (d ** 3 + 3 * d * k2);
    fourth += weights[i] * (d ** 4 + 6 * d * d * k2 + k4);
  }

  const forward = map?.forward ?? ((x: f64) => x);
  const cumulative = weights.slice();
  for (let i = 1; i < n; i++) cumulative[i] += cumulative[i - 1];
  const logpdf = (x: f64): f64 => logDensity(forward(x)) + (map?.logJacobian(x) ?? 0);
  // The mode is the best center after a few mean-shift-free comparisons on a fine local grid.
  let mode = map ? map.backward(centers[0]) : centers[0];
  let best = -Infinity;
  const [scanLo, scanHi] = [lowest - h, highest + h];
  const cells = Math.min(20_000, Math.max(512, Math.ceil((8 * (scanHi - scanLo)) / h)));
  for (let i = 0; i <= cells; i++) {
    const y = scanLo + ((scanHi - scanLo) * i) / cells;
    const x = map ? map.backward(y) : y;
    const v = logpdf(x);
    if (v > best) {
      best = v;
      mode = x;
    }
  }
  return defineContinuousFamily({
    support: map
      ? [
          reach[0] === -Infinity ? map.support[0] : map.backward(reach[0]),
          reach[1] === Infinity ? map.support[1] : map.backward(reach[1]),
        ]
      : reach,
    pdf: (x) => {
      const v = map ? Math.exp(logpdf(x)) : density(x);
      return Number.isNaN(v) ? 0 : v;
    },
    logpdf: (x) => {
      const v = logpdf(x);
      return Number.isNaN(v) ? -Infinity : v;
    },
    cdf: (x) => Math.min(1, mix(kernelCdf, forward(x))),
    sf: (x) =>
      Math.min(
        1,
        mix((u) => kernelCdf(-u), forward(x))
      ),
    logcdf: gaussian ? (x) => Math.min(0, logMix(normalLogCdfStd, forward(x))) : undefined,
    logsf: gaussian ? (x) => Math.min(0, logMix(normalLogSfStd, forward(x))) : undefined,
    bracket: map
      ? [map.backward(lowest - h), map.backward(highest + h)]
      : [lowest - h, highest + h],
    ...(map
      ? {}
      : {
          mean,
          variance,
          skewness: third / variance ** 1.5,
          kurtosis: fourth / variance ** 2 - 3,
        }),
    mode,
    draw: (rng) => {
      const u = rng() * cumulative[n - 1];
      let [lo, hi] = [0, n - 1];
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (u < cumulative[mid]) hi = mid;
        else lo = mid + 1;
      }
      const y = centers[lo] + h * kernel.draw(rng);
      return map ? map.backward(y) : y;
    },
  });
}

/** Options of {@link kernelMixtureDist}. */
export interface KernelMixtureOptions {
  /** Kernel function (default `'gaussian'`); the others have the support `[-1, 1]`. */
  kernel?: KernelMixtureKernel;
  /**
   * Bandwidth, or the rule that selects it. `'silverman'` (default) is
   * `0.9 min(s, IQR/1.349) n^(-1/5)`, `'scott'` is `1.059 s n^(-1/5)` and `'oversmooth'` is
   * `1.144 s n^(-1/5)`, with the sample standard deviation `s`.
   */
  bandwidth?: number | 'silverman' | 'scott' | 'oversmooth';
  /** Non-negative weight of each observation (default: equal weights). */
  weights?: ArrayLike<number>;
}

/** Sample quantile with linear interpolation of the sorted data (`numpy` default). */
function sortedQuantile(sorted: readonly f64[], p: f64): f64 {
  const pos = p * (sorted.length - 1);
  const i = Math.floor(pos);
  return i + 1 < sorted.length ? sorted[i] + (pos - i) * (sorted[i + 1] - sorted[i]) : sorted[i];
}

/** Bandwidth of a named rule for the Gaussian reference. */
function referenceBandwidth(fn: string, values: readonly f64[], rule: string): f64 {
  const n = values.length;
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const s = n > 1 ? Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)) : 0;
  if (!(s > 0)) {
    throw new RangeError(`${fn}: data without spread need a numeric bandwidth`);
  }
  const rate = n ** -0.2;
  switch (rule) {
    case 'silverman': {
      const sorted = values.slice().sort((a, b) => a - b);
      const iqr =
        (sortedQuantile(sorted, 0.75) - sortedQuantile(sorted, 0.25)) / 1.3489795003921634;
      return 0.9 * (iqr > 0 ? Math.min(s, iqr) : s) * rate;
    }
    case 'scott':
      return (4 / 3) ** 0.2 * s * rate;
    case 'oversmooth':
      // Terrell (1990): (243 R(K) / (35 mu_2(K)^2 n))^(1/5) for the Gaussian kernel.
      return (243 / (70 * Math.sqrt(Math.PI))) ** 0.2 * s * rate;
    default:
      throw new TypeError(
        `${fn}: bandwidth must be a positive number, 'silverman', 'scott' or 'oversmooth'`
      );
  }
}

/**
 * Create a kernel mixture distribution: the exact mixture of one kernel per observation, with no
 * interpolation and no truncation. `smoothKernelDistribution` is the interpolated form.
 *
 * Wolfram: `KernelMixtureDistribution[data, bw, kernel]`. Moments, tails and quantiles are those of
 * the mixture, so the variance is `Var(data) + h^2 Var(kernel)`.
 *
 * @param data - Finite observations, not empty
 * @param options - Kernel, bandwidth and weights
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * kernelMixtureDist([0], { bandwidth: 1 }).pdf(0); // 0.3989422804014327
 * ```
 */
export function kernelMixtureDist(
  data: ArrayLike<number>,
  options: KernelMixtureOptions = {}
): Distribution {
  const fn = 'kernelMixtureDist';
  const values = finiteSample(fn, data);
  assertOptions(fn, options, ['kernel', 'bandwidth', 'weights']);
  const kernel = options.kernel ?? 'gaussian';
  if (!Object.hasOwn(KERNELS, kernel)) {
    throw new TypeError(`${fn}: kernel must be one of ${Object.keys(KERNELS).join(', ')}`);
  }
  const weights = normalizedWeights(fn, options.weights, values.length);
  const chosen = options.bandwidth ?? 'silverman';
  const h = typeof chosen === 'number' ? chosen : referenceBandwidth(fn, values, chosen);
  requirePositive(fn, 'bandwidth', h);
  return positiveWeightMixture(kernel, h, values, weights);
}

/** `kernelMixture` without the observations of weight 0. */
function positiveWeightMixture(
  kernel: KernelMixtureKernel,
  h: f64,
  values: readonly f64[],
  weights: readonly f64[],
  map?: SupportMap
): Distribution {
  const kept = values.map((_, i) => i).filter((i) => weights[i] > 0);
  return kernelMixture(
    kernel,
    h,
    kept.map((i) => values[i]),
    kept.map((i) => weights[i]),
    map
  );
}

/** Options of {@link kernelDist}. */
export interface KernelDistOptions {
  /** Kernel (default `'normal'`). Every kernel is scaled to the variance 1, as in MATLAB. */
  kernel?: 'normal' | 'box' | 'triangle' | 'epanechnikov';
  /** Bandwidth, the standard deviation of one kernel (default: the normal reference rule). */
  bandwidth?: number;
  /** Support of the density: `'unbounded'` (default), `'positive'` or `[lower, upper]`. */
  support?: 'unbounded' | 'positive' | readonly [number, number];
  /** Non-negative weight or count of each observation (default: 1 each). */
  frequency?: ArrayLike<number>;
}

/** A kernel estimate with the options that define it. */
export interface KernelDistribution extends Distribution {
  /** Bandwidth on the scale of the (transformed) data. */
  readonly bandwidth: number;
  /** Kernel name. */
  readonly kernel: NonNullable<KernelDistOptions['kernel']>;
}

/** MATLAB kernel name, the usual kernel, and the half width that gives it the variance 1. */
const MATLAB_KERNELS: Record<
  NonNullable<KernelDistOptions['kernel']>,
  { name: KernelMixtureKernel; halfWidth: f64 }
> = {
  normal: { name: 'gaussian', halfWidth: 1 },
  box: { name: 'uniform', halfWidth: Math.sqrt(3) },
  triangle: { name: 'triangular', halfWidth: Math.sqrt(6) },
  epanechnikov: { name: 'epanechnikov', halfWidth: Math.sqrt(5) },
};

/** Median of a weighted sample (the mean of the two middle values when the weight splits evenly). */
function weightedMedian(values: readonly f64[], weights: readonly f64[]): f64 {
  const order = values
    .map((_, i) => i)
    .filter((i) => weights[i] > 0)
    .sort((i, j) => values[i] - values[j]);
  const half = weights.reduce((a, b) => a + b, 0) / 2;
  let acc = 0;
  for (let k = 0; k < order.length; k++) {
    acc += weights[order[k]];
    if (Math.abs(acc - half) <= 1e-12 * half && k + 1 < order.length) {
      return (values[order[k]] + values[order[k + 1]]) / 2;
    }
    if (acc > half) return values[order[k]];
  }
  return values[order[order.length - 1]];
}

/**
 * Create a kernel distribution with the conventions of MATLAB `KernelDistribution`
 * (`fitdist(x, 'Kernel')`).
 *
 * Every kernel has the variance 1, so the bandwidth is a standard deviation. The default bandwidth
 * is `sigma (4/(3n))^(1/5)` with `sigma = median(|x - median(x)|)/0.6745`. A bounded support
 * smooths `log(x - lower)` or `log((x - lower)/(upper - x))` and transforms the density back.
 *
 * @param data - Finite observations, not empty, strictly inside `support`
 * @param options - Kernel, bandwidth, support and frequencies
 * @returns A {@link KernelDistribution}
 *
 * @example
 * ```ts
 * kernelDist([0], { bandwidth: 1, kernel: 'box' }).pdf(0); // 0.28867513459481287
 * ```
 */
export function kernelDist(
  data: ArrayLike<number>,
  options: KernelDistOptions = {}
): KernelDistribution {
  const fn = 'kernelDist';
  const values = finiteSample(fn, data);
  assertOptions(fn, options, ['kernel', 'bandwidth', 'support', 'frequency']);
  const kernel = options.kernel ?? 'normal';
  if (!Object.hasOwn(MATLAB_KERNELS, kernel)) {
    throw new TypeError(`${fn}: kernel must be one of ${Object.keys(MATLAB_KERNELS).join(', ')}`);
  }
  const map = supportMap(fn, options.support ?? 'unbounded');
  if (map && values.some((v) => v <= map.support[0] || v >= map.support[1])) {
    throw new RangeError(`${fn}: every observation must be strictly inside the support`);
  }
  const y = map ? values.map(map.forward) : values;
  const weights = normalizedWeights(fn, options.frequency, values.length);
  const count =
    options.frequency === undefined
      ? values.length
      : finiteSample(fn, options.frequency, 'frequency').reduce((a, b) => a + b, 0);
  let bandwidth = options.bandwidth;
  if (bandwidth === undefined) {
    const center = weightedMedian(y, weights);
    let sigma =
      weightedMedian(
        y.map((v) => Math.abs(v - center)),
        weights
      ) / 0.6745;
    if (!(sigma > 0)) {
      const kept = y.filter((_, i) => weights[i] > 0);
      sigma = Math.max(...kept) - Math.min(...kept);
    }
    bandwidth = sigma > 0 ? sigma * (4 / (3 * count)) ** 0.2 : 1;
  }
  if (typeof bandwidth !== 'number') throw new TypeError(`${fn}: bandwidth must be a number`);
  requirePositive(fn, 'bandwidth', bandwidth);
  const { name, halfWidth } = MATLAB_KERNELS[kernel];
  const dist = positiveWeightMixture(name, bandwidth * halfWidth, y, weights, map);
  return Object.assign(dist, { bandwidth, kernel });
}

/** The map of a `support` option; `undefined` for the whole line. */
function supportMap(
  fn: string,
  support: NonNullable<KernelDistOptions['support']>
): SupportMap | undefined {
  if (support === 'unbounded') return undefined;
  const [lower, upper]: readonly unknown[] =
    support === 'positive' ? [0, Infinity] : Array.isArray(support) ? support : [];
  if (typeof lower !== 'number' || typeof upper !== 'number' || !(lower < upper)) {
    throw new TypeError(`${fn}: support must be 'unbounded', 'positive' or [lower, upper]`);
  }
  if (lower === -Infinity && upper === Infinity) return undefined;
  if (lower === -Infinity) {
    throw new RangeError(`${fn}: a support with only an upper bound is not defined`);
  }
  if (upper === Infinity) {
    return {
      support: [lower, Infinity],
      forward: (x) => Math.log(x - lower),
      backward: (y) => lower + Math.exp(y),
      logJacobian: (x) => -Math.log(x - lower),
    };
  }
  return {
    support: [lower, upper],
    forward: (x) => Math.log((x - lower) / (upper - x)),
    backward: (y) =>
      y > 0
        ? (lower * Math.exp(-y) + upper) / (1 + Math.exp(-y))
        : (lower + upper * Math.exp(y)) / (1 + Math.exp(y)),
    logJacobian: (x) => Math.log((upper - lower) / ((x - lower) * (upper - x))),
  };
}
