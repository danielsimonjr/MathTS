/**
 * Wolfram Language smoothing, sharpening and enhancement filters: `Blur`, `Sharpen`,
 * `LaplacianGaussianFilter`, `GaborFilter`, `GradientOrientationFilter`,
 * `CurvatureFlowFilter`, `PeronaMalikFilter`, `NonlocalMeansFilter`, `FourierDCTFilter`,
 * `BrightnessEqualize`, `HistogramTransform` and `ImageDeconvolve`.
 *
 * A pixel radius `r` of a Gaussian means the kernel on `-r..r` with standard deviation
 * `r / 2`, the convention of `GaussianMatrix[r]`. Borders repeat the edge pixel (`'nearest'`,
 * the Wolfram `"Fixed"` padding). Colour images are processed per channel unless stated.
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  assert2DImage,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  assertImgPositiveNumber,
  clampScalar,
  flatTo2D,
} from '../img-core/types.js';
import { deconvlucy } from '../img-deconv/lucy-blind.js';
import { deconvreg, deconvwnr } from '../img-deconv/wiener-reg.js';
import { gaussianLaplace } from '../img-ndimage/nd-derivatives.js';
import { imdiffusefilt } from '../img-rank/anisotropic.js';
import { estimateNoiseSigma, imnlmfilt } from '../img-rank/edge-preserving.js';
import { gaussianFilter } from '../img-spatial/gaussian.js';
import { ndCorrelate, ndConvolve } from '../img-spatial/nd-convolve.js';
import { solveLeastSquaresQR } from '../../numeric/splines-and-interpolation/helpers.js';
import {
  type RasterImage,
  assertPixelRadius,
  mapPlanes,
  rasterIntensity,
  rasterPlane,
  readRaster,
  planesToRaster,
  writeRasterAs,
} from './raster.js';

/** Options for {@link blur}. */
export interface BlurOptions {
  /** `'gaussian'` (default, standard deviation `radius / 2`) or `'box'` (window mean). */
  method?: 'gaussian' | 'box';
}

/** Options for {@link nonlocalMeansFilter}. */
export interface NonlocalMeansOptions {
  /** Radius of the search window (default 10). */
  searchRadius?: number;
}

/** Options for {@link brightnessEqualize}. */
export interface BrightnessEqualizeOptions {
  /** Image of a uniform bright object, taken with the same illumination. */
  flatfield?: Image2D;
  /** Image taken without light (default 0). */
  darkfield?: Image2D;
  /** Total degree of the fitted brightness polynomial without a flat field (default 2). */
  order?: number;
}

/** Options for {@link imageDeconvolve}. */
export interface ImageDeconvolveOptions {
  /**
   * `'wiener'` (default) and `'dampedLS'`: `conj(H) G / (|H|^2 + lambda)`; `'tikhonov'`:
   * least squares with the penalty `lambda |laplacian f|^2`; `'richardsonLucy'`: iterative
   * maximum likelihood for Poisson noise.
   */
  method?: 'wiener' | 'dampedLS' | 'tikhonov' | 'richardsonLucy';
  /** Noise-to-signal ratio or penalty weight of the linear methods (default `0.01`). */
  lambda?: number;
  /** Number of iterations of `'richardsonLucy'` (default 10). */
  iterations?: number;
}

const NEAREST = { mode: 'nearest' } as const;

function gaussianPlane(plane: Image2D, radius: number): Image2D {
  if (radius === 0) return plane;
  return gaussianFilter(plane, radius / 2, { radius, ...NEAREST }) as Image2D;
}

/**
 * Blurs an image (Wolfram `Blur`).
 *
 * @param image - Gray or colour image
 * @param radius - Pixel radius (default 2)
 * @param options - `{ method = 'gaussian' }`
 * @returns Blurred image
 */
export function blur<T extends RasterImage>(
  image: T,
  radius: number = 2,
  options: BlurOptions = {}
): T {
  const r = assertPixelRadius('blur', radius);
  const method = options.method ?? 'gaussian';
  if (method === 'gaussian') return mapPlanes('blur', image, (p) => gaussianPlane(p, r));
  if (method !== 'box') throw new TypeError(`blur: unsupported method "${String(method)}"`);
  const n = 2 * r + 1;
  const kernel = Array.from({ length: n }, () => new Array<number>(n).fill(1 / (n * n)));
  return mapPlanes('blur', image, (p) => ndCorrelate(p, kernel, NEAREST) as Image2D);
}

