import { type Distribution, type SampleNOptions, type f64 } from '../types.js';
import { _sampleNDispatch } from '../sampling.js';
import { _normalCdfStd } from '../scalars.js';
import { buildDistribution } from '../family-core/distribution-builder.js';
import {
  invertContinuousLogTail,
  logSumExpArray,
  normalLogCdfStd,
  normalLogSfStd,
  normalSfStd,
} from '../family-core/tail-math.js';

/** Supported smoothing kernels for {@link smoothKernelDistribution}. */
export type KernelName =
  'gaussian' | 'epanechnikov' | 'triangular' | 'uniform' | 'biweight' | 'cosine';

/**
 * Options for {@link smoothKernelDistribution} (Wolfram `SmoothKernelDistribution` / `KernelMixtureDistribution`).
 */
export interface SmoothKernelOptions {
  /** Smoothing kernel (default `'gaussian'`). */
  kernel?: KernelName;
  /** Positive bandwidth `h` (defaults to Silverman's rule of thumb). */
  bandwidth?: f64;
  /**
   * Number of interpolation grid points used for fast interpolated evaluation (Wolfram `InterpolationPoints`).
   * Omit or set `0` for exact kernel evaluation.
   */
  interpolationPoints?: number;
  /**
   * Maximum number of bandwidths to extend support beyond `[min(data), max(data)]`
   * (Wolfram `MaxExtraBandwidths`, default `3`).
   */
  maxExtraBandwidths?: f64;
  /**
   * Maximum number of mixture kernels retained (Wolfram `MaxMixtureKernels`).
   * When `data.length > maxMixtureKernels`, data is binned into weighted kernel centers.
   */
  maxMixtureKernels?: number;
}

/** A smooth kernel density distribution exposing its bandwidth and Wolfram kernel metadata. */
export interface SmoothKernelDistribution extends Distribution {
  /** Selected smoothing bandwidth `h`. */
  readonly bandwidth: f64;
  /** Kernel family name. */
  readonly kernel: KernelName;
  /** Configured interpolation grid size (`0` when exact). */
  readonly interpolationPoints: number;
  /** Configured extra-bandwidth padding factor (`MaxExtraBandwidths`). */
  readonly maxExtraBandwidths: f64;
  /** Configured mixture kernel cap (`MaxMixtureKernels`). */
  readonly maxMixtureKernels: number;
}

const SQRT_2PI = Math.sqrt(2 * Math.PI);
const HALF_LOG_2PI = 0.5 * Math.log(2 * Math.PI);

function kernelPdf(kernel: KernelName, u: f64): f64 {
  const au = Math.abs(u);
  switch (kernel) {
    case 'gaussian':
      return Math.exp(-0.5 * u * u) / SQRT_2PI;
    case 'epanechnikov':
      return au <= 1 ? 0.75 * (1 - u * u) : 0;
    case 'triangular':
      return au <= 1 ? 1 - au : 0;
    case 'uniform':
      return au <= 1 ? 0.5 : 0;
    case 'biweight':
      return au <= 1 ? (15 / 16) * (1 - u * u) ** 2 : 0;
    case 'cosine':
      return au <= 1 ? (Math.PI / 4) * Math.cos((Math.PI * u) / 2) : 0;
  }
}

function kernelCdf(kernel: KernelName, u: f64): f64 {
  if (kernel === 'gaussian') return _normalCdfStd(u);
  if (u <= -1) return 0;
  if (u >= 1) return 1;
  switch (kernel) {
    case 'epanechnikov':
      return 0.5 + 0.75 * u - 0.25 * u * u * u;
    case 'triangular':
      return u < 0 ? 0.5 * (1 + u) * (1 + u) : 1 - 0.5 * (1 - u) * (1 - u);
    case 'uniform':
      return 0.5 * (u + 1);
    case 'biweight':
      return 0.5 + (15 / 16) * (u - (2 / 3) * u * u * u + (1 / 5) * u ** 5);
    case 'cosine':
      return 0.5 * (1 + Math.sin((Math.PI * u) / 2));
  }
}

function kernelSf(kernel: KernelName, u: f64): f64 {
  if (kernel === 'gaussian') return normalSfStd(u);
  return kernelCdf(kernel, -u);
}

