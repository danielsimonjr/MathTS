/**
 * Wolfram Language neighborhood filters for arrays and images: `MinFilter`, `MaxFilter`,
 * `EntropyFilter`, `KuwaharaFilter`, `CornerFilter` and `RidgeFilter`.
 *
 * The min, max, entropy and Kuwahara filters use smaller neighborhoods at the edges. The corner
 * and ridge filters repeat the edge value, as the other Gaussian-derivative filters of this
 * package do.
 *
 * @packageDocumentation
 */
import { maximumFilter, minimumFilter } from '../../image/img-rank/minmax.js';
import type { NDImage } from '../../image/img-core/types.js';
import { reshapeToNested, unwrapRealND, type NdRealBuffer } from '../nd-fft-core.js';
import {
  convolve1DReplicate,
  convolve2DSeparable,
  formatSpatialOutput,
  gaussianKernels,
  parseGaussianScale,
  parseSpatialData,
  type GaussianScaleSpec,
  type SpatialData,
} from './image-spatial-filters.js';

/** Neighborhood radius: one integer, or one per dimension. */
export type NeighborhoodRadius = number | readonly number[];

function readRadius(fn: string, r: NeighborhoodRadius, ndim: number): number[] {
  const list = typeof r === 'number' ? new Array<number>(ndim).fill(r) : r;
  if (!Array.isArray(list)) throw new TypeError(`${fn}: the radius must be a number or a list`);
  if (list.length !== ndim) throw new RangeError(`${fn}: give one radius per dimension (${ndim})`);
  for (const v of list) {
    if (typeof v !== 'number') throw new TypeError(`${fn}: the radius must be a number`);
    if (!Number.isInteger(v) || v < 0) {
      throw new RangeError(`${fn}: the radius must be a non-negative integer (got ${v})`);
    }
  }
  return list.slice();
}

function extremum(
  fn: string,
  data: unknown,
  r: NeighborhoodRadius,
  apply: typeof minimumFilter
): unknown {
  const buf = unwrapRealND(fn, data);
  const radius = readRadius(fn, r, buf.shape.length);
  if (buf.data.length === 0) return [];
  // Repeated edge values add nothing new, so 'nearest' is the same as a smaller neighborhood.
  const options = { size: radius.map((v) => 2 * v + 1), mode: 'nearest' as const };
  const run = (flat: Float64Array, filter: typeof minimumFilter): unknown =>
    filter(reshapeToNested(flat, buf.shape) as NDImage, options);
  const out = run(buf.data, apply);
  if (!buf.data.some(Number.isNaN)) return out;
  // A neighborhood that holds a NaN has no extremum.
  const isNaNMask = run(
    buf.data.map((v) => (Number.isNaN(v) ? 1 : 0)),
    maximumFilter
  );
  const values = unwrapRealND(fn, out).data;
  const flags = unwrapRealND(fn, isNaNMask).data;
  return reshapeToNested(
    values.map((v, i) => (flags[i] === 1 ? NaN : v)),
    buf.shape
  );
}

/**
 * Replace each element by the minimum in its range-`r` neighborhood, matching the Wolfram
 * Language `MinFilter[data, r]`.
 *
 * The neighborhood spans `2r + 1` elements in each dimension and is smaller at the edges. A
 * neighborhood that holds `NaN` gives `NaN`. {@link minimumFilter} is the SciPy form.
 *
 * @param data - Real array of any rank
 * @param r - Radius, or one radius per dimension
 * @returns Array of the shape of `data`
 * @example
 * MinFilter([1, 5, 2, 8, 3], 1); // [1, 1, 2, 2, 3]
 */
export function MinFilter(data: readonly number[] | Float64Array, r: NeighborhoodRadius): number[];
export function MinFilter(data: readonly (readonly number[])[], r: NeighborhoodRadius): number[][];
export function MinFilter(data: unknown, r: NeighborhoodRadius): unknown;
export function MinFilter(data: unknown, r: NeighborhoodRadius): unknown {
  return extremum('MinFilter', data, r, minimumFilter);
}