/**
 * Sharpens an image (Wolfram `Sharpen`) by unsharp masking:
 * `image + amount * (image - blur(image, radius))`. The result is not clipped.
 *
 * @param image - Gray or colour image
 * @param radius - Pixel radius of the blur (default 2)
 * @param amount - Strength (default 1)
 * @returns Sharpened image
 */
export function sharpen<T extends RasterImage>(
  image: T,
  radius: number = 2,
  amount: number = 1
): T {
  const r = assertPixelRadius('sharpen', radius);
  const k = assertImageFiniteNumber('sharpen', 'amount', amount);
  return mapPlanes('sharpen', image, (p) => {
    const b = gaussianPlane(p, r);
    return p.map((row, y) => row.map((v, x) => v + k * (v - b[y]![x]!)));
  });
}

/**
 * Laplacian of a Gaussian of pixel radius `radius` (Wolfram `LaplacianGaussianFilter`).
 *
 * It is {@link gaussianLaplace} with `sigma = radius / 2`, the kernel cut at `radius`, and
 * `'nearest'` borders.
 *
 * @param image - Gray or colour image
 * @param radius - Pixel radius (at least 1)
 * @param sigma - Standard deviation (default `radius / 2`)
 * @returns Filtered image
 */
export function laplacianGaussianFilter<T extends RasterImage>(
  image: T,
  radius: number,
  sigma: number = radius / 2
): T {
  const fn = 'laplacianGaussianFilter';
  const r = assertImagePositiveInt(fn, 'radius', radius);
  const s = assertImgPositiveNumber(fn, 'sigma', sigma);
  return mapPlanes(fn, image, (p) => gaussianLaplace(p, s, { radius: r, ...NEAREST }) as Image2D);
}

/**
 * Convolves an image with one Gabor kernel (Wolfram `GaborFilter`).
 *
 * The kernel on `-r..r` is `cos(k . x - phase) exp(-|x|^2 / (2 sigma^2))`, divided by the sum
 * of its Gaussian factor. `k` is the wave vector `[rows, columns]` in radians per pixel. The
 * functions `gabor` and `imgaborfilt` build whole filter banks instead.
 *
 * @param image - Gray or colour image
 * @param radius - Pixel radius of the kernel
 * @param waveVector - `[k_row, k_column]`
 * @param phase - Phase in radians (default 0)
 * @param sigma - Standard deviation of the envelope (default `radius / 2`)
 * @returns Filtered image
 */
export function gaborFilter<T extends RasterImage>(
  image: T,
  radius: number,
  waveVector: readonly [number, number],
  phase: number = 0,
  sigma: number = radius / 2
): T {
  const fn = 'gaborFilter';
  const r = assertImagePositiveInt(fn, 'radius', radius);
  if (!Array.isArray(waveVector) || waveVector.length !== 2) {
    throw new TypeError(`${fn}: waveVector must be [k_row, k_column]`);
  }
  const ky = assertImageFiniteNumber(fn, 'waveVector[0]', waveVector[0]);
  const kx = assertImageFiniteNumber(fn, 'waveVector[1]', waveVector[1]);
  const ph = assertImageFiniteNumber(fn, 'phase', phase);
  const s = assertImgPositiveNumber(fn, 'sigma', sigma);
  let total = 0;
  const kernel = Array.from({ length: 2 * r + 1 }, (_, a) =>
    Array.from({ length: 2 * r + 1 }, (__, b) => {
      const y = a - r;
      const x = b - r;
      const g = Math.exp(-(x * x + y * y) / (2 * s * s));
      total += g;
      return g * Math.cos(ky * y + kx * x - ph);
    })
  );
  const unit = kernel.map((row) => row.map((v) => v / total));
  return mapPlanes(fn, image, (p) => ndConvolve(p, unit, NEAREST) as Image2D);
}

