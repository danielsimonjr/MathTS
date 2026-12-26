/**
 * Spatial and edge-preserving signal/image filters matching Wolfram Language /
 * Mathematica conventions for both 1-D vectors and 2-D arrays:
 * - {@link BilateralFilter}
 * - {@link GradientFilter}
 * - {@link LaplacianFilter}
 * - {@link MeanShiftFilter}
 * - {@link TotalVariationFilter}
 *
 * All filters use replicate ("Fixed") boundary padding by default (matching Wolfram
 * Language's `Padding -> "Fixed"`), preserve input dimensions (1-D -> 1-D, 2-D -> 2-D),
 * and reject invalid types or non-finite parameters with clear `TypeError`/`RangeError`.
 *
 * @packageDocumentation
 */
import { assertAllocSize } from '../../shared/limits.js';

/** 1-D or 2-D numeric array accepted by spatial filters. */
export type SpatialData = readonly number[] | Float64Array | readonly (readonly number[])[];

/** Scale specification for Gaussian-derivative filters: radius `r` (`sigma = r/2`) or `[radius, sigma]`. */
export type GaussianScaleSpec = number | readonly [number, number];

/** Options for {@link BilateralFilter}. */
export interface BilateralFilterOptions {
  /** Override the integer spatial kernel radius (default `max(1, ceil(3 * r))`). */
  radius?: number;
}

/** Options for {@link GradientFilter}. */
export interface GradientFilterOptions {
  /** For 1-D input, return the signed derivative instead of magnitude (default `false`). */
  signed?: boolean;
}

/** Options for {@link MeanShiftFilter}. */
export interface MeanShiftFilterOptions {
  /** Maximum mode-seeking iterations per pixel/sample (default `20`). */
  maxIterations?: number;
  /** Convergence tolerance on value update (default `1e-5`). */
  tolerance?: number;
}

/** Options for {@link TotalVariationFilter}. */
export interface TotalVariationFilterOptions {
  /** Maximum Chambolle dual-projection iterations (default `200`). */
  maxIterations?: number;
  /** Primal-update convergence tolerance (default `1e-7`). */
  tolerance?: number;
  /** 2-D TV norm variant: `'isotropic'` (default) or `'anisotropic'`. */
  method?: 'isotropic' | 'anisotropic';
}

/** A 1-D or 2-D input as flat row-major data (internal, shared by the Wolfram filters). */
export interface ParsedSpatial {
  is2D: boolean;
  rows: number;
  cols: number;
  flat: Float64Array;
}

type NumericTypedArray =
  | Float64Array
  | Float32Array
  | Int32Array
  | Uint32Array
  | Int16Array
  | Uint16Array
  | Int8Array
  | Uint8Array
  | Uint8ClampedArray;

function isNumericTypedArray(x: unknown): x is NumericTypedArray {
  return (
    x instanceof Float64Array ||
    x instanceof Float32Array ||
    x instanceof Int32Array ||
    x instanceof Uint32Array ||
    x instanceof Int16Array ||
    x instanceof Uint16Array ||
    x instanceof Int8Array ||
    x instanceof Uint8Array ||
    x instanceof Uint8ClampedArray
  );
}