function kernelVariance(kernel: KernelName): f64 {
  switch (kernel) {
    case 'gaussian':
      return 1;
    case 'epanechnikov':
      return 1 / 5;
    case 'triangular':
      return 1 / 6;
    case 'uniform':
      return 1 / 3;
    case 'biweight':
      return 1 / 7;
    case 'cosine':
      return 1 - 8 / (Math.PI * Math.PI);
  }
}

function kernelSample(kernel: KernelName, rng: () => number): f64 {
  switch (kernel) {
    case 'gaussian': {
      const u1 = Math.max(1e-300, rng());
      const u2 = rng();
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    }
    case 'uniform':
      return 2 * rng() - 1;
    case 'triangular':
      return rng() + rng() - 1;
    case 'cosine':
      return (2 / Math.PI) * Math.asin(2 * rng() - 1);
    case 'epanechnikov':
    case 'biweight': {
      // Rejection sampling on [-1, 1]
      const peak = kernel === 'epanechnikov' ? 0.75 : 15 / 16;
      for (;;) {
        const x = 2 * rng() - 1;
        if (rng() * peak <= kernelPdf(kernel, x)) return x;
      }
    }
  }
}

/**
 * Construct a smooth kernel density {@link Distribution} from 1-D sample data
 * (Wolfram `SmoothKernelDistribution` / `KernelMixtureDistribution`).
 *
 * Supports Silverman bandwidth selection, six standard kernels, optional grid interpolation
 * (`interpolationPoints`), support padding (`maxExtraBandwidths`), and linear binning into at most
 * `maxMixtureKernels` weighted kernels.
 *
 * @param data - Non-empty numeric sample
 * @param opts - Kernel, bandwidth, `interpolationPoints`, `maxExtraBandwidths`, and `maxMixtureKernels`
 * @returns {@link SmoothKernelDistribution}
 */