/**
 * Replace each element by the maximum in its range-`r` neighborhood, matching the Wolfram
 * Language `MaxFilter[data, r]`. See {@link MinFilter} for the neighborhood.
 *
 * @param data - Real array of any rank
 * @param r - Radius, or one radius per dimension
 * @returns Array of the shape of `data`
 * @example
 * MaxFilter([1, 5, 2, 8, 3], 1); // [5, 5, 8, 8, 8]
 */
export function MaxFilter(data: readonly number[] | Float64Array, r: NeighborhoodRadius): number[];
export function MaxFilter(data: readonly (readonly number[])[], r: NeighborhoodRadius): number[][];
export function MaxFilter(data: unknown, r: NeighborhoodRadius): unknown;
export function MaxFilter(data: unknown, r: NeighborhoodRadius): unknown {
  return extremum('MaxFilter', data, r, maximumFilter);
}

/** Call `visit` with the flat index of each element in the clipped box around `center`. */
function visitBox(
  buf: NdRealBuffer,
  center: readonly number[],
  radius: readonly number[],
  visit: (index: number) => void
): void {
  const walk = (d: number, base: number): void => {
    if (d === buf.shape.length) {
      visit(base);
      return;
    }
    const to = Math.min(buf.shape[d] - 1, center[d] + radius[d]);
    for (let i = Math.max(0, center[d] - radius[d]); i <= to; i++)
      walk(d + 1, base * buf.shape[d] + i);
  };
  walk(0, 0);
}

/**
 * Replace each element by the Shannon entropy (natural logarithm) of the values in its range-`r`
 * neighborhood, matching the Wolfram Language `EntropyFilter[data, r]`.
 *
 * The entropy is `-sum p_i ln(p_i)` over the relative frequencies of the distinct values. The
 * neighborhood is that of {@link MinFilter}. {@link entropyfilt} is the MATLAB image form with
 * 256 gray levels and a logarithm to base 2.
 *
 * @param data - Real array of any rank
 * @param r - Radius, or one radius per dimension
 * @returns Array of the shape of `data`
 * @example
 * EntropyFilter([1, 1, 2, 2], 1); // [0, 0.6365, 0.6365, 0]
 */
export function EntropyFilter(
  data: readonly number[] | Float64Array,
  r: NeighborhoodRadius
): number[];
export function EntropyFilter(
  data: readonly (readonly number[])[],
  r: NeighborhoodRadius
): number[][];
export function EntropyFilter(data: unknown, r: NeighborhoodRadius): unknown;
export function EntropyFilter(data: unknown, r: NeighborhoodRadius): unknown {
  const buf = unwrapRealND('EntropyFilter', data);
  const ndim = buf.shape.length;
  const radius = readRadius('EntropyFilter', r, ndim);
  if (buf.data.length === 0) return [];
  const out = new Float64Array(buf.data.length);
  const center = new Array<number>(ndim).fill(0);
  for (let i = 0; i < out.length; i++) {
    const counts = new Map<number, number>();
    let total = 0;
    visitBox(buf, center, radius, (index) => {
      const v = buf.data[index];
      counts.set(v, (counts.get(v) ?? 0) + 1);
      total++;
    });
    let entropy = 0;
    if (counts.size > 1) {
      for (const n of counts.values()) entropy -= (n / total) * Math.log(n / total);
    }
    out[i] = entropy;
    for (let d = ndim - 1; d >= 0 && ++center[d] === buf.shape[d]; d--) center[d] = 0;
  }
  return reshapeToNested(out, buf.shape);
}

/**
 * Edge-preserving Kuwahara filter, matching the Wolfram Language `KuwaharaFilter[data, r]`.
 *
 * The `(2r + 1) x (2r + 1)` neighborhood is split into four overlapping squares of side `r + 1`
 * that share the center element. The result is the mean of the square with the smallest
 * variance; the first one wins a tie, in the order top left, top right, bottom left, bottom
 * right. A 1-D array uses the left and the right segment.
 *
 * @param data - 1-D or 2-D array of finite numbers
 * @param r - Radius, a non-negative integer
 * @returns Array of the shape of `data`
 * @example
 * KuwaharaFilter([0, 0, 1, 9, 9], 1); // [0, 0, 0.5, 9, 9]
 */