/**
 * Orientation of the gradient (Wolfram `GradientOrientationFilter`).
 *
 * The gradient comes from first Gaussian derivatives of pixel radius `radius`. The angle is
 * counter-clockwise from the direction of increasing column, with rows counted downward, and
 * it is reduced modulo pi to `(-pi/2, pi/2]`. A pixel without a gradient gives 0.
 *
 * @param image - Gray or colour image
 * @param radius - Pixel radius of the derivative kernel (default 2)
 * @returns Image of angles in radians
 */
export function gradientOrientationFilter<T extends RasterImage>(image: T, radius: number = 2): T {
  const fn = 'gradientOrientationFilter';
  const r = assertImagePositiveInt(fn, 'radius', radius);
  return mapPlanes(fn, image, (p) => {
    const d = (order: [number, number]): Image2D =>
      gaussianFilter(p, r / 2, { radius: r, order, ...NEAREST }) as Image2D;
    const gy = d([1, 0]);
    const gx = d([0, 1]);
    return gx.map((row, a) =>
      row.map((x, b) => {
        const y = -gy[a]![b]!;
        if (x === 0) return y === 0 ? 0 : Math.PI / 2;
        return Math.atan(y / x);
      })
    );
  });
}

/**
 * Smooths an image by mean curvature flow (Wolfram `CurvatureFlowFilter`): every level line
 * moves with a speed equal to its curvature, `u_t = |grad u| div(grad u / |grad u|)`.
 *
 * Central differences with explicit time steps of at most 0.1 and repeated border pixels are
 * used. A conductance `k` multiplies the speed with `exp(-(|grad u| / k)^2)`, which stops the
 * flow at strong edges.
 *
 * @param image - Gray or colour image
 * @param time - Diffusion time (default 5)
 * @param k - Conductance (default: none, plain curvature flow)
 * @returns Smoothed image
 */
export function curvatureFlowFilter<T extends RasterImage>(
  image: T,
  time: number = 5,
  k: number = Infinity
): T {
  const fn = 'curvatureFlowFilter';
  const t = assertImageFiniteNumber(fn, 'time', time);
  if (t < 0) throw new RangeError(`${fn}: time must be non-negative`);
  if (!(k > 0)) throw new RangeError(`${fn}: k must be positive`);
  const steps = Math.ceil(t / 0.1 - 1e-9);
  const dt = steps > 0 ? t / steps : 0;
  return mapPlanes(fn, image, (plane) => {
    const { rows, cols, data } = assert2DImage(fn, plane);
    let u = Float64Array.from(data);
    for (let s = 0; s < steps; s++) {
      const next = new Float64Array(u.length);
      for (let r = 0; r < rows; r++) {
        const up = Math.max(0, r - 1) * cols;
        const mid = r * cols;
        const down = Math.min(rows - 1, r + 1) * cols;
        for (let c = 0; c < cols; c++) {
          const l = Math.max(0, c - 1);
          const e = Math.min(cols - 1, c + 1);
          const v = u[mid + c]!;
          const ux = (u[mid + e]! - u[mid + l]!) / 2;
          const uy = (u[down + c]! - u[up + c]!) / 2;
          const g2 = ux * ux + uy * uy;
          if (g2 === 0) {
            next[mid + c] = v;
            continue;
          }
          const uxx = u[mid + e]! - 2 * v + u[mid + l]!;
          const uyy = u[down + c]! - 2 * v + u[up + c]!;
          const uxy = (u[down + e]! - u[down + l]! - u[up + e]! + u[up + l]!) / 4;
          const speed = (uxx * uy * uy - 2 * ux * uy * uxy + uyy * ux * ux) / g2;
          next[mid + c] = v + dt * speed * Math.exp(-g2 / (k * k));
        }
      }
      u = next;
    }
    return flatTo2D(u, rows, cols);
  });
}

/**
 * Edge-preserving Perona-Malik diffusion (Wolfram `PeronaMalikFilter`):
 * `u_t = div(exp(-(|grad u| / k)^2) grad u)`.
 *
 * It runs `imdiffusefilt` on the four edge neighbours with time steps of 1/4, so `time` is
 * rounded up to a multiple of 1/4.
 *
 * @param image - Gray or colour image
 * @param time - Diffusion time (default 5)
 * @param k - Conductance: gradients well above `k` are kept (default 0.05)
 * @returns Smoothed image
 */
