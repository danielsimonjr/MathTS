/**
 * Synthetic image noise injection (MATLAB `imnoise` and Mathcad `addnoise`) and
 * multi-frame handheld super-resolution burst interpolation (MATLAB `burstinterpolant`).
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  type NDImage,
  assert2DImage,
  assertImageFiniteNumber,
  assertImgPositiveNumber,
  clampScalar,
  createImageRng,
  drawGaussian,
  flatTo2D,
  flattenND,
  unflattenND,
} from '../img-core/types.js';

/** Supported noise model names for {@link imnoise}. */
export type ImnoiseType = 'gaussian' | 'localvar' | 'poisson' | 'salt & pepper' | 'speckle';

/** Options for {@link imnoise}. */
export interface ImnoiseOptions {
  /** Mean of Gaussian noise (default `0`). */
  mean?: number;
  /** Variance of Gaussian or speckle noise (default `0.01` for gaussian, `0.05` for speckle). */
  variance?: number;
  /** Noise density for `'salt & pepper'` in `[0, 1]` (default `0.05`). */
  density?: number;
  /** Per-pixel variance array for `'localvar'` matching `image` shape. */
  localVariance?: NDImage;
  /** Intensity lookup vector for piecewise `'localvar'` noise. */
  intensityMap?: readonly number[];
  /** Variance lookup vector matching `intensityMap` for `'localvar'` noise. */
  varianceMap?: readonly number[];
  /** Optional integer PRNG seed for reproducible noise draws. */
  seed?: number;
  /** Whether to clamp floating-point output into `[0, 1]` (default `true`, matching MATLAB). */
  clamp?: boolean;
}

/** Supported noise distributions for Mathcad-compatible {@link addnoise}. */
export type AddnoiseType = 'uniform' | 'gaussian' | 'salt & pepper';

/** Options for {@link addnoise}. */
export interface AddnoiseOptions {
  /** Optional integer PRNG seed for deterministic output. */
  seed?: number;
  /** Optional `[min, max]` clipping range applied after noise injection. */
  clipRange?: readonly [number, number];
}

/** 2-D geometric transform aligning a burst frame to the reference frame. */
export interface BurstTransform {
  /** Horizontal translation `dx` in source-pixel units (default `0`). */
  dx?: number;
  /** Vertical translation `dy` in source-pixel units (default `0`). */
  dy?: number;
  /** Optional 2x3 affine matrix `[[a, b, tx], [c, d, ty]]` mapping frame coords to reference coords. */
  matrix?: readonly [readonly [number, number, number], readonly [number, number, number]];
}

/** Options for {@link burstinterpolant}. */
export interface BurstinterpolantOptions {
  /** Gaussian splatting kernel radius in high-resolution pixels (default `1.5 * scale`). */
  kernelRadius?: number;
  /** Gaussian splatting standard deviation in low-resolution pixels (default `0.5`). */
  sigma?: number;
  /** Robustness weight decay threshold against motion/outlier misalignment (`> 0`, default `0.15`). */
  robustness?: number;
}

/** Draws a Poisson-distributed integer with mean `lambda >= 0` (Knuth + normal approx for large lambda). */
export function drawPoisson(lambda: number, rng: () => number): number {
  if (lambda <= 0) return 0;
  if (lambda < 30) {
    const L = Math.exp(-lambda);
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= rng();
    } while (p > L);
    return k - 1;
  }
  // Accurate normal approximation with continuity correction for large lambda
  const sample = Math.round(lambda + Math.sqrt(lambda) * drawGaussian(rng));
  return sample > 0 ? sample : 0;
}

/**
 * Adds synthetic noise of a specified statistical model to an N-D image
 * (MATLAB `imnoise` parity).
 *
 * Supported models:
 * - `'gaussian'`: additive Gaussian noise with `mean` (default `0`) and `variance` (default `0.01`).
 * - `'localvar'`: zero-mean Gaussian noise with per-pixel `localVariance` or interpolated `(intensityMap, varianceMap)`.
 * - `'poisson'`: signal-dependent Poisson shot noise (scaled by `1e12` for `[0, 1]` double images, matching MATLAB).
 * - `'salt & pepper'`: replaces a fraction `density` (default `0.05`) of pixels equally with `0` and `1`.
 * - `'speckle'`: multiplicative noise `J = I + n * I` where `n` is uniform zero-mean with `variance` (default `0.05`).
 *
 * @param image - Input N-D numeric image with intensities in `[0, 1]`
 * @param type - Noise model name
 * @param options - Model parameters and optional deterministic `seed`
 * @returns Noisy N-D image with the same shape as `image`
 */
