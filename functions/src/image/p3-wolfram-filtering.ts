/**
 * Wolfram-compatible image filtering, anisotropic diffusion, non-local means,
 * adaptive & region binarization, inpainting, inverse distance transform,
 * Radon / inverse Radon transforms, background removal, and alpha channel
 * operations (`#1673`).
 */

import {
  imgP3ApplyPerChannel,
  imgP3AssertBoundaryMode,
  imgP3AssertFiniteNumber,
  imgP3AssertImage2D,
  imgP3AssertImage3D,
  imgP3AssertNonNegativeInt,
  imgP3AssertPositiveInt,
  imgP3FftRadix2,
  imgP3GaussianBlur2D,
  imgP3GaussianKernel1D,
  imgP3IsImage3D,
  imgP3NextPow2,
  imgP3OtsuThreshold,
  imgP3Sample2D,
  imgP3SampleBilinear2D,
  imgP3SeparableCorrelate2D,
  imgP3ToGray2D,
  type ImgP3BoundaryMode,
  type ImgP3Image,
  type ImgP3Image2D,
  type ImgP3Image3D,
  type ImgP3MutImage,
  type ImgP3MutImage2D,
  type ImgP3MutImage3D,
  type ImgP3RadonResult,
} from './p3-core.js';

/** Options for `laplacianGaussianFilter`. */
export interface ImgP3LogFilterOptions {
  /** Boundary extension mode (default `'reflect'`). */
  readonly mode?: ImgP3BoundaryMode;
  /** Fill value when `mode === 'constant'` (default `0`). */
  readonly cval?: number;
  /** Kernel truncation in standard deviations (default `4`). */
  readonly truncate?: number;
}

/** Options for `nonlocalMeansFilter`. */
export interface ImgP3NonlocalMeansOptions {
  /** Half-width of comparison patches (default `1`, i.e., 3x3 patches). */
  readonly patchRadius?: number;
  /** Filtering bandwidth parameter `h > 0` (default `0.1`). */
  readonly h?: number;
  /** Boundary extension mode (default `'reflect'`). */
  readonly mode?: ImgP3BoundaryMode;
}

/** Options for `peronaMalikFilter`. */
export interface ImgP3PeronaMalikOptions {
  /** Edge conductance threshold `kappa > 0` (default `0.1`). */
  readonly kappa?: number;
  /** Diffusion step size in `(0, 0.25]` (default `0.1`). */
  readonly deltaT?: number;
  /** Conductance function: `'exponential'` (default) or `'quadratic'`. */
  readonly conductance?: 'exponential' | 'quadratic';
}

/** Options for `rangeFilter` and `standardDeviationFilter`. */
export interface ImgP3LocalStatOptions {
  /** Boundary extension mode (default `'reflect'`). */
  readonly mode?: ImgP3BoundaryMode;
  /** Fill value when `mode === 'constant'` (default `0`). */
  readonly cval?: number;
  /** Degrees of freedom for `standardDeviationFilter`: `1` (sample, default) or `0` (population). */
  readonly ddof?: 0 | 1;
}

/** Options for `sharpen`. */
export interface ImgP3SharpenOptions {
  /** Unsharp mask strength multiplier (default `1`). */
  readonly amount?: number;
  /** Gaussian blur standard deviation (defaults to `Math.max(0.5, radius / 2)`). */
  readonly sigma?: number;
  /** Boundary extension mode (default `'reflect'`). */
  readonly mode?: ImgP3BoundaryMode;
}

/** Options for `localAdaptiveBinarize`. */
export interface ImgP3LocalAdaptiveOptions {
  /** Weight on local mean (default `1`). */
  readonly alpha?: number;
  /** Weight on local standard deviation (default `0`). */
  readonly beta?: number;
  /** Constant threshold bias (default `0`). */
  readonly gamma?: number;
  /** Boundary extension mode (default `'reflect'`). */
  readonly mode?: ImgP3BoundaryMode;
}

/** Options for `inpaint`. */
export interface ImgP3InpaintOptions {
  /** Maximum SOR relaxation iterations (default `250`). */
  readonly iterations?: number;
  /** Early stopping max pixel change tolerance (default `1e-7`). */
  readonly tolerance?: number;
  /** Successive over-relaxation parameter in `(0, 2)` (default `1.6`). */
  readonly omega?: number;
}

/** Options for `radon`. */
export interface ImgP3RadonOptions {
  /** Number of evenly spaced angles in `[0, pi)` when `angles` is omitted (default `180`). */
  readonly numAngles?: number;
  /** If `true`, interpret supplied `angles` in degrees instead of radians (default `false`). */
  readonly degrees?: boolean;
}

/** Options for `inverseRadon`. */
export interface ImgP3InverseRadonOptions {
  /** Output height and width (scalar square size or `[rows, cols]`). */
  readonly outputSize?: number | readonly [number, number];
  /** Ramp filter window: `'ram-lak'` (default), `'shepp-logan'`, `'cosine'`, `'hann'`, or `'none'`. */
  readonly filter?: 'ram-lak' | 'shepp-logan' | 'cosine' | 'hann' | 'none';
  /** If `true`, interpret `angles` in degrees instead of radians (default `false`). */
  readonly degrees?: boolean;
  /** If `true`, zero pixels outside the inscribed circle (default `false`). */
  readonly circle?: boolean;
}

/** Options for `removeBackground`. */
export interface ImgP3RemoveBackgroundOptions {
  /** Distance threshold from estimated background (auto-estimated via Otsu when omitted). */
  readonly threshold?: number;
  /** Explicit background intensity or RGB vector (defaults to median of border pixels). */
  readonly background?: number | readonly number[];
  /** Replacement intensity for removed background pixels (default `0`). */
  readonly fillValue?: number;
}

/**
 * Apply a 2-D Laplacian-of-Gaussian (LoG) filter using separable second
 * Gaussian derivatives (`G''_r * G_c + G_r * G''_c`), matching Wolfram
 * `LaplacianGaussianFilter` and `scipy.ndimage.gaussian_laplace`.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param sigma - Positive Gaussian standard deviation (default `1`).
 * @param options - Optional boundary `mode` (`'reflect'`), `cval` (`0`), and `truncate` (`4`).
 * @returns The LoG-filtered image with the same shape as `image`.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `sigma <= 0` or `image` is empty/non-finite.
 *
 * @example
 * ```ts
 * laplacianGaussianFilter([[0, 0, 0], [0, 1, 0], [0, 0, 0]], 1);
 * ```
 */
export function laplacianGaussianFilter(
  image: ImgP3Image2D,
  sigma?: number,
  options?: ImgP3LogFilterOptions
): ImgP3MutImage2D;
/**
 * Apply the Laplacian-of-Gaussian filter channel-wise to a 3-D image.
 *
 * @param image - Input 3-D multi-channel image.
 * @param sigma - Positive Gaussian standard deviation (default `1`).
 * @param options - Optional boundary `mode`, `cval`, and `truncate`.
 * @returns The LoG-filtered 3-D image.
 */