export function peronaMalikFilter<T extends RasterImage>(
  image: T,
  time: number = 5,
  k: number = 0.05
): T {
  const fn = 'peronaMalikFilter';
  const t = assertImgPositiveNumber(fn, 'time', time);
  const gradientThreshold = assertImgPositiveNumber(fn, 'k', k);
  return mapPlanes(fn, image, (p) =>
    imdiffusefilt(p, {
      numberOfIterations: Math.ceil(4 * t - 1e-9),
      gradientThreshold,
      connectivity: 'minimal',
    })
  );
}

/**
 * Denoises with non-local means (Wolfram `NonlocalMeansFilter`): every pixel becomes the mean
 * of the pixels in the search window, weighted by `exp(-d^2 / noise^2)`, with `d^2` the mean
 * squared difference of their neighbourhoods. It is `imnlmfilt` with radii.
 *
 * @param image - Gray or colour image
 * @param radius - Radius of the compared neighbourhoods (default 2)
 * @param noise - Standard deviation of the noise (default: estimated per channel)
 * @param options - `{ searchRadius = 10 }`
 * @returns Denoised image
 */
export function nonlocalMeansFilter<T extends RasterImage>(
  image: T,
  radius: number = 2,
  noise?: number,
  options: NonlocalMeansOptions = {}
): T {
  const fn = 'nonlocalMeansFilter';
  const comparisonWindowSize = 2 * assertPixelRadius(fn, radius) + 1;
  const search = assertPixelRadius(fn, options.searchRadius ?? 10, 'searchRadius');
  const strength =
    noise === undefined ? {} : { degreeOfSmoothing: assertImgPositiveNumber(fn, 'noise', noise) };
  return mapPlanes(fn, image, (p) =>
    imnlmfilt(p, { ...strength, comparisonWindowSize, searchWindowSize: 2 * search + 1 })
  );
}

/**
 * Denoises by thresholding local discrete cosine transforms (Wolfram `FourierDCTFilter`).
 *
 * Every `blockSize x blockSize` block of the image (step 1) gets an orthonormal DCT-II, its
 * coefficients below `3 * noise` are set to 0 (the mean is kept), and the blocks are
 * transformed back and averaged (Yu and Sapiro, *Image Processing On Line*, 2011).
 *
 * @param image - Gray or colour image
 * @param noise - Standard deviation of the noise (default: estimated per channel)
 * @param blockSize - Block side length (default 8; at most the image size)
 * @returns Denoised image
 */
export function fourierDCTFilter<T extends RasterImage>(
  image: T,
  noise?: number,
  blockSize: number = 8
): T {
  const fn = 'fourierDCTFilter';
  if (noise !== undefined && assertImageFiniteNumber(fn, 'noise', noise) < 0) {
    throw new RangeError(`${fn}: noise must be non-negative`);
  }
  const wanted = assertImagePositiveInt(fn, 'blockSize', blockSize);
  return mapPlanes(fn, image, (plane) => {
    const { rows, cols, data } = assert2DImage(fn, plane);
    const n = Math.min(wanted, rows, cols);
    const level = 3 * (noise ?? estimateNoiseSigma(data, rows, cols));
    const basis = Float64Array.from({ length: n * n }, (_, i) => {
      const u = Math.floor(i / n);
      const x = i - u * n;
      const scale = Math.sqrt((u === 0 ? 1 : 2) / n);
      return scale * Math.cos((Math.PI * (2 * x + 1) * u) / (2 * n));
    });
    const sum = new Float64Array(data.length);
    const count = new Float64Array(data.length);
    const half = new Float64Array(n * n);
    const coef = new Float64Array(n * n);
    // m = B x B^T (forward) or B^T x B (back), with the block as input and output.
    const transform = (block: Float64Array, back: boolean): void => {
      const b = (u: number, x: number): number => basis[back ? x * n + u : u * n + x]!;
      for (let u = 0; u < n; u++) {
        for (let c = 0; c < n; c++) {
          let s = 0;
          for (let x = 0; x < n; x++) s += b(u, x) * block[x * n + c]!;
          half[u * n + c] = s;
        }
      }
      for (let u = 0; u < n; u++) {
        for (let v = 0; v < n; v++) {
          let s = 0;
          for (let x = 0; x < n; x++) s += half[u * n + x]! * b(v, x);
          block[u * n + v] = s;
        }
      }
    };
    for (let r = 0; r + n <= rows; r++) {
      for (let c = 0; c + n <= cols; c++) {
        for (let a = 0; a < n; a++) {
          for (let b = 0; b < n; b++) coef[a * n + b] = data[(r + a) * cols + c + b]!;
        }
        transform(coef, false);
        for (let i = 1; i < coef.length; i++) if (Math.abs(coef[i]!) < level) coef[i] = 0;
        transform(coef, true);
        for (let a = 0; a < n; a++) {
          for (let b = 0; b < n; b++) {
            const i = (r + a) * cols + c + b;
            sum[i] = sum[i]! + coef[a * n + b]!;
            count[i] = count[i]! + 1;
          }
        }
      }
    }
    return flatTo2D(
      sum.map((v, i) => v / count[i]!),
      rows,
      cols
    );
  });
}