/** Read 1-D or 2-D numeric data into a flat buffer (internal). */
export function parseSpatialData(fn: string, data: unknown): ParsedSpatial {
  if (isNumericTypedArray(data)) {
    const n = data.length;
    assertAllocSize(fn, [n]);
    const flat = new Float64Array(n);
    for (let i = 0; i < n; i++) flat[i] = data[i];
    return { is2D: false, rows: 1, cols: n, flat };
  }
  if (!Array.isArray(data)) {
    throw new TypeError(`${fn}: expected a 1-D or 2-D numeric array (got ${typeof data})`);
  }
  if (data.length === 0) {
    return { is2D: false, rows: 0, cols: 0, flat: new Float64Array(0) };
  }
  const first: unknown = data[0];
  if (Array.isArray(first) || isNumericTypedArray(first)) {
    const rows = data.length;
    const cols = first.length;
    assertAllocSize(fn, [rows, cols]);
    const flat = new Float64Array(rows * cols);
    for (let r = 0; r < rows; r++) {
      const row: unknown = data[r];
      if (!Array.isArray(row) && !isNumericTypedArray(row)) {
        throw new TypeError(`${fn}: expected a rectangular 2-D numeric array`);
      }
      if (row.length !== cols) {
        throw new RangeError(
          `${fn}: ragged 2-D input (row ${r} has length ${row.length}, expected ${cols})`
        );
      }
      for (let c = 0; c < cols; c++) {
        const v: unknown = row[c];
        if (typeof v !== 'number') {
          throw new TypeError(`${fn}: expected numeric entries (got ${typeof v})`);
        }
        flat[r * cols + c] = v;
      }
    }
    return { is2D: true, rows, cols, flat };
  }
  const n = data.length;
  assertAllocSize(fn, [n]);
  const flat = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const v = data[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${fn}: expected numeric entries (got ${typeof v})`);
    }
    flat[i] = v;
  }
  return { is2D: false, rows: 1, cols: n, flat };
}

/** Give a flat result the 1-D or 2-D shape of its input (internal). */
export function formatSpatialOutput(
  parsed: ParsedSpatial,
  out: Float64Array
): number[] | number[][] {
  if (!parsed.is2D) return Array.from(out);
  const { rows, cols } = parsed;
  const mat = new Array<number[]>(rows);
  for (let r = 0; r < rows; r++) {
    const row = new Array<number>(cols);
    const base = r * cols;
    for (let c = 0; c < cols; c++) row[c] = out[base + c];
    mat[r] = row;
  }
  return mat;
}

function clampIdx(i: number, n: number): number {
  return i < 0 ? 0 : i >= n ? n - 1 : i;
}

/** Read a radius or a `[radius, sigma]` pair (internal). */
export function parseGaussianScale(
  fn: string,
  scale: GaussianScaleSpec
): { radius: number; sigma: number } {
  if (typeof scale === 'number') {
    if (!Number.isFinite(scale) || !(scale > 0)) {
      throw new RangeError(`${fn}: radius r must be positive and finite (got ${scale})`);
    }
    const radius = Math.max(1, Math.ceil(scale));
    const sigma = scale / 2;
    return { radius, sigma };
  }
  if (
    Array.isArray(scale) &&
    scale.length === 2 &&
    typeof scale[0] === 'number' &&
    typeof scale[1] === 'number'
  ) {
    const [r, s] = scale;
    if (!Number.isFinite(r) || !(r > 0) || !Number.isFinite(s) || !(s > 0)) {
      throw new RangeError(`${fn}: [radius, sigma] must contain positive finite numbers`);
    }
    return { radius: Math.max(1, Math.ceil(r)), sigma: s };
  }
  throw new TypeError(`${fn}: radius must be a positive number or [radius, sigma] pair`);
}

/** Sampled Gaussian and its first and second derivative kernels (internal). */
export function gaussianKernels(
  radius: number,
  sigma: number
): { g0: Float64Array; g1: Float64Array; g2: Float64Array } {
  const len = 2 * radius + 1;
  const g0 = new Float64Array(len);
  const g1 = new Float64Array(len);
  const g2 = new Float64Array(len);
  const s2 = sigma * sigma;
  let sum0 = 0;
  for (let i = -radius; i <= radius; i++) {
    const w = Math.exp(-(i * i) / (2 * s2));
    g0[i + radius] = w;
    sum0 += w;
  }
  for (let k = 0; k < len; k++) g0[k] /= sum0;

  // 1st derivative kernel normalized so sum_i (-i) * g1[i] = 1 (exact unit slope on f(x) = x).
  let norm1 = 0;
  for (let i = -radius; i <= radius; i++) {
    const v = (-i / s2) * g0[i + radius];
    g1[i + radius] = v;
    norm1 += -i * v;
  }
  if (Math.abs(norm1) > 1e-15) {
    for (let k = 0; k < len; k++) g1[k] /= norm1;
  }

  // 2nd derivative kernel zero-mean corrected and normalized so sum_i (i^2 / 2) * g2[i] = 1.
  let mean2 = 0;
  for (let i = -radius; i <= radius; i++) {
    const v = ((i * i - s2) / (s2 * s2)) * g0[i + radius];
    g2[i + radius] = v;
    mean2 += v;
  }
  mean2 /= len;
  let norm2 = 0;
  for (let i = -radius; i <= radius; i++) {
    g2[i + radius] -= mean2;
    norm2 += 0.5 * i * i * g2[i + radius];
  }
  if (Math.abs(norm2) > 1e-15) {
    for (let k = 0; k < len; k++) g2[k] /= norm2;
  }

  return { g0, g1, g2 };
}

/** 1-D convolution with replicate ("Fixed") padding using symmetric kernel centered at `radius`. */
export function convolve1DReplicate(
  src: Float64Array,
  n: number,
  kernel: Float64Array,
  radius: number
): Float64Array {
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let k = -radius; k <= radius; k++) {
      s += src[clampIdx(i - k, n)] * kernel[k + radius];
    }
    out[i] = s;
  }
  return out;
}

/** Separable 2-D convolution (`rowKernel` along columns, `colKernel` along rows) with replicate padding. */
export function convolve2DSeparable(
  flat: Float64Array,
  rows: number,
  cols: number,
  rowKernel: Float64Array,
  colKernel: Float64Array,
  radius: number
): Float64Array {
  const tmp = new Float64Array(rows * cols);
  for (let r = 0; r < rows; r++) {
    const base = r * cols;
    for (let c = 0; c < cols; c++) {
      let s = 0;
      for (let k = -radius; k <= radius; k++) {
        s += flat[base + clampIdx(c - k, cols)] * rowKernel[k + radius];
      }
      tmp[base + c] = s;
    }
  }
  const out = new Float64Array(rows * cols);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let s = 0;
      for (let k = -radius; k <= radius; k++) {
        s += tmp[clampIdx(r - k, rows) * cols + c] * colKernel[k + radius];
      }
      out[r * cols + c] = s;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// BilateralFilter
// ---------------------------------------------------------------------------

/**
 * Edge-preserving bilateral filter for 1-D signals and 2-D images, matching
 * Wolfram Language `BilateralFilter[data, r, mu]`.
 *
 * Weights each neighbor by `exp(-dist^2 / (2 r^2)) * exp(-(v_q - v_p)^2 / (2 mu^2))`,
 * smoothing flat regions while preserving sharp edges.
 *
 * @param data - 1-D vector or 2-D rectangular array
 * @param r - Spatial Gaussian standard deviation (`r > 0`)
 * @param mu - Range (intensity) Gaussian standard deviation (`mu > 0`)
 * @param opts - Optional `{ radius? }` overriding spatial neighborhood radius
 * @returns Filtered array with the same shape as `data`
 */
export function BilateralFilter(
  data: readonly number[] | Float64Array,
  r: number,
  mu: number,
  opts?: BilateralFilterOptions
): number[];
export function BilateralFilter(
  data: readonly (readonly number[])[],
  r: number,
  mu: number,
  opts?: BilateralFilterOptions
): number[][];
export function BilateralFilter(
  data: SpatialData,
  r: number,
  mu: number,
  opts?: BilateralFilterOptions
): number[] | number[][] {
  if (typeof r !== 'number' || !Number.isFinite(r) || !(r > 0)) {
    throw new RangeError(`BilateralFilter: spatial sigma r must be positive and finite (got ${r})`);
  }
  if (typeof mu !== 'number' || !Number.isFinite(mu) || !(mu > 0)) {
    throw new RangeError(`BilateralFilter: range sigma mu must be positive and finite (got ${mu})`);
  }
  const parsed = parseSpatialData('BilateralFilter', data);
  if (parsed.flat.length === 0) return [];

  const radius = opts?.radius ?? Math.max(1, Math.ceil(3 * r));
  if (!Number.isInteger(radius) || radius < 0) {
    throw new RangeError(`BilateralFilter: radius must be a non-negative integer (got ${radius})`);
  }
  const inv2r2 = 1 / (2 * r * r);
  const inv2mu2 = 1 / (2 * mu * mu);
  const { is2D, rows, cols, flat } = parsed;
  const out = new Float64Array(flat.length);

  if (!is2D) {
    const spatialW = new Float64Array(2 * radius + 1);
    for (let k = -radius; k <= radius; k++) spatialW[k + radius] = Math.exp(-k * k * inv2r2);
    for (let i = 0; i < cols; i++) {
      const center = flat[i];
      let wSum = 0;
      let vSum = 0;
      for (let k = -radius; k <= radius; k++) {
        const val = flat[clampIdx(i + k, cols)];
        const diff = val - center;
        const w = spatialW[k + radius] * Math.exp(-diff * diff * inv2mu2);
        wSum += w;
        vSum += w * val;
      }
      out[i] = wSum > 0 ? vSum / wSum : center;
    }
  } else {
    const winSide = 2 * radius + 1;
    const spatialW = new Float64Array(winSide * winSide);
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        spatialW[(dr + radius) * winSide + (dc + radius)] = Math.exp(-(dr * dr + dc * dc) * inv2r2);
      }
    }
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const center = flat[row * cols + col];
        let wSum = 0;
        let vSum = 0;
        for (let dr = -radius; dr <= radius; dr++) {
          const rr = clampIdx(row + dr, rows);
          const wRow = (dr + radius) * winSide;
          for (let dc = -radius; dc <= radius; dc++) {
            const cc = clampIdx(col + dc, cols);
            const val = flat[rr * cols + cc];
            const diff = val - center;
            const w = spatialW[wRow + (dc + radius)] * Math.exp(-diff * diff * inv2mu2);
            wSum += w;
            vSum += w * val;
          }
        }
        out[row * cols + col] = wSum > 0 ? vSum / wSum : center;
      }
    }
  }

  return formatSpatialOutput(parsed, out);
}

// ---------------------------------------------------------------------------
// GradientFilter
// ---------------------------------------------------------------------------

/**
 * Gaussian-derivative gradient magnitude filter for 1-D signals and 2-D arrays,
 * matching Wolfram Language `GradientFilter[data, r]`.
 *
 * Uses normalized first-order Gaussian derivative kernels with scale `sigma = r / 2`
 * and radius `ceil(r)` (or explicit `[radius, sigma]`), returning `|du/dx|` for 1-D
 * (or signed `du/dx` with `{ signed: true }`) and `sqrt((du/dx)^2 + (du/dy)^2)` for 2-D.
 *
 * @param data - 1-D vector or 2-D rectangular array
 * @param r - Filter radius `r > 0` or `[radius, sigma]`
 * @param opts - Optional `{ signed? }`
 * @returns Gradient magnitude array with the same shape as `data`
 */
export function GradientFilter(
  data: readonly number[] | Float64Array,
  r: GaussianScaleSpec,
  opts?: GradientFilterOptions
): number[];
export function GradientFilter(
  data: readonly (readonly number[])[],
  r: GaussianScaleSpec,
  opts?: GradientFilterOptions
): number[][];
export function GradientFilter(
  data: SpatialData,
  r: GaussianScaleSpec,
  opts?: GradientFilterOptions
): number[] | number[][] {
  const { radius, sigma } = parseGaussianScale('GradientFilter', r);
  const parsed = parseSpatialData('GradientFilter', data);
  if (parsed.flat.length === 0) return [];
  const { g0, g1 } = gaussianKernels(radius, sigma);
  const { is2D, rows, cols, flat } = parsed;

  if (!is2D) {
    const gx = convolve1DReplicate(flat, cols, g1, radius);
    if (!opts?.signed) {
      for (let i = 0; i < cols; i++) gx[i] = Math.abs(gx[i]);
    }
    return formatSpatialOutput(parsed, gx);
  }

  const gx = convolve2DSeparable(flat, rows, cols, g1, g0, radius);
  const gy = convolve2DSeparable(flat, rows, cols, g0, g1, radius);
  const mag = new Float64Array(flat.length);
  for (let i = 0; i < flat.length; i++) mag[i] = Math.hypot(gx[i], gy[i]);
  return formatSpatialOutput(parsed, mag);
}

// ---------------------------------------------------------------------------
// LaplacianFilter
// ---------------------------------------------------------------------------

/**
 * Laplacian-of-Gaussian filter for 1-D signals and 2-D arrays, matching Wolfram
 * Language `LaplacianFilter[data, r]`.
 *
 * Computes `d^2(G_sigma * u)/dx^2` (1-D) or `d^2(G_sigma * u)/dx^2 + d^2(G_sigma * u)/dy^2`
 * (2-D) with zero-mean, second-derivative-normalized kernels so constant and linear
 * fields evaluate to `0`.
 *
 * @param data - 1-D vector or 2-D rectangular array
 * @param r - Filter radius `r > 0` or `[radius, sigma]`
 * @returns Filtered array with the same shape as `data`
 */
export function LaplacianFilter(
  data: readonly number[] | Float64Array,
  r: GaussianScaleSpec
): number[];
export function LaplacianFilter(
  data: readonly (readonly number[])[],
  r: GaussianScaleSpec
): number[][];
export function LaplacianFilter(data: SpatialData, r: GaussianScaleSpec): number[] | number[][] {
  const { radius, sigma } = parseGaussianScale('LaplacianFilter', r);
  const parsed = parseSpatialData('LaplacianFilter', data);
  if (parsed.flat.length === 0) return [];
  const { g0, g2 } = gaussianKernels(radius, sigma);
  const { is2D, rows, cols, flat } = parsed;

  if (!is2D) {
    const out = convolve1DReplicate(flat, cols, g2, radius);
    return formatSpatialOutput(parsed, out);
  }

  const lxx = convolve2DSeparable(flat, rows, cols, g2, g0, radius);
  const lyy = convolve2DSeparable(flat, rows, cols, g0, g2, radius);
  const out = new Float64Array(flat.length);
  for (let i = 0; i < flat.length; i++) out[i] = lxx[i] + lyy[i];
  return formatSpatialOutput(parsed, out);
}

// ---------------------------------------------------------------------------
// MeanShiftFilter
// ---------------------------------------------------------------------------

/**
 * Edge-preserving mean-shift filter for 1-D signals and 2-D arrays, matching
 * Wolfram Language `MeanShiftFilter[data, r, d]`.
 *
 * Iteratively replaces each sample with the mean of its spatial neighbors within
 * Euclidean radius `r` whose values lie within distance `d` of the current estimate.
 *
 * @param data - 1-D vector or 2-D rectangular array
 * @param r - Spatial neighborhood radius (`r >= 0`)
 * @param d - Value-range neighborhood distance (`d > 0`)
 * @param opts - Optional `{ maxIterations?, tolerance? }`
 * @returns Filtered array with the same shape as `data`
 */
export function MeanShiftFilter(
  data: readonly number[] | Float64Array,
  r: number,
  d: number,
  opts?: MeanShiftFilterOptions
): number[];
export function MeanShiftFilter(
  data: readonly (readonly number[])[],
  r: number,
  d: number,
  opts?: MeanShiftFilterOptions
): number[][];
export function MeanShiftFilter(
  data: SpatialData,
  r: number,
  d: number,
  opts?: MeanShiftFilterOptions
): number[] | number[][] {
  if (typeof r !== 'number' || !Number.isFinite(r) || r < 0) {
    throw new RangeError(
      `MeanShiftFilter: spatial radius r must be non-negative and finite (got ${r})`
    );
  }
  if (typeof d !== 'number' || !Number.isFinite(d) || !(d > 0)) {
    throw new RangeError(
      `MeanShiftFilter: value distance d must be positive and finite (got ${d})`
    );
  }
  const maxIter = opts?.maxIterations ?? 20;
  const tol = opts?.tolerance ?? 1e-5;
  if (!Number.isInteger(maxIter) || maxIter < 1) {
    throw new RangeError(
      `MeanShiftFilter: maxIterations must be a positive integer (got ${maxIter})`
    );
  }
  if (!Number.isFinite(tol) || tol < 0) {
    throw new RangeError(`MeanShiftFilter: tolerance must be non-negative and finite (got ${tol})`);
  }

  const parsed = parseSpatialData('MeanShiftFilter', data);
  if (parsed.flat.length === 0) return [];
  const { is2D, rows, cols, flat } = parsed;
  const out = new Float64Array(flat.length);
  const rad = Math.floor(r);
  const r2 = r * r;

  if (!is2D) {
    for (let i = 0; i < cols; i++) {
      let val = flat[i];
      for (let iter = 0; iter < maxIter; iter++) {
        let sum = 0;
        let count = 0;
        const lo = Math.max(0, i - rad);
        const hi = Math.min(cols - 1, i + rad);
        for (let j = lo; j <= hi; j++) {
          const v = flat[j];
          if (Math.abs(v - val) <= d) {
            sum += v;
            count++;
          }
        }
        const next = count > 0 ? sum / count : val;
        if (Math.abs(next - val) <= tol) {
          val = next;
          break;
        }
        val = next;
      }
      out[i] = val;
    }
  } else {
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        let val = flat[row * cols + col];
        const rLo = Math.max(0, row - rad);
        const rHi = Math.min(rows - 1, row + rad);
        const cLo = Math.max(0, col - rad);
        const cHi = Math.min(cols - 1, col + rad);
        for (let iter = 0; iter < maxIter; iter++) {
          let sum = 0;
          let count = 0;
          for (let rr = rLo; rr <= rHi; rr++) {
            const dr2 = (rr - row) * (rr - row);
            const base = rr * cols;
            for (let cc = cLo; cc <= cHi; cc++) {
              if (dr2 + (cc - col) * (cc - col) > r2) continue;
              const v = flat[base + cc];
              if (Math.abs(v - val) <= d) {
                sum += v;
                count++;
              }
            }
          }
          const next = count > 0 ? sum / count : val;
          if (Math.abs(next - val) <= tol) {
            val = next;
            break;
          }
          val = next;
        }
        out[row * cols + col] = val;
      }
    }
  }

  return formatSpatialOutput(parsed, out);
}

// ---------------------------------------------------------------------------
// TotalVariationFilter (Rudin-Osher-Fatemi via Chambolle dual projection)
// ---------------------------------------------------------------------------

/**
 * Total-variation (ROF L2-TV) edge-preserving denoising filter for 1-D signals
 * and 2-D arrays, matching Wolfram Language `TotalVariationFilter[data, reg]`.
 *
 * Solves `min_u 0.5 ||u - f||_2^2 + reg * TV(u)` via Chambolle's dual projection
 * algorithm, preserving the signal mean and sharp jump discontinuities while
 * suppressing noise.
 *
 * @param data - 1-D vector or 2-D rectangular array
 * @param reg - Regularization parameter `lambda >= 0` (default `0.25`)
 * @param opts - Optional `{ maxIterations?, tolerance?, method? }`
 * @returns Denoised array with the same shape as `data`
 */
export function TotalVariationFilter(
  data: readonly number[] | Float64Array,
  reg?: number,
  opts?: TotalVariationFilterOptions
): number[];
export function TotalVariationFilter(
  data: readonly (readonly number[])[],
  reg?: number,
  opts?: TotalVariationFilterOptions
): number[][];
export function TotalVariationFilter(
  data: SpatialData,
  reg = 0.25,
  opts?: TotalVariationFilterOptions
): number[] | number[][] {
  if (typeof reg !== 'number' || !Number.isFinite(reg) || reg < 0) {
    throw new RangeError(
      `TotalVariationFilter: regularization reg must be non-negative and finite (got ${reg})`
    );
  }
  const maxIter = opts?.maxIterations ?? 200;
  const tol = opts?.tolerance ?? 1e-7;
  const method = opts?.method ?? 'isotropic';
  if (!Number.isInteger(maxIter) || maxIter < 1) {
    throw new RangeError(
      `TotalVariationFilter: maxIterations must be a positive integer (got ${maxIter})`
    );
  }
  if (!Number.isFinite(tol) || tol < 0) {
    throw new RangeError(
      `TotalVariationFilter: tolerance must be non-negative and finite (got ${tol})`
    );
  }
  if (method !== 'isotropic' && method !== 'anisotropic') {
    throw new TypeError(
      `TotalVariationFilter: method must be 'isotropic' or 'anisotropic' (got ${JSON.stringify(method)})`
    );
  }

  const parsed = parseSpatialData('TotalVariationFilter', data);
  if (parsed.flat.length === 0) return [];
  if (reg === 0) return formatSpatialOutput(parsed, parsed.flat.slice());

  const { is2D, rows, cols, flat } = parsed;
  const out = new Float64Array(flat.length);

  if (!is2D) {
    const n = cols;
    if (n <= 1) return formatSpatialOutput(parsed, flat.slice());
    // 1-D Chambolle dual projection: tau = 0.25 (strictly stable for 1-D div-grad norm <= 4).
    const p = new Float64Array(n);
    const divP = new Float64Array(n);
    const tau = 0.25;
    const invLam = 1 / reg;
    for (let iter = 0; iter < maxIter; iter++) {
      // div(p)[0] = p[0], div(p)[i] = p[i] - p[i-1], div(p)[n-1] = -p[n-2]
      divP[0] = p[0];
      for (let i = 1; i < n - 1; i++) divP[i] = p[i] - p[i - 1];
      divP[n - 1] = -p[n - 2];

      let maxDiff = 0;
      for (let i = 0; i < n - 1; i++) {
        const g = divP[i + 1] - flat[i + 1] * invLam - (divP[i] - flat[i] * invLam);
        const next = (p[i] + tau * g) / (1 + tau * Math.abs(g));
        const d = Math.abs(next - p[i]);
        if (d > maxDiff) maxDiff = d;
        p[i] = next;
      }
      if (maxDiff * reg <= tol) break;
    }
    divP[0] = p[0];
    for (let i = 1; i < n - 1; i++) divP[i] = p[i] - p[i - 1];
    divP[n - 1] = -p[n - 2];
    for (let i = 0; i < n; i++) out[i] = flat[i] - reg * divP[i];
  } else {
    const total = rows * cols;
    if (rows <= 1 && cols <= 1) return formatSpatialOutput(parsed, flat.slice());
    const px = new Float64Array(total);
    const py = new Float64Array(total);
    const divP = new Float64Array(total);
    // 2-D Chambolle dual projection: tau = 0.125 (1/8, guaranteed convergent for ||div||^2 <= 8).
    const tau = 0.125;
    const invLam = 1 / reg;

    for (let iter = 0; iter < maxIter; iter++) {
      for (let r = 0; r < rows; r++) {
        const base = r * cols;
        for (let c = 0; c < cols; c++) {
          const idx = base + c;
          const dx = (c < cols - 1 ? px[idx] : 0) - (c > 0 ? px[idx - 1] : 0);
          const dy = (r < rows - 1 ? py[idx] : 0) - (r > 0 ? py[idx - cols] : 0);
          divP[idx] = dx + dy;
        }
      }
      let maxDiff = 0;
      for (let r = 0; r < rows; r++) {
        const base = r * cols;
        for (let c = 0; c < cols; c++) {
          const idx = base + c;
          const cur = divP[idx] - flat[idx] * invLam;
          const gx = c < cols - 1 ? divP[idx + 1] - flat[idx + 1] * invLam - cur : 0;
          const gy = r < rows - 1 ? divP[idx + cols] - flat[idx + cols] * invLam - cur : 0;
          let nx: number;
          let ny: number;
          if (method === 'isotropic') {
            const denom = 1 + tau * Math.hypot(gx, gy);
            nx = (px[idx] + tau * gx) / denom;
            ny = (py[idx] + tau * gy) / denom;
          } else {
            nx = (px[idx] + tau * gx) / (1 + tau * Math.abs(gx));
            ny = (py[idx] + tau * gy) / (1 + tau * Math.abs(gy));
          }
          const d = Math.max(Math.abs(nx - px[idx]), Math.abs(ny - py[idx]));
          if (d > maxDiff) maxDiff = d;
          px[idx] = nx;
          py[idx] = ny;
        }
      }
      if (maxDiff * reg <= tol) break;
    }

    for (let r = 0; r < rows; r++) {
      const base = r * cols;
      for (let c = 0; c < cols; c++) {
        const idx = base + c;
        const dx = (c < cols - 1 ? px[idx] : 0) - (c > 0 ? px[idx - 1] : 0);
        const dy = (r < rows - 1 ? py[idx] : 0) - (r > 0 ? py[idx - cols] : 0);
        out[idx] = flat[idx] - reg * (dx + dy);
      }
    }
  }

  return formatSpatialOutput(parsed, out);
}