export function laplacianGaussianFilter(
  image: ImgP3Image3D,
  sigma?: number,
  options?: ImgP3LogFilterOptions
): ImgP3MutImage3D;
export function laplacianGaussianFilter(
  image: ImgP3Image,
  sigma = 1,
  options: ImgP3LogFilterOptions = {}
): ImgP3MutImage {
  const sd = imgP3AssertFiniteNumber(sigma, 'sigma');
  if (sd <= 0) {
    throw new RangeError('sigma must be positive');
  }
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'reflect');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');
  const truncate = imgP3AssertFiniteNumber(options.truncate ?? 4, 'truncate');
  if (truncate <= 0) {
    throw new RangeError('truncate must be positive');
  }
  const k0 = imgP3GaussianKernel1D(sd, 0, truncate);
  const k2 = imgP3GaussianKernel1D(sd, 2, truncate);

  return imgP3ApplyPerChannel(
    image,
    (plane) => {
      const d2r = imgP3SeparableCorrelate2D(plane, k2, k0, mode, cval);
      const d2c = imgP3SeparableCorrelate2D(plane, k0, k2, mode, cval);
      return d2r.map((row, r) => row.map((v, c) => v + (d2c[r]?.[c] ?? 0)));
    },
    'image'
  );
}

/**
 * Denoise an image with the Buades–Coll–Morel non-local means filter, matching
 * Wolfram `NonlocalMeansFilter`.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param radius - Search window half-width `>= 1` (default `3`).
 * @param options - Optional `patchRadius` (`1`), smoothing bandwidth `h` (`0.1`), and `mode` (`'reflect'`).
 * @returns The denoised image with the same shape as `image`.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `radius < 1`, `patchRadius < 0`, or `h <= 0`.
 *
 * @example
 * ```ts
 * nonlocalMeansFilter([[0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.5, 0.5]], 1, { h: 0.1 });
 * ```
 */
export function nonlocalMeansFilter(
  image: ImgP3Image2D,
  radius?: number,
  options?: ImgP3NonlocalMeansOptions
): ImgP3MutImage2D;
/**
 * Apply non-local means denoising channel-wise to a 3-D image.
 *
 * @param image - Input 3-D multi-channel image.
 * @param radius - Search window half-width `>= 1` (default `3`).
 * @param options - Optional `patchRadius`, `h`, and `mode`.
 * @returns The denoised 3-D image.
 */
export function nonlocalMeansFilter(
  image: ImgP3Image3D,
  radius?: number,
  options?: ImgP3NonlocalMeansOptions
): ImgP3MutImage3D;
export function nonlocalMeansFilter(
  image: ImgP3Image,
  radius = 3,
  options: ImgP3NonlocalMeansOptions = {}
): ImgP3MutImage {
  const sr = imgP3AssertPositiveInt(radius, 'radius');
  const pr = imgP3AssertNonNegativeInt(options.patchRadius ?? 1, 'patchRadius');
  const h = imgP3AssertFiniteNumber(options.h ?? 0.1, 'h');
  if (h <= 0) {
    throw new RangeError('h must be positive');
  }
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'reflect');
  const patchArea = (2 * pr + 1) * (2 * pr + 1);
  const invDenom = 1 / (patchArea * h * h);

  return imgP3ApplyPerChannel(
    image,
    (plane) => {
      const rows = plane.length;
      const cols = plane[0]?.length ?? 0;
      const out = new Array<number[]>(rows);
      for (let r = 0; r < rows; r += 1) {
        const outRow = new Array<number>(cols);
        for (let c = 0; c < cols; c += 1) {
          let wSum = 0;
          let vSum = 0;
          for (let dr = -sr; dr <= sr; dr += 1) {
            for (let dc = -sr; dc <= sr; dc += 1) {
              let dist2 = 0;
              for (let kr = -pr; kr <= pr; kr += 1) {
                for (let kc = -pr; kc <= pr; kc += 1) {
                  const a = imgP3Sample2D(plane, r + kr, c + kc, mode, 0);
                  const b = imgP3Sample2D(plane, r + dr + kr, c + dc + kc, mode, 0);
                  const diff = a - b;
                  dist2 += diff * diff;
                }
              }
              const w = Math.exp(-dist2 * invDenom);
              wSum += w;
              vSum += w * imgP3Sample2D(plane, r + dr, c + dc, mode, 0);
            }
          }
          outRow[c] = wSum > 0 ? vSum / wSum : (plane[r]?.[c] ?? 0);
        }
        out[r] = outRow;
      }
      return out;
    },
    'image'
  );
}

/**
 * Perform Perona–Malik edge-preserving anisotropic diffusion, matching Wolfram
 * `PeronaMalikFilter`.
 *
 * Uses zero-flux Neumann boundaries (conserving total image mass) and supports
 * both exponential (`exp(-(d/kappa)^2)`) and quadratic (`1 / (1 + (d/kappa)^2)`)
 * conductance functions.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param iterations - Number of diffusion time steps `>= 0` (default `10`).
 * @param options - Optional `kappa` (`0.1`), `deltaT` (`0.1`, max `0.25`), and `conductance`.
 * @returns The anisotropically diffused image with the same shape as `image`.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `iterations < 0`, `kappa <= 0`, or `deltaT` is outside `(0, 0.25]`.
 *
 * @example
 * ```ts
 * peronaMalikFilter([[0, 0, 1, 1], [0, 0, 1, 1]], 5, { kappa: 0.2 });
 * ```
 */
export function peronaMalikFilter(
  image: ImgP3Image2D,
  iterations?: number,
  options?: ImgP3PeronaMalikOptions
): ImgP3MutImage2D;
/**
 * Apply Perona–Malik anisotropic diffusion channel-wise to a 3-D image.
 *
 * @param image - Input 3-D multi-channel image.
 * @param iterations - Number of diffusion time steps (default `10`).
 * @param options - Optional `kappa`, `deltaT`, and `conductance`.
 * @returns The anisotropically diffused 3-D image.
 */
export function peronaMalikFilter(
  image: ImgP3Image3D,
  iterations?: number,
  options?: ImgP3PeronaMalikOptions
): ImgP3MutImage3D;
export function peronaMalikFilter(
  image: ImgP3Image,
  iterations = 10,
  options: ImgP3PeronaMalikOptions = {}
): ImgP3MutImage {
  const iters = imgP3AssertNonNegativeInt(iterations, 'iterations');
  const kappa = imgP3AssertFiniteNumber(options.kappa ?? 0.1, 'kappa');
  if (kappa <= 0) {
    throw new RangeError('kappa must be positive');
  }
  const dt = imgP3AssertFiniteNumber(options.deltaT ?? 0.1, 'deltaT');
  if (dt <= 0 || dt > 0.25) {
    throw new RangeError('deltaT must be in (0, 0.25] for numerical stability');
  }
  const conductance = options.conductance ?? 'exponential';
  if (conductance !== 'exponential' && conductance !== 'quadratic') {
    throw new RangeError("conductance must be 'exponential' or 'quadratic'");
  }
  const invK2 = 1 / (kappa * kappa);
  const gFn =
    conductance === 'exponential'
      ? (d: number): number => Math.exp(-d * d * invK2)
      : (d: number): number => 1 / (1 + d * d * invK2);

  return imgP3ApplyPerChannel(
    image,
    (plane) => {
      const rows = plane.length;
      const cols = plane[0]?.length ?? 0;
      let cur = plane.map((row) => [...row]);
      for (let step = 0; step < iters; step += 1) {
        const next = new Array<number[]>(rows);
        for (let r = 0; r < rows; r += 1) {
          const nextRow = new Array<number>(cols);
          const curRow = cur[r] ?? [];
          const northRow = r > 0 ? (cur[r - 1] ?? curRow) : curRow;
          const southRow = r + 1 < rows ? (cur[r + 1] ?? curRow) : curRow;
          for (let c = 0; c < cols; c += 1) {
            const v = curRow[c] ?? 0;
            const dN = (northRow[c] ?? v) - v;
            const dS = (southRow[c] ?? v) - v;
            const dW = (c > 0 ? (curRow[c - 1] ?? v) : v) - v;
            const dE = (c + 1 < cols ? (curRow[c + 1] ?? v) : v) - v;
            const flux = gFn(dN) * dN + gFn(dS) * dS + gFn(dW) * dW + gFn(dE) * dE;
            nextRow[c] = v + dt * flux;
          }
          next[r] = nextRow;
        }
        cur = next;
      }
      return cur;
    },
    'image'
  );
}