export function KuwaharaFilter(data: readonly number[] | Float64Array, r: number): number[];
export function KuwaharaFilter(data: readonly (readonly number[])[], r: number): number[][];
export function KuwaharaFilter(data: SpatialData, r: number): number[] | number[][] {
  const parsed = parseSpatialData('KuwaharaFilter', data);
  const [radius] = readRadius('KuwaharaFilter', r, 1);
  const { rows, cols, flat } = parsed;
  if (!flat.every(Number.isFinite)) throw new RangeError('KuwaharaFilter: data must be finite');
  const out = new Float64Array(flat.length);
  // For 1-D data the row extent is 0, so only the first two squares are different.
  const rowRadius = parsed.is2D ? radius : 0;
  const rowSides = parsed.is2D ? [-1, 0] : [0];
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      let bestVariance = Infinity;
      let bestMean = 0;
      for (const sr of rowSides) {
        const r0 = Math.max(0, i + sr * rowRadius);
        const r1 = Math.min(rows - 1, i + (sr + 1) * rowRadius);
        for (const sc of [-1, 0]) {
          const c0 = Math.max(0, j + sc * radius);
          const c1 = Math.min(cols - 1, j + (sc + 1) * radius);
          const count = (r1 - r0 + 1) * (c1 - c0 + 1);
          let sum = 0;
          for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) sum += flat[y * cols + x];
          const mean = sum / count;
          let variance = 0;
          for (let y = r0; y <= r1; y++) {
            for (let x = c0; x <= c1; x++) variance += (flat[y * cols + x] - mean) ** 2;
          }
          variance /= count;
          if (variance < bestVariance) {
            bestVariance = variance;
            bestMean = mean;
          }
        }
      }
      out[i * cols + j] = bestMean;
    }
  }
  return formatSpatialOutput(parsed, out);
}

/** Cornerness measure of {@link CornerFilter}. */
export type CornerMethod = 'ShiTomasi' | 'HarrisStephens' | 'HarmonicMean';

/** Options for {@link CornerFilter}. */
export interface CornerFilterOptions {
  /** Measure of the structure tensor (default `'ShiTomasi'`). */
  method?: CornerMethod;
  /** Weight of the squared trace in `'HarrisStephens'` (default `0.04`). */
  k?: number;
  /** Gaussian that averages the structure tensor: radius, or `[radius, sigma]` (default `r`). */
  window?: GaussianScaleSpec;
}

/**
 * Measure how much each pixel looks like a corner, matching the Wolfram Language
 * `CornerFilter[image, r]`.
 *
 * The filter takes Gaussian derivatives of radius `r` (standard deviation `r / 2`), averages
 * their products over a Gaussian window and reduces the resulting structure tensor, with
 * eigenvalues `l1 >= l2`, to `l2` (`'ShiTomasi'`), `l1 l2 - k (l1 + l2)^2` (`'HarrisStephens'`)
 * or `2 l1 l2 / (l1 + l2)` (`'HarmonicMean'`).
 *
 * @param image - 2-D array of finite numbers
 * @param r - Radius, or `[radius, sigma]` (default `2`)
 * @param opts - `{ method?, k?, window? }`
 * @returns Cornerness of each pixel
 */