/**
 * Corrects uneven illumination (Wolfram `BrightnessEqualize`).
 *
 * With a flat field the result is `(image - dark) * mean(flat - dark) / (flat - dark)`.
 * Without one the illumination is a polynomial of total degree `order` in the pixel
 * coordinates, fitted by least squares to the channel mean, and the result is
 * `image * mean(fit) / fit`.
 *
 * @param image - Gray or colour image
 * @param options - `{ flatfield, darkfield, order = 2 }`
 * @returns Corrected image. An illumination that is not positive everywhere is an error.
 */
export function brightnessEqualize<T extends RasterImage>(
  image: T,
  options: BrightnessEqualizeOptions = {}
): T {
  const fn = 'brightnessEqualize';
  const r = readRaster(fn, image);
  const n = r.rows * r.cols;
  const field = (name: string, m: Image2D | undefined): Float64Array => {
    if (m === undefined) return new Float64Array(n);
    const f = assert2DImage(fn, m);
    if (f.rows !== r.rows || f.cols !== r.cols) {
      throw new RangeError(`${fn}: ${name} must have the image height and width`);
    }
    return f.data;
  };
  const dark = field('darkfield', options.darkfield);
  let light: Float64Array;
  if (options.flatfield !== undefined) {
    light = field('flatfield', options.flatfield).map((v, i) => v - dark[i]!);
  } else {
    const order = assertPixelRadius(fn, options.order ?? 2, 'order');
    const y = rasterIntensity(r).map((v, i) => v - dark[i]!);
    // Coordinates in [-1, 1] keep the fit well conditioned.
    const at = (i: number, len: number): number => (len > 1 ? (2 * i) / (len - 1) - 1 : 0);
    const design = Array.from({ length: n }, (_, i) => {
      const u = at(Math.floor(i / r.cols), r.rows);
      const v = at(i % r.cols, r.cols);
      const row: number[] = [];
      for (let p = 0; p <= order; p++) {
        for (let q = 0; p + q <= order; q++) {
          if (p < r.rows && q < r.cols) row.push(u ** p * v ** q);
        }
      }
      return row;
    });
    if (design[0]!.length > n) throw new RangeError(`${fn}: order is too large for the image`);
    const beta = solveLeastSquaresQR(design, Array.from(y), fn);
    light = Float64Array.from(design, (row) => row.reduce((s, v, k) => s + v * beta[k]!, 0));
  }
  if (light.some((v) => !(v > 0))) {
    throw new RangeError(`${fn}: the illumination must be positive at every pixel`);
  }
  const mean = light.reduce((a, v) => a + v, 0) / n;
  const data = r.data.map((v, i) => {
    const p = Math.floor(i / r.channels);
    return ((v - dark[p]!) * mean) / light[p]!;
  });
  return writeRasterAs(image, { ...r, data });
}