/**
 * Compute the local dynamic range (`max - min`) over a `(2r + 1) x (2r + 1)`
 * square neighborhood, matching Wolfram `RangeFilter`.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param radius - Non-negative integer neighborhood radius (default `1`, i.e., 3x3).
 * @param options - Optional boundary `mode` (`'reflect'`) and `cval` (`0`).
 * @returns The local range image with the same shape as `image`.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `radius < 0` or `image` is empty/non-finite.
 *
 * @example
 * ```ts
 * rangeFilter([[1, 2, 3], [4, 5, 6], [7, 8, 9]], 1);
 * ```
 */
export function rangeFilter(
  image: ImgP3Image2D,
  radius?: number,
  options?: ImgP3LocalStatOptions
): ImgP3MutImage2D;
/**
 * Apply the local range filter channel-wise to a 3-D image.
 *
 * @param image - Input 3-D multi-channel image.
 * @param radius - Non-negative integer neighborhood radius (default `1`).
 * @param options - Optional boundary `mode` and `cval`.
 * @returns The local range 3-D image.
 */
export function rangeFilter(
  image: ImgP3Image3D,
  radius?: number,
  options?: ImgP3LocalStatOptions
): ImgP3MutImage3D;
export function rangeFilter(
  image: ImgP3Image,
  radius = 1,
  options: ImgP3LocalStatOptions = {}
): ImgP3MutImage {
  const rad = imgP3AssertNonNegativeInt(radius, 'radius');
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'reflect');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');

  return imgP3ApplyPerChannel(
    image,
    (plane) => {
      const rows = plane.length;
      const cols = plane[0]?.length ?? 0;
      const out = new Array<number[]>(rows);
      for (let r = 0; r < rows; r += 1) {
        const outRow = new Array<number>(cols);
        for (let c = 0; c < cols; c += 1) {
          let lo = Infinity;
          let hi = -Infinity;
          for (let dr = -rad; dr <= rad; dr += 1) {
            for (let dc = -rad; dc <= rad; dc += 1) {
              const v = imgP3Sample2D(plane, r + dr, c + dc, mode, cval);
              if (v < lo) lo = v;
              if (v > hi) hi = v;
            }
          }
          outRow[c] = hi - lo;
        }
        out[r] = outRow;
      }
      return out;
    },
    'image'
  );
}

/**
 * Compute the local standard deviation over a `(2r + 1) x (2r + 1)` square
 * neighborhood, matching Wolfram `StandardDeviationFilter`.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param radius - Non-negative integer neighborhood radius (default `1`, i.e., 3x3).
 * @param options - Optional boundary `mode` (`'reflect'`), `cval` (`0`), and `ddof` (`1` sample default, or `0`).
 * @returns The local standard deviation image with the same shape as `image`.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `radius < 0`, `ddof` is invalid, or `image` is empty/non-finite.
 *
 * @example
 * ```ts
 * standardDeviationFilter([[1, 2, 3], [4, 5, 6], [7, 8, 9]], 1);
 * ```
 */
export function standardDeviationFilter(
  image: ImgP3Image2D,
  radius?: number,
  options?: ImgP3LocalStatOptions
): ImgP3MutImage2D;
/**
 * Apply the local standard deviation filter channel-wise to a 3-D image.
 *
 * @param image - Input 3-D multi-channel image.
 * @param radius - Non-negative integer neighborhood radius (default `1`).
 * @param options - Optional boundary `mode`, `cval`, and `ddof`.
 * @returns The local standard deviation 3-D image.
 */
export function standardDeviationFilter(
  image: ImgP3Image3D,
  radius?: number,
  options?: ImgP3LocalStatOptions
): ImgP3MutImage3D;
export function standardDeviationFilter(
  image: ImgP3Image,
  radius = 1,
  options: ImgP3LocalStatOptions = {}
): ImgP3MutImage {
  const rad = imgP3AssertNonNegativeInt(radius, 'radius');
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'reflect');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');
  const ddof = options.ddof ?? 1;
  if (ddof !== 0 && ddof !== 1) {
    throw new RangeError('ddof must be 0 or 1');
  }
  const n = (2 * rad + 1) * (2 * rad + 1);
  const denom = Math.max(1, n - ddof);

  return imgP3ApplyPerChannel(
    image,
    (plane) => {
      const rows = plane.length;
      const cols = plane[0]?.length ?? 0;
      const out = new Array<number[]>(rows);
      for (let r = 0; r < rows; r += 1) {
        const outRow = new Array<number>(cols);
        for (let c = 0; c < cols; c += 1) {
          if (n <= 1) {
            outRow[c] = 0;
            continue;
          }
          let mean = 0;
          let m2 = 0;
          let count = 0;
          for (let dr = -rad; dr <= rad; dr += 1) {
            for (let dc = -rad; dc <= rad; dc += 1) {
              const v = imgP3Sample2D(plane, r + dr, c + dc, mode, cval);
              count += 1;
              const delta = v - mean;
              mean += delta / count;
              m2 += delta * (v - mean);
            }
          }
          outRow[c] = Math.sqrt(Math.max(0, m2 / denom));
        }
        out[r] = outRow;
      }
      return out;
    },
    'image'
  );
}

/**
 * Sharpen an image via Gaussian unsharp masking (`I + amount * (I - blur(I))`),
 * matching Wolfram `Sharpen`.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param radius - Positive sharpening scale radius (default `2`).
 * @param options - Optional `amount` (`1`), `sigma` (`radius / 2`), and `mode` (`'reflect'`).
 * @returns The sharpened image with the same shape as `image`.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `radius <= 0` or `sigma <= 0`.
 *
 * @example
 * ```ts
 * sharpen([[0, 0, 1], [0, 0, 1], [0, 0, 1]], 2, { amount: 1 });
 * ```
 */
export function sharpen(
  image: ImgP3Image2D,
  radius?: number,
  options?: ImgP3SharpenOptions
): ImgP3MutImage2D;
/**
 * Sharpen a 3-D multi-channel image channel-wise via Gaussian unsharp masking.
 *
 * @param image - Input 3-D multi-channel image.
 * @param radius - Positive sharpening scale radius (default `2`).
 * @param options - Optional `amount`, `sigma`, and `mode`.
 * @returns The sharpened 3-D image.
 */