export function smoothKernelDistribution(
  data: ArrayLike<f64>,
  opts: SmoothKernelOptions = {}
): SmoothKernelDistribution {
  if (data === null || data === undefined || (!Array.isArray(data) && !ArrayBuffer.isView(data))) {
    throw new TypeError('smoothKernelDistribution: data must be an array or typed array');
  }
  const n = data.length;
  if (n === 0) {
    throw new RangeError('smoothKernelDistribution: data must be non-empty');
  }
  const sorted = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const v = data[i];
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new RangeError(`smoothKernelDistribution: data[${i}] must be a finite number`);
    }
    sorted[i] = v;
  }
  sorted.sort();

  const kernel: KernelName = opts.kernel ?? 'gaussian';
  const validKernels: readonly KernelName[] = [
    'gaussian',
    'epanechnikov',
    'triangular',
    'uniform',
    'biweight',
    'cosine',
  ];
  if (!validKernels.includes(kernel)) {
    throw new TypeError(`smoothKernelDistribution: unknown kernel "${String(kernel)}"`);
  }

  // Compute sample mean, sample std, and IQR for Silverman's rule of thumb.
  let sum = 0;
  for (let i = 0; i < n; i++) sum += sorted[i];
  const sampleMean = sum / n;
  let sq = 0;
  for (let i = 0; i < n; i++) {
    const d = sorted[i] - sampleMean;
    sq += d * d;
  }
  const sampleStd = n > 1 ? Math.sqrt(sq / (n - 1)) : 1;
  const q25 = sorted[Math.floor(0.25 * (n - 1))];
  const q75 = sorted[Math.floor(0.75 * (n - 1))];
  const iqrScale = (q75 - q25) / 1.3489795003921634;
  const spread =
    iqrScale > 0 && sampleStd > 0 ? Math.min(sampleStd, iqrScale) : sampleStd > 0 ? sampleStd : 1;

  const h = opts.bandwidth ?? 0.9 * spread * Math.pow(n, -0.2);
  if (typeof h !== 'number' || !Number.isFinite(h) || h <= 0) {
    throw new RangeError(
      `smoothKernelDistribution: bandwidth must be finite and positive (got ${h})`
    );
  }

  const maxExtraBandwidths = opts.maxExtraBandwidths ?? 3;
  if (
    typeof maxExtraBandwidths !== 'number' ||
    !Number.isFinite(maxExtraBandwidths) ||
    maxExtraBandwidths < 0
  ) {
    throw new RangeError(
      'smoothKernelDistribution: maxExtraBandwidths must be finite and non-negative'
    );
  }

  const interpolationPoints = opts.interpolationPoints ?? 0;
  if (!Number.isInteger(interpolationPoints) || interpolationPoints < 0) {
    throw new RangeError(
      'smoothKernelDistribution: interpolationPoints must be a non-negative integer'
    );
  }

  const maxMixtureKernels = opts.maxMixtureKernels ?? n;
  if (!Number.isInteger(maxMixtureKernels) || maxMixtureKernels < 1) {
    throw new RangeError('smoothKernelDistribution: maxMixtureKernels must be a positive integer');
  }

  // Apply linear binning when n > maxMixtureKernels.
  let centers: Float64Array;
  let weights: Float64Array;
  const xMin = sorted[0];
  const xMax = sorted[n - 1];
  if (n > maxMixtureKernels && xMax > xMin) {
    const m = maxMixtureKernels;
    centers = new Float64Array(m);
    weights = new Float64Array(m);
    const step = (xMax - xMin) / (m - 1 || 1);
    for (let j = 0; j < m; j++) centers[j] = xMin + j * step;
    for (let i = 0; i < n; i++) {
      const pos = (sorted[i] - xMin) / step;
      const idx = Math.min(m - 2, Math.max(0, Math.floor(pos)));
      const frac = pos - idx;
      weights[idx] += (1 - frac) / n;
      weights[idx + 1] += frac / n;
    }
  } else {
    centers = sorted;
    weights = new Float64Array(n);
    weights.fill(1 / n);
  }

  const m = centers.length;
  const logWeights = new Float64Array(m);
  const cumWeights = new Float64Array(m);
  let wAcc = 0;
  for (let i = 0; i < m; i++) {
    logWeights[i] = weights[i] > 0 ? Math.log(weights[i]) : -Infinity;
    wAcc += weights[i];
    cumWeights[i] = i === m - 1 ? 1 : wAcc;
  }

  const logH = Math.log(h);
  const support: [f64, f64] =
    kernel === 'gaussian' && interpolationPoints === 0
      ? [-Infinity, Infinity]
      : [xMin - maxExtraBandwidths * h, xMax + maxExtraBandwidths * h];

  const exactPdf = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    let total = 0;
    for (let i = 0; i < m; i++) {
      if (weights[i] > 0) total += weights[i] * kernelPdf(kernel, (x - centers[i]) / h);
    }
    return total / h;
  };
  const exactCdf = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    let total = 0;
    for (let i = 0; i < m; i++) {
      if (weights[i] > 0) total += weights[i] * kernelCdf(kernel, (x - centers[i]) / h);
    }
    return Math.min(1, Math.max(0, total));
  };
  const exactSf = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    let total = 0;
    for (let i = 0; i < m; i++) {
      if (weights[i] > 0) total += weights[i] * kernelSf(kernel, (x - centers[i]) / h);
    }
    return Math.min(1, Math.max(0, total));
  };

  // Optional piecewise-linear interpolation table on [xMin - pad, xMax + pad].
  let pdfFn = exactPdf;
  if (interpolationPoints >= 2) {
    const gridLo = xMin - maxExtraBandwidths * h;
    const gridHi = xMax + maxExtraBandwidths * h;
    const gridStep = (gridHi - gridLo) / (interpolationPoints - 1);
    const gridY = new Float64Array(interpolationPoints);
    for (let i = 0; i < interpolationPoints; i++) {
      gridY[i] = exactPdf(gridLo + i * gridStep);
    }
    pdfFn = (x: f64): f64 => {
      if (Number.isNaN(x)) return NaN;
      if (x < gridLo || x > gridHi) return 0;
      const pos = (x - gridLo) / gridStep;
      const idx = Math.min(interpolationPoints - 2, Math.max(0, Math.floor(pos)));
      const frac = pos - idx;
      return gridY[idx] * (1 - frac) + gridY[idx + 1] * frac;
    };
  }

  const logpdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (kernel === 'gaussian' && interpolationPoints === 0) {
      const terms: f64[] = [];
      for (let i = 0; i < m; i++) {
        if (weights[i] === 0) continue;
        const z = (x - centers[i]) / h;
        terms.push(logWeights[i] - 0.5 * z * z - logH - HALF_LOG_2PI);
      }
      return logSumExpArray(terms);
    }
    const d = pdfFn(x);
    return d <= 0 ? -Infinity : Math.log(d);
  };

  const logcdfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (kernel === 'gaussian') {
      const terms: f64[] = [];
      for (let i = 0; i < m; i++) {
        if (weights[i] > 0) terms.push(logWeights[i] + normalLogCdfStd((x - centers[i]) / h));
      }
      return Math.min(0, logSumExpArray(terms));
    }
    const c = exactCdf(x);
    return c <= 0 ? -Infinity : c >= 1 ? 0 : Math.log(c);
  };

  const logsfFn = (x: f64): f64 => {
    if (Number.isNaN(x)) return NaN;
    if (kernel === 'gaussian') {
      const terms: f64[] = [];
      for (let i = 0; i < m; i++) {
        if (weights[i] > 0) terms.push(logWeights[i] + normalLogSfStd((x - centers[i]) / h));
      }
      return Math.min(0, logSumExpArray(terms));
    }
    const s = exactSf(x);
    return s <= 0 ? -Infinity : s >= 1 ? 0 : Math.log(s);
  };

  // Exact mixture mean and variance: Var = Var(centers) + h^2 * Var(K)
  let mean = 0;
  for (let i = 0; i < m; i++) mean += weights[i] * centers[i];
  let centerVar = 0;
  for (let i = 0; i < m; i++) {
    const d = centers[i] - mean;
    centerVar += weights[i] * d * d;
  }
  const variance = centerVar + h * h * kernelVariance(kernel);
  const std = Math.sqrt(variance);

  // Mode: highest density across centers.
  let modeVal = centers[0];
  let bestP = -1;
  for (let i = 0; i < m; i++) {
    const p = pdfFn(centers[i]);
    if (p > bestP) {
      bestP = p;
      modeVal = centers[i];
    }
  }

  const initLo = xMin - h;
  const initHi = xMax + h;
  const quantileFn = (p: f64): f64 => {
    if (Number.isNaN(p)) return NaN;
    if (p <= 0) return support[0];
    if (p >= 1) return support[1];
    if (p > 0.5) {
      return invertContinuousLogTail(Math.log1p(-p), logsfFn, true, support, {
        lo: initLo,
        hi: initHi,
      });
    }
    return invertContinuousLogTail(Math.log(p), logcdfFn, false, support, {
      lo: initLo,
      hi: initHi,
    });
  };

  const drawOne = (rng: () => number): f64 => {
    const u = rng();
    let idx = m - 1;
    for (let i = 0; i < m; i++) {
      if (u <= cumWeights[i]) {
        idx = i;
        break;
      }
    }
    return centers[idx] + h * kernelSample(kernel, rng);
  };

  const dist = buildDistribution({
    kind: 'continuous',
    loc: 0,
    scale: 1,
    support,
    pdf: pdfFn,
    logpdf: logpdfFn,
    cdf: exactCdf,
    logcdf: logcdfFn,
    sf: exactSf,
    logsf: logsfFn,
    quantile: quantileFn,
    mean,
    variance,
    skewness:
      std > 0
        ? (() => {
            let m3 = 0;
            const kv = h * h * kernelVariance(kernel);
            for (let i = 0; i < m; i++) {
              const d = centers[i] - mean;
              m3 += weights[i] * (d * d * d + 3 * d * kv);
            }
            return m3 / (std * std * std);
          })()
        : NaN,
    kurtosis: NaN,
    mode: modeVal,
    sample: () => drawOne(Math.random),
    sampleN: (count: number, sampleOpts?: SampleNOptions) =>
      _sampleNDispatch(null, [], count, sampleOpts, (sz, rng) => {
        const out = new Float64Array(sz);
        for (let i = 0; i < sz; i++) out[i] = drawOne(rng);
        return out;
      }),
  });

  return {
    ...dist,
    bandwidth: h,
    kernel,
    interpolationPoints,
    maxExtraBandwidths,
    maxMixtureKernels,
  };
}