export function imnoise(image: NDImage, type: ImnoiseType, options: ImnoiseOptions = {}): NDImage {
  const flat = flattenND('imnoise', image);
  const rng = createImageRng(options.seed);
  const doClamp = options.clamp ?? true;
  const n = flat.data.length;
  const out = new Float64Array(n);

  const finalize = (v: number): number => (doClamp ? clampScalar(v, 0, 1) : v);

  switch (type) {
    case 'gaussian': {
      const mean = assertImageFiniteNumber('imnoise', 'mean', options.mean ?? 0);
      const variance = assertImageFiniteNumber('imnoise', 'variance', options.variance ?? 0.01);
      if (variance < 0) {
        throw new RangeError('imnoise: gaussian variance must be non-negative');
      }
      const std = Math.sqrt(variance);
      for (let i = 0; i < n; i++) {
        out[i] = finalize(flat.data[i]! + mean + std * drawGaussian(rng));
      }
      return unflattenND(out, flat.shape);
    }

    case 'localvar': {
      if (options.localVariance !== undefined) {
        const lv = flattenND('imnoise', options.localVariance);
        if (lv.shape.length !== flat.shape.length || lv.shape.some((s, d) => s !== flat.shape[d])) {
          throw new RangeError('imnoise: localVariance shape must match image shape');
        }
        for (let i = 0; i < n; i++) {
          const v = lv.data[i]!;
          if (v < 0) throw new RangeError('imnoise: localVariance entries must be non-negative');
          out[i] = finalize(flat.data[i]! + Math.sqrt(v) * drawGaussian(rng));
        }
        return unflattenND(out, flat.shape);
      }
      if (options.intensityMap !== undefined && options.varianceMap !== undefined) {
        const im = options.intensityMap;
        const vm = options.varianceMap;
        if (
          !Array.isArray(im) ||
          !Array.isArray(vm) ||
          im.length === 0 ||
          im.length !== vm.length
        ) {
          throw new RangeError(
            'imnoise: intensityMap and varianceMap must be equal non-empty arrays'
          );
        }
        for (let i = 0; i < n; i++) {
          const x = flat.data[i]!;
          // Linear interpolation of local variance from (intensityMap, varianceMap)
          let localVar = vm[vm.length - 1]!;
          if (x <= im[0]!) {
            localVar = vm[0]!;
          } else {
            for (let k = 0; k < im.length - 1; k++) {
              if (x >= im[k]! && x <= im[k + 1]!) {
                const span = im[k + 1]! - im[k]!;
                const t = span > 0 ? (x - im[k]!) / span : 0;
                localVar = vm[k]! * (1 - t) + vm[k + 1]! * t;
                break;
              }
            }
          }
          if (localVar < 0) {
            throw new RangeError('imnoise: varianceMap values must be non-negative');
          }
          out[i] = finalize(x + Math.sqrt(localVar) * drawGaussian(rng));
        }
        return unflattenND(out, flat.shape);
      }
      throw new TypeError(
        'imnoise: localvar requires either localVariance or (intensityMap, varianceMap)'
      );
    }

    case 'poisson': {
      // MATLAB scales [0, 1] double images by 1e12 photons (so sigma = sqrt(I * 1e12) / 1e12)
      const scale = 1e12;
      for (let i = 0; i < n; i++) {
        const v = flat.data[i]!;
        if (Number.isNaN(v)) {
          out[i] = NaN;
        } else {
          const lam = Math.max(0, v) * scale;
          out[i] = finalize(drawPoisson(lam, rng) / scale);
        }
      }
      return unflattenND(out, flat.shape);
    }

    case 'salt & pepper': {
      const density = assertImageFiniteNumber('imnoise', 'density', options.density ?? 0.05);
      if (density < 0 || density > 1) {
        throw new RangeError('imnoise: salt & pepper density must be in [0, 1]');
      }
      const halfD = 0.5 * density;
      for (let i = 0; i < n; i++) {
        const u = rng();
        if (u < halfD) {
          out[i] = 0;
        } else if (u < density) {
          out[i] = 1;
        } else {
          out[i] = flat.data[i]!;
        }
      }
      return unflattenND(out, flat.shape);
    }

    case 'speckle': {
      const variance = assertImageFiniteNumber('imnoise', 'variance', options.variance ?? 0.05);
      if (variance < 0) {
        throw new RangeError('imnoise: speckle variance must be non-negative');
      }
      // Uniform on [-sqrt(3*v), +sqrt(3*v)] has mean 0 and variance v (exact MATLAB formula)
      const halfSpan = Math.sqrt(3 * variance);
      for (let i = 0; i < n; i++) {
        const nSample = (2 * rng() - 1) * halfSpan;
        out[i] = finalize(flat.data[i]! * (1 + nSample));
      }
      return unflattenND(out, flat.shape);
    }

    default:
      throw new TypeError(`imnoise: unsupported noise type "${String(type)}"`);
  }
}