export function sharpen(
  image: ImgP3Image3D,
  radius?: number,
  options?: ImgP3SharpenOptions
): ImgP3MutImage3D;
export function sharpen(
  image: ImgP3Image,
  radius = 2,
  options: ImgP3SharpenOptions = {}
): ImgP3MutImage {
  const rad = imgP3AssertFiniteNumber(radius, 'radius');
  if (rad <= 0) {
    throw new RangeError('radius must be positive');
  }
  const amount = imgP3AssertFiniteNumber(options.amount ?? 1, 'amount');
  const sigma = imgP3AssertFiniteNumber(options.sigma ?? Math.max(0.5, rad / 2), 'sigma');
  if (sigma <= 0) {
    throw new RangeError('sigma must be positive');
  }
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'reflect');
  return imgP3ApplyPerChannel(
    image,
    (plane) => {
      const blurred = imgP3GaussianBlur2D(plane, sigma, mode, 0);
      return plane.map((row, r) => row.map((v, c) => v + amount * (v - (blurred[r]?.[c] ?? v))));
    },
    'image'
  );
}

/**
 * Lighten a colour vector or image by blending toward white (`x + f * (white - x)`),
 * matching Wolfram `Lighter` (default blend fraction `f = 1 / 3`).
 *
 * Preserves the alpha channel untouched on 4-channel RGBA colours/images.
 *
 * @param input - A colour vector (`[r, g, b]` or `[r, g, b, a]`), 2-D image, or 3-D image.
 * @param amount - Blend fraction in `[0, 1]` toward white (default `1 / 3`).
 * @returns The lightened colour vector or image.
 * @throws TypeError if `input` or `amount` have invalid types.
 * @throws RangeError if `amount` is outside `[0, 1]` or `input` is empty/non-finite.
 *
 * @example
 * ```ts
 * lighter([0.2, 0.4, 0.6], 0.5); // [0.6, 0.7, 0.8]
 * ```
 */
export function lighter(input: readonly number[], amount?: number): number[];
/**
 * Lighten a 2-D grayscale image toward white.
 *
 * @param input - Input 2-D grayscale image.
 * @param amount - Blend fraction in `[0, 1]` (default `1 / 3`).
 * @returns The lightened 2-D grayscale image.
 */
export function lighter(input: ImgP3Image2D, amount?: number): ImgP3MutImage2D;
/**
 * Lighten a 3-D RGB or RGBA image toward white (preserving alpha if 4 channels).
 *
 * @param input - Input 3-D multi-channel image.
 * @param amount - Blend fraction in `[0, 1]` (default `1 / 3`).
 * @returns The lightened 3-D image.
 */
export function lighter(input: ImgP3Image3D, amount?: number): ImgP3MutImage3D;
export function lighter(
  input: readonly number[] | ImgP3Image,
  amount = 1 / 3
): number[] | ImgP3MutImage {
  const f = imgP3AssertFiniteNumber(amount, 'amount');
  if (f < 0 || f > 1) {
    throw new RangeError('amount must be in [0, 1]');
  }
  if (Array.isArray(input) && input.length > 0 && typeof input[0] === 'number') {
    const vec = input.map((v, i) => imgP3AssertFiniteNumber(v, `input[${String(i)}]`));
    const white = vec.some((v, idx) => idx < 3 && v > 1) ? 255 : 1;
    return vec.map((v, idx) => (vec.length === 4 && idx === 3 ? v : v + f * (white - v)));
  }
  if (imgP3IsImage3D(input)) {
    const { rows, cols, channels, grid } = imgP3AssertImage3D(input, 'input');
    let white = 1;
    for (let r = 0; r < rows && white === 1; r += 1) {
      for (let c = 0; c < cols && white === 1; c += 1) {
        const pix = grid[r]?.[c] ?? [];
        const colorCh = channels === 4 ? 3 : channels;
        for (let ch = 0; ch < colorCh; ch += 1) {
          if ((pix[ch] ?? 0) > 1) {
            white = 255;
            break;
          }
        }
      }
    }
    return grid.map((row) =>
      row.map((pix) => pix.map((v, ch) => (channels === 4 && ch === 3 ? v : v + f * (white - v))))
    );
  }
  const { grid } = imgP3AssertImage2D(input, 'input');
  let white = 1;
  for (let r = 0; r < grid.length && white === 1; r += 1) {
    const row = grid[r] ?? [];
    for (let c = 0; c < row.length; c += 1) {
      if ((row[c] ?? 0) > 1) {
        white = 255;
        break;
      }
    }
  }
  return grid.map((row) => row.map((v) => v + f * (white - v)));
}

/**
 * Binarize a 2-D grayscale image using local adaptive mean/standard-deviation
 * thresholds (`I > alpha * localMean + beta * localStd + gamma`), matching
 * Wolfram `LocalAdaptiveBinarize`.
 *
 * @param image - Input 2-D grayscale or 3-D image (converted to luminance).
 * @param radius - Non-negative integer neighborhood radius (default `1`).
 * @param options - Optional `{ alpha = 1, beta = 0, gamma = 0, mode = 'reflect' }`.
 * @returns A 2-D binary (`0` or `1`) image of the same height and width.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `radius < 0` or `image` is empty/non-finite.
 *
 * @example
 * ```ts
 * localAdaptiveBinarize([[0.1, 0.1, 0.9], [0.1, 0.1, 0.9], [0.1, 0.1, 0.9]], 1);
 * ```
 */
export function localAdaptiveBinarize(
  image: ImgP3Image,
  radius = 1,
  options: ImgP3LocalAdaptiveOptions = {}
): ImgP3MutImage2D {
  const plane = imgP3ToGray2D(image, 'image');
  const rad = imgP3AssertNonNegativeInt(radius, 'radius');
  const alpha = imgP3AssertFiniteNumber(options.alpha ?? 1, 'alpha');
  const beta = imgP3AssertFiniteNumber(options.beta ?? 0, 'beta');
  const gamma = imgP3AssertFiniteNumber(options.gamma ?? 0, 'gamma');
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'reflect');
  const rows = plane.length;
  const cols = plane[0]?.length ?? 0;
  const out = new Array<number[]>(rows);

  for (let r = 0; r < rows; r += 1) {
    const outRow = new Array<number>(cols);
    for (let c = 0; c < cols; c += 1) {
      let mean = 0;
      let m2 = 0;
      let count = 0;
      for (let dr = -rad; dr <= rad; dr += 1) {
        for (let dc = -rad; dc <= rad; dc += 1) {
          const v = imgP3Sample2D(plane, r + dr, c + dc, mode, 0);
          count += 1;
          const delta = v - mean;
          mean += delta / count;
          m2 += delta * (v - mean);
        }
      }
      const std = count > 1 ? Math.sqrt(Math.max(0, m2 / (count - 1))) : 0;
      const thresh = alpha * mean + beta * std + gamma;
      outRow[c] = (plane[r]?.[c] ?? 0) > thresh ? 1 : 0;
    }
    out[r] = outRow;
  }
  return out;
}