export function CornerFilter(
  image: readonly (readonly number[])[],
  r: GaussianScaleSpec = 2,
  opts: CornerFilterOptions = {}
): number[][] {
  const fn = 'CornerFilter';
  const parsed = parseSpatialData(fn, image);
  if (!parsed.is2D) throw new RangeError(`${fn}: image must be a 2-D array`);
  const method = opts.method ?? 'ShiTomasi';
  if (method !== 'ShiTomasi' && method !== 'HarrisStephens' && method !== 'HarmonicMean') {
    throw new RangeError(
      `${fn}: method must be 'ShiTomasi', 'HarrisStephens' or 'HarmonicMean' (got ${String(method)})`
    );
  }
  const k = opts.k ?? 0.04;
  if (typeof k !== 'number') throw new TypeError(`${fn}: k must be a number (got ${typeof k})`);
  if (!Number.isFinite(k)) throw new RangeError(`${fn}: k must be finite (got ${k})`);
  const { rows, cols, flat } = parsed;
  if (!flat.every(Number.isFinite)) throw new RangeError(`${fn}: image must be finite`);
  const scale = parseGaussianScale(fn, r);
  const average = parseGaussianScale(fn, opts.window ?? r);
  const { g0, g1 } = gaussianKernels(scale.radius, scale.sigma);
  const smooth = gaussianKernels(average.radius, average.sigma).g0;
  const dx = convolve2DSeparable(flat, rows, cols, g1, g0, scale.radius);
  const dy = convolve2DSeparable(flat, rows, cols, g0, g1, scale.radius);
  const averaged = (p: Float64Array, q: Float64Array): Float64Array =>
    convolve2DSeparable(
      p.map((v, i) => v * q[i]),
      rows,
      cols,
      smooth,
      smooth,
      average.radius
    );
  const sxx = averaged(dx, dx);
  const syy = averaged(dy, dy);
  const sxy = averaged(dx, dy);
  const out = new Float64Array(flat.length);
  for (let i = 0; i < out.length; i++) {
    const trace = sxx[i] + syy[i];
    const det = sxx[i] * syy[i] - sxy[i] * sxy[i];
    if (method === 'HarrisStephens') {
      out[i] = det - k * trace * trace;
    } else if (method === 'HarmonicMean') {
      out[i] = trace > 0 ? (2 * det) / trace : 0;
    } else {
      out[i] = trace / 2 - Math.hypot((sxx[i] - syy[i]) / 2, sxy[i]);
    }
  }
  return formatSpatialOutput(parsed, out) as number[][];
}

/**
 * Measure the presence of a bright ridge at each position, matching the Wolfram Language
 * `RidgeFilter[data, sigma]`.
 *
 * The measure is `max(0, -l)`, where `l` is the smallest eigenvalue of the Hessian matrix of the
 * data smoothed with a Gaussian of standard deviation `sigma`. For 1-D data `l` is the second
 * derivative. A bright line gives a positive value; dark lines and flat areas give 0. The value
 * is not multiplied by a power of `sigma`; the Wolfram documentation does not state a scale.
 *
 * @param data - 1-D or 2-D array of finite numbers
 * @param sigma - Standard deviation of the Gaussian (default `1`)
 * @returns Array of the shape of `data`
 */
export function RidgeFilter(data: readonly number[] | Float64Array, sigma?: number): number[];
export function RidgeFilter(data: readonly (readonly number[])[], sigma?: number): number[][];
export function RidgeFilter(data: SpatialData, sigma: number = 1): number[] | number[][] {
  const fn = 'RidgeFilter';
  const parsed = parseSpatialData(fn, data);
  if (typeof sigma !== 'number') {
    throw new TypeError(`${fn}: sigma must be a number (got ${typeof sigma})`);
  }
  if (!Number.isFinite(sigma) || sigma <= 0) {
    throw new RangeError(`${fn}: sigma must be positive and finite (got ${sigma})`);
  }
  const { rows, cols, flat } = parsed;
  if (!flat.every(Number.isFinite)) throw new RangeError(`${fn}: data must be finite`);
  const radius = Math.max(1, Math.ceil(4 * sigma));
  const { g0, g1, g2 } = gaussianKernels(radius, sigma);
  if (!parsed.is2D) {
    const second = convolve1DReplicate(flat, cols, g2, radius);
    return formatSpatialOutput(
      parsed,
      second.map((v) => Math.max(0, -v))
    );
  }
  const xx = convolve2DSeparable(flat, rows, cols, g2, g0, radius);
  const yy = convolve2DSeparable(flat, rows, cols, g0, g2, radius);
  const xy = convolve2DSeparable(flat, rows, cols, g1, g1, radius);
  return formatSpatialOutput(
    parsed,
    xx.map((v, i) => Math.max(0, Math.hypot((v - yy[i]) / 2, xy[i]) - (v + yy[i]) / 2))
  );
}