/**
 * Adds uniform, Gaussian, or salt-and-pepper noise to a 2-D or N-D image matrix
 * (PTC Mathcad Prime `addnoise` parity).
 *
 * - `'uniform'` (default): adds zero-mean uniform noise in `[-level, +level]`.
 * - `'gaussian'`: adds zero-mean Gaussian noise with standard deviation `level`.
 * - `'salt & pepper'`: flips fraction `level` (`in [0, 1]`) of pixels to image min/max.
 *
 * @param image - Input N-D numeric image matrix
 * @param noiseType - `'uniform'` (default), `'gaussian'`, or `'salt & pepper'`
 * @param level - Non-negative noise amplitude/std/density (default `0.1`)
 * @param options - Optional `{ seed, clipRange }`
 * @returns Noisy N-D image
 */
export function addnoise(
  image: NDImage,
  noiseType: AddnoiseType = 'uniform',
  level: number = 0.1,
  options: AddnoiseOptions = {}
): NDImage {
  const flat = flattenND('addnoise', image);
  const lvl = assertImageFiniteNumber('addnoise', 'level', level);
  if (lvl < 0) {
    throw new RangeError('addnoise: level must be non-negative');
  }
  const rng = createImageRng(options.seed);
  const clip = options.clipRange;
  const clipVal = (v: number): number => (clip ? clampScalar(v, clip[0], clip[1]) : v);
  const n = flat.data.length;
  const out = new Float64Array(n);

  if (noiseType === 'uniform') {
    for (let i = 0; i < n; i++) {
      out[i] = clipVal(flat.data[i]! + (2 * rng() - 1) * lvl);
    }
    return unflattenND(out, flat.shape);
  }
  if (noiseType === 'gaussian') {
    for (let i = 0; i < n; i++) {
      out[i] = clipVal(flat.data[i]! + lvl * drawGaussian(rng));
    }
    return unflattenND(out, flat.shape);
  }
  if (noiseType === 'salt & pepper') {
    if (lvl > 1) {
      throw new RangeError('addnoise: salt & pepper level (density) must be in [0, 1]');
    }
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < n; i++) {
      const v = flat.data[i]!;
      if (Number.isFinite(v)) {
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    }
    if (!Number.isFinite(lo)) {
      lo = 0;
      hi = 1;
    }
    const half = 0.5 * lvl;
    for (let i = 0; i < n; i++) {
      const u = rng();
      if (u < half) out[i] = clipVal(lo);
      else if (u < lvl) out[i] = clipVal(hi);
      else out[i] = clipVal(flat.data[i]!);
    }
    return unflattenND(out, flat.shape);
  }
  throw new TypeError(`addnoise: unsupported noiseType "${String(noiseType)}"`);
}

/**
 * Reconstructs a higher-resolution image from a burst of slightly shifted low-resolution
 * frames using robust Gaussian kernel regression (Wronski et al. 2019;
 * MATLAB `burstinterpolant` parity).
 *
 * Aligns each frame `k` onto the high-resolution output grid `(round(H * scale), round(W * scale))`
 * using `transforms[k]` (defaulting to identity), weights each sample by its spatial Gaussian
 * kernel and photometric agreement with the reference frame (`images[0]`), and normalizes.
 *
 * @param images - Non-empty array of equal-size 2-D grayscale burst frames (`images[0]` is reference)
 * @param transforms - Optional per-frame alignment transforms mapping each frame to the reference frame
 * @param scale - Positive spatial upsampling factor (default `2`)
 * @param options - Optional `{ kernelRadius, sigma, robustness }`
 * @returns Super-resolved 2-D image of size `round(H * scale) x round(W * scale)`
 */