/**
 * Binarize an image by 8-connected region growing from binary seed `marker`
 * pixels whose intensities stay within `tolerance` of the seed region mean,
 * matching Wolfram `RegionBinarize`.
 *
 * @param image - Input 2-D grayscale or 3-D image (converted to luminance).
 * @param marker - 2-D binary seed mask of the same height and width (`non-zero` = seed).
 * @param tolerance - Non-negative intensity tolerance around the seed mean (default `0.1`).
 * @returns A 2-D binary (`0` or `1`) region mask.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `marker` dimensions mismatch `image` or `tolerance < 0`.
 *
 * @example
 * ```ts
 * regionBinarize([[0.1, 0.12, 0.9], [0.11, 0.1, 0.9]], [[1, 0, 0], [0, 0, 0]], 0.05);
 * ```
 */
export function regionBinarize(
  image: ImgP3Image,
  marker: ImgP3Image2D,
  tolerance = 0.1
): ImgP3MutImage2D {
  const plane = imgP3ToGray2D(image, 'image');
  const seedMask = imgP3AssertImage2D(marker, 'marker');
  const tol = imgP3AssertFiniteNumber(tolerance, 'tolerance');
  if (tol < 0) {
    throw new RangeError('tolerance must be non-negative');
  }
  const rows = plane.length;
  const cols = plane[0]?.length ?? 0;
  if (seedMask.rows !== rows || seedMask.cols !== cols) {
    throw new RangeError('marker dimensions must match image dimensions');
  }

  const out: ImgP3MutImage2D = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  const queueR = new Int32Array(rows * cols);
  const queueC = new Int32Array(rows * cols);
  let head = 0;
  let tail = 0;
  let seedSum = 0;
  let seedCount = 0;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if ((seedMask.grid[r]?.[c] ?? 0) !== 0) {
        const outRow = out[r];
        if (outRow) outRow[c] = 1;
        queueR[tail] = r;
        queueC[tail] = c;
        tail += 1;
        seedSum += plane[r]?.[c] ?? 0;
        seedCount += 1;
      }
    }
  }
  if (seedCount === 0) {
    return out;
  }

  const refIntensity = seedSum / seedCount;
  const dr = [-1, -1, -1, 0, 0, 1, 1, 1];
  const dc = [-1, 0, 1, -1, 1, -1, 0, 1];
  while (head < tail) {
    const cr = queueR[head] ?? 0;
    const cc = queueC[head] ?? 0;
    head += 1;
    for (let k = 0; k < 8; k += 1) {
      const nr = cr + (dr[k] ?? 0);
      const nc = cc + (dc[k] ?? 0);
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      if ((out[nr]?.[nc] ?? 0) !== 0) continue;
      const val = plane[nr]?.[nc] ?? 0;
      if (Math.abs(val - refIntensity) <= tol) {
        const nRow = out[nr];
        if (nRow) nRow[nc] = 1;
        queueR[tail] = nr;
        queueC[tail] = nc;
        tail += 1;
      }
    }
  }
  return out;
}

/**
 * Reconstruct masked-out regions of an image using harmonic diffusion
 * (discrete Laplace PDE solved via successive over-relaxation), matching
 * Wolfram `Inpaint`.
 *
 * Pixels where `maskMatrix[r][c] === 0` are preserved exactly; pixels where
 * `maskMatrix[r][c] !== 0` are filled smoothly from surrounding boundary values.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param maskMatrix - 2-D mask with identical height and width (`non-zero` = region to inpaint).
 * @param options - Optional `{ iterations = 250, tolerance = 1e-7, omega = 1.6 }`.
 * @returns The inpainted image with the same shape as `image`.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if dimensions mismatch or solver parameters are out of range.
 *
 * @example
 * ```ts
 * inpaint([[1, 2, 3], [1, 99, 3], [1, 2, 3]], [[0, 0, 0], [0, 1, 0], [0, 0, 0]]);
 * ```
 */
export function inpaint(
  image: ImgP3Image2D,
  maskMatrix: ImgP3Image2D,
  options?: ImgP3InpaintOptions
): ImgP3MutImage2D;
/**
 * Inpaint masked regions channel-wise on a 3-D multi-channel image.
 *
 * @param image - Input 3-D multi-channel image.
 * @param maskMatrix - 2-D mask (`non-zero` = region to inpaint).
 * @param options - Optional solver controls.
 * @returns The inpainted 3-D image.
 */
export function inpaint(
  image: ImgP3Image3D,
  maskMatrix: ImgP3Image2D,
  options?: ImgP3InpaintOptions
): ImgP3MutImage3D;
export function inpaint(
  image: ImgP3Image,
  maskMatrix: ImgP3Image2D,
  options: ImgP3InpaintOptions = {}
): ImgP3MutImage {
  const m = imgP3AssertImage2D(maskMatrix, 'maskMatrix');
  const iters = imgP3AssertPositiveInt(options.iterations ?? 250, 'iterations');
  const tol = imgP3AssertFiniteNumber(options.tolerance ?? 1e-7, 'tolerance');
  if (tol < 0) {
    throw new RangeError('tolerance must be non-negative');
  }
  const omega = imgP3AssertFiniteNumber(options.omega ?? 1.6, 'omega');
  if (omega <= 0 || omega >= 2) {
    throw new RangeError('omega must be strictly inside (0, 2)');
  }

  return imgP3ApplyPerChannel(
    image,
    (plane) => {
      const rows = plane.length;
      const cols = plane[0]?.length ?? 0;
      if (rows !== m.rows || cols !== m.cols) {
        throw new RangeError('maskMatrix dimensions must match image dimensions');
      }
      const out = plane.map((row) => [...row]);
      // Initialize masked pixels to the mean of unmasked pixels.
      let knownSum = 0;
      let knownCount = 0;
      const holeCoords: [number, number][] = [];
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          if ((m.grid[r]?.[c] ?? 0) !== 0) {
            holeCoords.push([r, c]);
          } else {
            knownSum += plane[r]?.[c] ?? 0;
            knownCount += 1;
          }
        }
      }
      if (holeCoords.length === 0 || knownCount === 0) {
        return out;
      }
      const initVal = knownSum / knownCount;
      for (let i = 0; i < holeCoords.length; i += 1) {
        const pair = holeCoords[i];
        if (!pair) continue;
        const row = out[pair[0]];
        if (row) row[pair[1]] = initVal;
      }

      for (let step = 0; step < iters; step += 1) {
        let maxDiff = 0;
        for (let i = 0; i < holeCoords.length; i += 1) {
          const pair = holeCoords[i];
          if (!pair) continue;
          const r = pair[0];
          const c = pair[1];
          let sum = 0;
          let deg = 0;
          if (r > 0) {
            sum += out[r - 1]?.[c] ?? 0;
            deg += 1;
          }
          if (r + 1 < rows) {
            sum += out[r + 1]?.[c] ?? 0;
            deg += 1;
          }
          if (c > 0) {
            sum += out[r]?.[c - 1] ?? 0;
            deg += 1;
          }
          if (c + 1 < cols) {
            sum += out[r]?.[c + 1] ?? 0;
            deg += 1;
          }
          if (deg === 0) continue;
          const curVal = out[r]?.[c] ?? 0;
          const avg = sum / deg;
          const updated = curVal + omega * (avg - curVal);
          const diff = Math.abs(updated - curVal);
          if (diff > maxDiff) maxDiff = diff;
          const row = out[r];
          if (row) row[c] = updated;
        }
        if (maxDiff <= tol) {
          break;
        }
      }
      return out;
    },
    'image'
  );
}