/** Sorted distinct values and the fraction of samples at or below each of them. */
function empiricalCdf(values: Float64Array): { levels: number[]; fractions: number[] } {
  const sorted = Float64Array.from(values).sort();
  const levels: number[] = [];
  const fractions: number[] = [];
  sorted.forEach((v, i) => {
    if (i + 1 < sorted.length && sorted[i + 1] === v) return;
    levels.push(v);
    fractions.push((i + 1) / sorted.length);
  });
  return { levels, fractions };
}

/**
 * Changes the histogram of an image (Wolfram `HistogramTransform`), channel by channel.
 *
 * Without a target the values become their cumulative fractions, a flat histogram on
 * `(0, 1]`. With a reference image the histogram becomes that of the reference, by linear
 * interpolation of its cumulative distribution (as `skimage.exposure.match_histograms`). A
 * function is the quantile function of the target distribution.
 *
 * @param image - Gray or colour image with finite values
 * @param target - Reference image (same number of channels, or gray) or quantile function
 * @returns Transformed image
 */
export function histogramTransform<T extends RasterImage>(
  image: T,
  target?: RasterImage | ((fraction: number) => number)
): T {
  const fn = 'histogramTransform';
  const r = readRaster(fn, image);
  const ref =
    target === undefined || typeof target === 'function' ? undefined : readRaster(fn, target);
  if (r.data.some((v) => !Number.isFinite(v)) || ref?.data.some((v) => !Number.isFinite(v))) {
    throw new RangeError(`${fn}: image values must be finite`);
  }
  if (ref && ref.channels !== r.channels && ref.channels !== 1) {
    throw new RangeError(`${fn}: the reference must have the image channels, or one`);
  }
  const planes = Array.from({ length: r.channels }, (_, k) => {
    const plane = rasterPlane(r, k);
    const { levels, fractions } = empiricalCdf(plane);
    let mapped = fractions;
    if (typeof target === 'function') mapped = fractions.map((f) => target(f));
    else if (ref) {
      const goal = empiricalCdf(rasterPlane(ref, ref.channels === 1 ? 0 : k));
      let j = 0;
      mapped = fractions.map((f) => {
        while (j < goal.fractions.length - 1 && goal.fractions[j]! < f) j++;
        if (j === 0 || goal.fractions[j]! <= f) return goal.levels[j]!;
        const f0 = goal.fractions[j - 1]!;
        const w = clampScalar((f - f0) / (goal.fractions[j]! - f0), 0, 1);
        return goal.levels[j - 1]! + w * (goal.levels[j]! - goal.levels[j - 1]!);
      });
    }
    if (mapped.some((v) => typeof v !== 'number')) {
      throw new TypeError(`${fn}: the quantile function must return numbers`);
    }
    const lookup = new Map(levels.map((v, i) => [v, mapped[i]!]));
    return plane.map((v) => lookup.get(v)!);
  });
  return writeRasterAs(image, planesToRaster(planes, r.rows, r.cols, r.color));
}

/**
 * Restores a blurred image with a known kernel (Wolfram `ImageDeconvolve`). It selects one of
 * `deconvwnr`, `deconvreg` and `deconvlucy`, which use periodic borders.
 *
 * @param image - Gray or colour image
 * @param kernel - Blur kernel, not larger than the image
 * @param options - `{ method = 'wiener', lambda = 0.01, iterations = 10 }`
 * @returns Restored image
 */
export function imageDeconvolve<T extends RasterImage>(
  image: T,
  kernel: Image2D,
  options: ImageDeconvolveOptions = {}
): T {
  const fn = 'imageDeconvolve';
  const method = options.method ?? 'wiener';
  const lambda = assertImageFiniteNumber(fn, 'lambda', options.lambda ?? 0.01);
  if (lambda < 0) throw new RangeError(`${fn}: lambda must be non-negative`);
  switch (method) {
    case 'wiener':
    case 'dampedLS':
      return mapPlanes(fn, image, (p) => deconvwnr(p, kernel, lambda));
    case 'tikhonov':
      return mapPlanes(fn, image, (p) => deconvreg(p, kernel, { lrRange: [lambda, lambda] }).image);
    case 'richardsonLucy':
      return mapPlanes(fn, image, (p) =>
        deconvlucy(p, kernel, { numit: options.iterations ?? 10 })
      );
    default:
      throw new TypeError(`${fn}: unsupported method "${String(method)}"`);
  }
}