export function burstinterpolant(
  images: readonly Image2D[],
  transforms?: readonly BurstTransform[],
  scale: number = 2,
  options: BurstinterpolantOptions = {}
): Image2D {
  if (!Array.isArray(images) || images.length === 0) {
    throw new TypeError('burstinterpolant: images must be a non-empty array of 2-D frames');
  }
  const sc = assertImgPositiveNumber('burstinterpolant', 'scale', scale);
  const sigma = assertImgPositiveNumber('burstinterpolant', 'sigma', options.sigma ?? 0.5);
  const robustness = assertImgPositiveNumber(
    'burstinterpolant',
    'robustness',
    options.robustness ?? 0.15
  );

  const frames = images.map((img, k) => assert2DImage(`burstinterpolant[${k}]`, img));
  const rows = frames[0]!.rows;
  const cols = frames[0]!.cols;
  for (let k = 1; k < frames.length; k++) {
    if (frames[k]!.rows !== rows || frames[k]!.cols !== cols) {
      throw new RangeError('burstinterpolant: all burst frames must have identical dimensions');
    }
  }
  if (transforms !== undefined && transforms.length !== frames.length) {
    throw new RangeError('burstinterpolant: transforms length must match images length');
  }

  const outH = Math.max(1, Math.round(rows * sc));
  const outW = Math.max(1, Math.round(cols * sc));
  const accVal = new Float64Array(outH * outW);
  const accW = new Float64Array(outH * outW);

  const kernelRad = Math.max(
    1,
    Math.ceil(options.kernelRadius ?? Math.max(1.5 * sc, 2.5 * sigma * sc))
  );
  const invTwoSigma2 = 1 / (2 * sigma * sigma);
  const invTwoRob2 = 1 / (2 * robustness * robustness);
  const refData = frames[0]!.data;

  // Helper to bilinearly sample reference frame at continuous coordinates (ry, rx)
  const sampleRef = (ry: number, rx: number): number => {
    const r0 = Math.max(0, Math.min(rows - 1, Math.floor(ry)));
    const r1 = Math.max(0, Math.min(rows - 1, r0 + 1));
    const c0 = Math.max(0, Math.min(cols - 1, Math.floor(rx)));
    const c1 = Math.max(0, Math.min(cols - 1, c0 + 1));
    const fy = clampScalar(ry - r0, 0, 1);
    const fx = clampScalar(rx - c0, 0, 1);
    const v00 = refData[r0 * cols + c0]!;
    const v01 = refData[r0 * cols + c1]!;
    const v10 = refData[r1 * cols + c0]!;
    const v11 = refData[r1 * cols + c1]!;
    return (v00 * (1 - fx) + v01 * fx) * (1 - fy) + (v10 * (1 - fx) + v11 * fx) * fy;
  };

  for (let k = 0; k < frames.length; k++) {
    const fData = frames[k]!.data;
    const tf = transforms?.[k];
    const mat = tf?.matrix;
    const dx = tf?.dx ?? 0;
    const dy = tf?.dy ?? 0;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const val = fData[r * cols + c]!;
        if (Number.isNaN(val)) continue;

        // Map frame pixel (c, r) to reference coordinates (refX, refY)
        let refX: number;
        let refY: number;
        if (mat) {
          refX = mat[0][0] * c + mat[0][1] * r + mat[0][2];
          refY = mat[1][0] * c + mat[1][1] * r + mat[1][2];
        } else {
          refX = c + dx;
          refY = r + dy;
        }

        // Photometric robustness weight against misaligned moving objects (frame 0 has weight 1)
        let robW = 1;
        if (k > 0) {
          const refVal = sampleRef(refY, refX);
          const diff = val - refVal;
          robW = Math.exp(-(diff * diff) * invTwoRob2);
        }

        // High-res target pixel center corresponding to low-res center (refX, refY)
        const hrX = (refX + 0.5) * sc - 0.5;
        const hrY = (refY + 0.5) * sc - 0.5;
        const rMin = Math.max(0, Math.floor(hrY - kernelRad));
        const rMax = Math.min(outH - 1, Math.ceil(hrY + kernelRad));
        const cMin = Math.max(0, Math.floor(hrX - kernelRad));
        const cMax = Math.min(outW - 1, Math.ceil(hrX + kernelRad));

        for (let hr = rMin; hr <= rMax; hr++) {
          const ly = (hr + 0.5) / sc - 0.5 - refY;
          const base = hr * outW;
          for (let hc = cMin; hc <= cMax; hc++) {
            const lx = (hc + 0.5) / sc - 0.5 - refX;
            const w = robW * Math.exp(-(lx * lx + ly * ly) * invTwoSigma2);
            accVal[base + hc] = accVal[base + hc]! + w * val;
            accW[base + hc] = accW[base + hc]! + w;
          }
        }
      }
    }
  }

  // Normalize accumulated splats (fallback to bilinear reference interpolation where weight is tiny)
  const out = new Float64Array(outH * outW);
  for (let hr = 0; hr < outH; hr++) {
    const base = hr * outW;
    for (let hc = 0; hc < outW; hc++) {
      const idx = base + hc;
      const w = accW[idx]!;
      out[idx] =
        w > 1e-15 ? accVal[idx]! / w : sampleRef((hr + 0.5) / sc - 0.5, (hc + 0.5) / sc - 0.5);
    }
  }
  return flatTo2D(out, outH, outW);
}