/**
 * Reconstruct a 2-D binary image from its Euclidean distance transform map by
 * uniting open Euclidean disks of radius `d(r, c)` around every positive pixel
 * (`(y - r)^2 + (x - c)^2 < d(r, c)^2`), matching Wolfram
 * `InverseDistanceTransform`.
 *
 * @param distanceMap - 2-D non-negative Euclidean distance transform map.
 * @returns The reconstructed 2-D binary (`0` or `1`) image.
 * @throws TypeError if `distanceMap` is not a 2-D numeric array.
 * @throws RangeError if `distanceMap` is empty or contains negative or non-finite values.
 *
 * @example
 * ```ts
 * inverseDistanceTransform([[0, 0, 0], [0, 1, 0], [0, 0, 0]]); // [[0, 0, 0], [0, 1, 0], [0, 0, 0]]
 * ```
 */
export function inverseDistanceTransform(distanceMap: ImgP3Image2D): ImgP3MutImage2D {
  const { rows, cols, grid } = imgP3AssertImage2D(distanceMap, 'distanceMap');
  const out: ImgP3MutImage2D = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  for (let r = 0; r < rows; r += 1) {
    const row = grid[r] ?? [];
    for (let c = 0; c < cols; c += 1) {
      const d = row[c] ?? 0;
      if (d < 0) {
        throw new RangeError('distanceMap entries must be non-negative');
      }
      if (d <= 0) continue;
      const r2 = d * d;
      const rad = Math.ceil(d);
      const rMin = Math.max(0, r - rad);
      const rMax = Math.min(rows - 1, r + rad);
      const cMin = Math.max(0, c - rad);
      const cMax = Math.min(cols - 1, c + rad);
      for (let y = rMin; y <= rMax; y += 1) {
        const dy = y - r;
        const dy2 = dy * dy;
        const outRow = out[y];
        if (!outRow) continue;
        for (let x = cMin; x <= cMax; x += 1) {
          const dx = x - c;
          if (dy2 + dx * dx < r2 - 1e-12) {
            outRow[x] = 1;
          }
        }
      }
    }
  }
  return out;
}

/**
 * Compute the 2-D parallel-beam Radon transform (sinogram) of an image,
 * matching Wolfram `Radon`.
 *
 * For each projection angle `theta` and detector offset `t`, integrates the
 * image along the ray `(cx + t cos(theta) - s sin(theta), cy + t sin(theta) + s cos(theta))`
 * using bilinear interpolation.
 *
 * @param image - Input 2-D grayscale or 3-D image (converted to luminance).
 * @param angles - Optional array of projection angles (radians by default, or degrees if `options.degrees = true`).
 * @param options - Optional `{ numAngles = 180, degrees = false }`.
 * @returns An object with `sinogram` (`[numOffsets, numAngles]`), `angles` (radians), and `offsets` (pixels).
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `image` is empty or `angles` is empty/non-finite.
 *
 * @example
 * ```ts
 * const { sinogram, angles } = radon([[0, 0, 0], [0, 1, 0], [0, 0, 0]], [0, Math.PI / 2]);
 * ```
 */
export function radon(
  image: ImgP3Image,
  angles?: readonly number[],
  options: ImgP3RadonOptions = {}
): ImgP3RadonResult {
  const plane = imgP3ToGray2D(image, 'image');
  const rows = plane.length;
  const cols = plane[0]?.length ?? 0;
  const useDeg = options.degrees ?? false;

  let radAngles: number[];
  if (angles !== undefined) {
    if (!Array.isArray(angles) || angles.length === 0) {
      throw new RangeError('angles must be a non-empty array of finite numbers');
    }
    radAngles = angles.map((a, i) => {
      const val = imgP3AssertFiniteNumber(a, `angles[${String(i)}]`);
      return useDeg ? (val * Math.PI) / 180 : val;
    });
  } else {
    const nAng = imgP3AssertPositiveInt(options.numAngles ?? 180, 'numAngles');
    radAngles = Array.from({ length: nAng }, (_, i) => (i * Math.PI) / nAng);
  }

  const diag = Math.ceil(Math.hypot(rows, cols));
  const half = Math.floor(diag / 2);
  const numOffsets = 2 * half + 1;
  const offsets = Array.from({ length: numOffsets }, (_, i) => i - half);
  const cx = (cols - 1) / 2;
  const cy = (rows - 1) / 2;
  const numAngles = radAngles.length;
  const sinogram: number[][] = Array.from({ length: numOffsets }, () =>
    new Array<number>(numAngles).fill(0)
  );

  for (let a = 0; a < numAngles; a += 1) {
    const theta = radAngles[a] ?? 0;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    for (let ti = 0; ti < numOffsets; ti += 1) {
      const t = offsets[ti] ?? 0;
      let sum = 0;
      for (let s = -half; s <= half; s += 1) {
        const x = cx + t * cosT - s * sinT;
        const y = cy + t * sinT + s * cosT;
        if (x >= -1 && x <= cols && y >= -1 && y <= rows) {
          sum += imgP3SampleBilinear2D(plane, y, x, 'constant', 0);
        }
      }
      const row = sinogram[ti];
      if (row) row[a] = sum;
    }
  }
  return { sinogram, angles: radAngles, offsets };
}

/**
 * Reconstruct a 2-D image from its parallel-beam sinogram via Filtered
 * Back-Projection (FBP), matching Wolfram `InverseRadon`.
 *
 * Applies a frequency-domain ramp filter (`'ram-lak'`, `'shepp-logan'`,
 * `'cosine'`, `'hann'`, or `'none'`) along each projection column, then
 * back-projects with linear interpolation.
 *
 * @param sinogram - 2-D sinogram matrix `[numOffsets, numAngles]`.
 * @param angles - Optional array of projection angles matching columns of `sinogram` (defaults to evenly spaced `[0, pi)`).
 * @param options - Optional `{ outputSize, filter = 'ram-lak', degrees = false, circle = false }`.
 * @returns The reconstructed 2-D image.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if dimensions mismatch or filter/options are invalid.
 *
 * @example
 * ```ts
 * const { sinogram, angles } = radon(img, undefined, { numAngles: 36 });
 * const recon = inverseRadon(sinogram, angles, { outputSize: [img.length, img[0].length] });
 * ```
 */
export function inverseRadon(
  sinogram: ImgP3Image2D,
  angles?: readonly number[],
  options: ImgP3InverseRadonOptions = {}
): ImgP3MutImage2D {
  const { rows: numOffsets, cols: numAngles, grid } = imgP3AssertImage2D(sinogram, 'sinogram');
  const useDeg = options.degrees ?? false;
  let radAngles: number[];
  if (angles !== undefined) {
    if (!Array.isArray(angles) || angles.length !== numAngles) {
      throw new RangeError(`angles length must match sinogram columns (${String(numAngles)})`);
    }
    radAngles = angles.map((a, i) => {
      const val = imgP3AssertFiniteNumber(a, `angles[${String(i)}]`);
      return useDeg ? (val * Math.PI) / 180 : val;
    });
  } else {
    radAngles = Array.from({ length: numAngles }, (_, i) => (i * Math.PI) / numAngles);
  }

  let outR: number;
  let outC: number;
  if (options.outputSize === undefined) {
    const est = Math.max(1, Math.floor(numOffsets / Math.SQRT2));
    outR = est;
    outC = est;
  } else if (typeof options.outputSize === 'number') {
    outR = imgP3AssertPositiveInt(options.outputSize, 'outputSize');
    outC = outR;
  } else if (Array.isArray(options.outputSize) && options.outputSize.length === 2) {
    outR = imgP3AssertPositiveInt(options.outputSize[0], 'outputSize[0]');
    outC = imgP3AssertPositiveInt(options.outputSize[1], 'outputSize[1]');
  } else {
    throw new TypeError('outputSize must be a positive integer or [rows, cols] pair');
  }

  const filterKind = options.filter ?? 'ram-lak';
  if (
    filterKind !== 'ram-lak' &&
    filterKind !== 'shepp-logan' &&
    filterKind !== 'cosine' &&
    filterKind !== 'hann' &&
    filterKind !== 'none'
  ) {
    throw new RangeError("filter must be 'ram-lak', 'shepp-logan', 'cosine', 'hann', or 'none'");
  }
  const circle = options.circle ?? false;

  // Step 1: FFT ramp filtering along detector offset axis.
  const fftN = imgP3NextPow2(Math.max(64, 2 * numOffsets));
  const ramp = new Float64Array(fftN);
  for (let k = 0; k < fftN; k += 1) {
    const freqIdx = k <= fftN / 2 ? k : fftN - k;
    const f = freqIdx / (fftN / 2); // normalized in [0, 1]
    if (filterKind === 'none') {
      ramp[k] = 1;
    } else {
      let w = f;
      if (filterKind === 'shepp-logan' && freqIdx > 0) {
        const arg = (Math.PI * f) / 2;
        w *= Math.sin(arg) / arg;
      } else if (filterKind === 'cosine') {
        w *= Math.cos((Math.PI * f) / 2);
      } else if (filterKind === 'hann') {
        w *= 0.5 * (1 + Math.cos(Math.PI * f));
      }
      ramp[k] = w;
    }
  }

  const filtered = new Array<Float64Array>(numAngles);
  const re = new Float64Array(fftN);
  const im = new Float64Array(fftN);
  for (let a = 0; a < numAngles; a += 1) {
    re.fill(0);
    im.fill(0);
    for (let ti = 0; ti < numOffsets; ti += 1) {
      re[ti] = grid[ti]?.[a] ?? 0;
    }
    if (filterKind !== 'none') {
      imgP3FftRadix2(re, im, false);
      for (let k = 0; k < fftN; k += 1) {
        const w = ramp[k] ?? 0;
        re[k] = (re[k] ?? 0) * w;
        im[k] = (im[k] ?? 0) * w;
      }
      imgP3FftRadix2(re, im, true);
    }
    const col = new Float64Array(numOffsets);
    for (let ti = 0; ti < numOffsets; ti += 1) {
      col[ti] = re[ti] ?? 0;
    }
    filtered[a] = col;
  }

  // Step 2: Back-projection.
  const halfOffset = (numOffsets - 1) / 2;
  const cx = (outC - 1) / 2;
  const cy = (outR - 1) / 2;
  const radiusLimit = Math.min(outR, outC) / 2;
  const scale = Math.PI / (2 * numAngles);
  const out = new Array<number[]>(outR);

  for (let r = 0; r < outR; r += 1) {
    const outRow = new Array<number>(outC);
    const dy = r - cy;
    for (let c = 0; c < outC; c += 1) {
      const dx = c - cx;
      if (circle && dx * dx + dy * dy > radiusLimit * radiusLimit) {
        outRow[c] = 0;
        continue;
      }
      let acc = 0;
      for (let a = 0; a < numAngles; a += 1) {
        const theta = radAngles[a] ?? 0;
        const tIdx = dx * Math.cos(theta) + dy * Math.sin(theta) + halfOffset;
        const i0 = Math.floor(tIdx);
        const frac = tIdx - i0;
        const col = filtered[a];
        if (!col) continue;
        if (i0 >= 0 && i0 + 1 < numOffsets) {
          acc += (1 - frac) * (col[i0] ?? 0) + frac * (col[i0 + 1] ?? 0);
        } else if (i0 === numOffsets - 1 && frac === 0) {
          acc += col[i0] ?? 0;
        }
      }
      outRow[c] = acc * scale;
    }
    out[r] = outRow;
  }
  return out;
}

function imgP3MedianArray(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? (sorted[mid] ?? 0)
    : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

/**
 * Remove the background from a 2-D grayscale or 3-D multi-channel image by
 * estimating the border background intensity/colour and replacing pixels
 * within `threshold` distance of the background with `fillValue`, matching
 * Wolfram `RemoveBackground`.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param options - Optional `{ threshold, background, fillValue = 0 }`.
 * @returns The foreground image with background pixels replaced by `fillValue`.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `threshold < 0` or `background` channel count mismatches `image`.
 *
 * @example
 * ```ts
 * removeBackground([[0, 0, 0], [0, 1, 0], [0, 0, 0]]);
 * ```
 */
export function removeBackground(
  image: ImgP3Image2D,
  options?: ImgP3RemoveBackgroundOptions
): ImgP3MutImage2D;
/**
 * Remove the background from a 3-D multi-channel image.
 *
 * @param image - Input 3-D multi-channel image.
 * @param options - Optional `{ threshold, background, fillValue = 0 }`.
 * @returns The foreground 3-D image with background replaced by `fillValue`.
 */
export function removeBackground(
  image: ImgP3Image3D,
  options?: ImgP3RemoveBackgroundOptions
): ImgP3MutImage3D;
export function removeBackground(
  image: ImgP3Image,
  options: ImgP3RemoveBackgroundOptions = {}
): ImgP3MutImage {
  const fill = imgP3AssertFiniteNumber(options.fillValue ?? 0, 'fillValue');
  const explicitThresh =
    options.threshold !== undefined
      ? imgP3AssertFiniteNumber(options.threshold, 'threshold')
      : undefined;
  if (explicitThresh !== undefined && explicitThresh < 0) {
    throw new RangeError('threshold must be non-negative');
  }

  if (imgP3IsImage3D(image)) {
    const { rows, cols, channels, grid } = imgP3AssertImage3D(image, 'image');
    let bgVec: number[];
    if (options.background !== undefined) {
      if (typeof options.background === 'number') {
        const bgVal = imgP3AssertFiniteNumber(options.background, 'background');
        bgVec = new Array<number>(channels).fill(bgVal);
      } else if (Array.isArray(options.background) && options.background.length === channels) {
        bgVec = options.background.map((v, i) =>
          imgP3AssertFiniteNumber(v, `background[${String(i)}]`)
        );
      } else {
        throw new RangeError('background length must match image channel count');
      }
    } else {
      bgVec = new Array<number>(channels);
      for (let ch = 0; ch < channels; ch += 1) {
        const border: number[] = [];
        for (let c = 0; c < cols; c += 1) {
          border.push(grid[0]?.[c]?.[ch] ?? 0);
          if (rows > 1) border.push(grid[rows - 1]?.[c]?.[ch] ?? 0);
        }
        for (let r = 1; r < rows - 1; r += 1) {
          border.push(grid[r]?.[0]?.[ch] ?? 0);
          if (cols > 1) border.push(grid[r]?.[cols - 1]?.[ch] ?? 0);
        }
        bgVec[ch] = imgP3MedianArray(border);
      }
    }
    const distMap: number[][] = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => {
        const pix = grid[r]?.[c] ?? [];
        let sum2 = 0;
        for (let ch = 0; ch < channels; ch += 1) {
          const d = (pix[ch] ?? 0) - (bgVec[ch] ?? 0);
          sum2 += d * d;
        }
        return Math.sqrt(sum2);
      })
    );
    const thresh = explicitThresh !== undefined ? explicitThresh : imgP3OtsuThreshold(distMap);
    return grid.map((row, r) =>
      row.map((pix, c) =>
        (distMap[r]?.[c] ?? 0) > thresh ? [...pix] : new Array<number>(channels).fill(fill)
      )
    );
  }

  const { rows, cols, grid } = imgP3AssertImage2D(image, 'image');
  let bgVal: number;
  if (options.background !== undefined) {
    if (typeof options.background !== 'number') {
      throw new TypeError('background must be a number for a 2-D grayscale image');
    }
    bgVal = imgP3AssertFiniteNumber(options.background, 'background');
  } else {
    const border: number[] = [];
    for (let c = 0; c < cols; c += 1) {
      border.push(grid[0]?.[c] ?? 0);
      if (rows > 1) border.push(grid[rows - 1]?.[c] ?? 0);
    }
    for (let r = 1; r < rows - 1; r += 1) {
      border.push(grid[r]?.[0] ?? 0);
      if (cols > 1) border.push(grid[r]?.[cols - 1] ?? 0);
    }
    bgVal = imgP3MedianArray(border);
  }
  const distMap = grid.map((row) => row.map((v) => Math.abs(v - bgVal)));
  const thresh = explicitThresh !== undefined ? explicitThresh : imgP3OtsuThreshold(distMap);
  return grid.map((row, r) => row.map((v, c) => ((distMap[r]?.[c] ?? 0) > thresh ? v : fill)));
}

/**
 * Remove the alpha channel from a 2-channel (Gray+Alpha) or 4-channel (RGBA)
 * image by Porter–Duff compositing over `background`, matching Wolfram
 * `RemoveAlphaChannel`.
 *
 * For a 2-channel image, returns a 2-D grayscale image; for a 4-channel image,
 * returns a 3-channel RGB image. Images without an alpha channel (2-D grayscale
 * or 3-channel RGB) are returned as deep copies.
 *
 * @param image - Input 2-D or 3-D image.
 * @param background - Background scalar or channel vector (defaults to `0` / black).
 * @returns The image with its alpha channel composited and removed.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `background` length mismatches color channels.
 *
 * @example
 * ```ts
 * removeAlphaChannel([[[1, 0, 0, 0.5]]], [0, 0, 1]); // [[[0.5, 0, 0.5]]]
 * ```
 */
export function removeAlphaChannel(
  image: ImgP3Image,
  background: number | readonly number[] = 0
): ImgP3MutImage {
  if (!imgP3IsImage3D(image)) {
    return imgP3AssertImage2D(image, 'image').grid;
  }
  const { rows, cols, channels, grid } = imgP3AssertImage3D(image, 'image');
  if (channels !== 2 && channels !== 4) {
    return grid;
  }
  const colorCh = channels - 1;
  let bgVec: number[];
  if (typeof background === 'number') {
    const v = imgP3AssertFiniteNumber(background, 'background');
    bgVec = new Array<number>(colorCh).fill(v);
  } else if (Array.isArray(background) && background.length === colorCh) {
    bgVec = background.map((v, i) => imgP3AssertFiniteNumber(v, `background[${String(i)}]`));
  } else {
    throw new RangeError(`background length must be ${String(colorCh)}`);
  }

  if (channels === 2) {
    const bg0 = bgVec[0] ?? 0;
    return Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => {
        const pix = grid[r]?.[c] ?? [0, 1];
        const a = Math.max(0, Math.min(1, pix[1] ?? 1));
        return a * (pix[0] ?? 0) + (1 - a) * bg0;
      })
    );
  }

  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      const pix = grid[r]?.[c] ?? [0, 0, 0, 1];
      const a = Math.max(0, Math.min(1, pix[3] ?? 1));
      return [
        a * (pix[0] ?? 0) + (1 - a) * (bgVec[0] ?? 0),
        a * (pix[1] ?? 0) + (1 - a) * (bgVec[1] ?? 0),
        a * (pix[2] ?? 0) + (1 - a) * (bgVec[2] ?? 0),
      ];
    })
  );
}

/**
 * Attach or replace the alpha channel on a 2-D grayscale or 3-D image,
 * matching Wolfram `SetAlphaChannel`.
 *
 * - 2-D grayscale (`H x W`) -> 2-channel Gray+Alpha (`H x W x 2`)
 * - 3-D RGB (`H x W x 3`) -> 4-channel RGBA (`H x W x 4`)
 * - 3-D Gray+Alpha (`H x W x 2`) or RGBA (`H x W x 4`) -> replaces the last channel
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param alpha - Constant alpha scalar or 2-D `H x W` alpha plane.
 * @returns A 3-D image with the new alpha channel attached.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if a 2-D `alpha` mask mismatches `image` dimensions.
 *
 * @example
 * ```ts
 * setAlphaChannel([[0.2, 0.8]], 0.5); // [[[0.2, 0.5], [0.8, 0.5]]]
 * ```
 */
export function setAlphaChannel(image: ImgP3Image, alpha: number | ImgP3Image2D): ImgP3MutImage3D {
  const isScalarAlpha = typeof alpha === 'number';
  const scalarVal = isScalarAlpha ? imgP3AssertFiniteNumber(alpha, 'alpha') : 0;
  const alphaGrid = isScalarAlpha ? null : imgP3AssertImage2D(alpha, 'alpha');

  if (!imgP3IsImage3D(image)) {
    const { rows, cols, grid } = imgP3AssertImage2D(image, 'image');
    if (alphaGrid !== null && (alphaGrid.rows !== rows || alphaGrid.cols !== cols)) {
      throw new RangeError('alpha dimensions must match image dimensions');
    }
    return Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => [
        grid[r]?.[c] ?? 0,
        alphaGrid !== null ? (alphaGrid.grid[r]?.[c] ?? 0) : scalarVal,
      ])
    );
  }

  const { rows, cols, channels, grid } = imgP3AssertImage3D(image, 'image');
  if (alphaGrid !== null && (alphaGrid.rows !== rows || alphaGrid.cols !== cols)) {
    throw new RangeError('alpha dimensions must match image dimensions');
  }
  const replaceLast = channels === 2 || channels === 4;
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      const pix = grid[r]?.[c] ?? [];
      const a = alphaGrid !== null ? (alphaGrid.grid[r]?.[c] ?? 0) : scalarVal;
      if (replaceLast) {
        const next = [...pix];
        next[channels - 1] = a;
        return next;
      }
      return [...pix, a];
    })
  );
}
