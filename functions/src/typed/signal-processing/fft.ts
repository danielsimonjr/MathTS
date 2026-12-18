import { mathTyped } from '@danielsimonjr/mathts-core';
import { toSamples } from '@danielsimonjr/mathts-core/factory-substrate';
import type { PublicParallelFFT } from '../public-type-exports.js';
import { fftCoreFloat64, fftRealCoreFloat64 } from '../../signal/transforms/fft-core-f64.js';
import { fftGpuDispatch } from '../../gpu-kernels/fft-gpu.js';
import { implicitGpuAllowed } from '../../gpu-kernels/implicit.js';
import { computePool } from '@danielsimonjr/mathts-parallel';
import { mapBinaryF64 } from '../fast-paths/parallel-map.js';

/** 64-bit float (default for decimals) */
type f64 = number;
/** 32-bit signed integer */
type i32 = number;

// =============================================================================
// Utility Functions (AssemblyScript-Friendly)
// =============================================================================

/**
 * Check if power of 2
 */
function isPowerOf2(n: i32): boolean {
  return n > 0 && (n & (n - 1)) === 0;
}

/**
 * Next power of 2
 */
function nextPowerOf2(n: i32): i32 {
  if (n <= 1) return 1;
  return Math.pow(2, Math.ceil(Math.log2(n))) as i32;
}

// =============================================================================
// Core FFT Implementation (AssemblyScript-Friendly)
// =============================================================================

// =============================================================================
// Four-Step (Cooley-Tukey transpose) FFT
// =============================================================================

/**
 * Genuinely parallel single-FFT via the four-step (transpose) algorithm.
 *
 * For an N-point DFT with N = N1 * N2 (both powers of two), the transform
 * decomposes into two batches of independent smaller FFTs which are dispatched
 * to the worker pool via `computePool.fftBatch`:
 *
 *  - Index the input  `n = N2 * n1 + n2`  (n1 in [0,N1), n2 in [0,N2))
 *  - Index the output `k = N1 * k2 + k1`  (k1 in [0,N1), k2 in [0,N2))
 *
 *    X[N1*k2 + k1]
 *      = sum_{n2} [ e^(s*2*pi*i*n2*k1/N)
 *                   * ( sum_{n1} x[N2*n1+n2] * e^(s*2*pi*i*n1*k1/N1) ) ]
 *                 * e^(s*2*pi*i*n2*k2/N2)
 *
 *  with s = -1 for the forward transform and s = +1 for the inverse.
 *
 *  Step A — for each n2, an N1-point DFT over n1  (N2 frames of size N1).
 *  Step B — twiddle: multiply element (k1,n2) by e^(s*2*pi*i*n2*k1/N).
 *  Step C — for each k1, an N2-point DFT over n2  (N1 frames of size N2).
 *  Step D — read step-C output into natural order X[N1*k2 + k1].
 *
 * `fftBatch` already scales the inverse transform by 1/frameLength per frame,
 * so for the inverse path: step A divides by N1 and step C divides by N2,
 * yielding the required total 1/N scaling with no extra work.
 *
 * Falls back to `fftCoreFloat64` when N < 4 (too small to split sensibly).
 *
 * @param real - Real part, length N (power of two)
 * @param imag - Imaginary part, length N
 * @param inverse - Compute the inverse transform when true
 */
async function fourStepFFT(
  real: Float64Array,
  imag: Float64Array,
  inverse: boolean
): Promise<{ real: Float64Array; imag: Float64Array }> {
  const N: i32 = real.length;

  // Degenerate / too-small case — split would be trivial, just go sequential.
  if (N < 4 || !isPowerOf2(N)) {
    return fftCoreFloat64(real, imag, inverse);
  }

  // Factor N = N1 * N2, both powers of two. For a perfect square split N1
  // equals N2; for a non-square power of two (e.g. 2048) N2 = 2 * N1.
  const bits: i32 = Math.round(Math.log2(N));
  const bits1: i32 = bits >> 1;
  const N1: i32 = 1 << bits1;
  const N2: i32 = N / N1;

  const sign: f64 = inverse ? 1.0 : -1.0;

  // ---- Step A: N2 frames, each an N1-point DFT over n1 --------------------
  // Frame n2 holds { x[N2*0 + n2], x[N2*1 + n2], ... , x[N2*(N1-1) + n2] }.
  const aReal = new Float64Array(N2 * N1);
  const aImag = new Float64Array(N2 * N1);
  for (let n2: i32 = 0; n2 < N2; n2++) {
    const base: i32 = n2 * N1;
    for (let n1: i32 = 0; n1 < N1; n1++) {
      const src: i32 = N2 * n1 + n2;
      aReal[base + n1] = real[src];
      aImag[base + n1] = imag[src];
    }
  }

  const stepA = await computePool.fftBatch(aReal, aImag, N2, N1, inverse);
  // stepA.result frame n2 holds A[k1, n2] for k1 in [0,N1).
  const aOutReal = stepA.result.real;
  const aOutImag = stepA.result.imag;

  // ---- Step B + repack into step-C frames ---------------------------------
  // Twiddle element (k1, n2) by e^(sign*2*pi*i*n2*k1/N), then lay out as N1
  // frames of size N2: frame k1 holds B[k1, n2] for n2 in [0,N2).
  const cReal = new Float64Array(N1 * N2);
  const cImag = new Float64Array(N1 * N2);
  const twN: f64 = (sign * 2.0 * Math.PI) / N;
  for (let n2: i32 = 0; n2 < N2; n2++) {
    const aBase: i32 = n2 * N1;
    for (let k1: i32 = 0; k1 < N1; k1++) {
      const ar: f64 = aOutReal[aBase + k1];
      const ai: f64 = aOutImag[aBase + k1];
      const ang: f64 = twN * n2 * k1;
      const wr: f64 = Math.cos(ang);
      const wi: f64 = Math.sin(ang);
      const dst: i32 = k1 * N2 + n2;
      cReal[dst] = ar * wr - ai * wi;
      cImag[dst] = ar * wi + ai * wr;
    }
  }

  // ---- Step C: N1 frames, each an N2-point DFT over n2 --------------------
  const stepC = await computePool.fftBatch(cReal, cImag, N1, N2, inverse);
  const cOutReal = stepC.result.real;
  const cOutImag = stepC.result.imag;

  // ---- Step D: read into natural order X[N1*k2 + k1] ----------------------
  const outReal = new Float64Array(N);
  const outImag = new Float64Array(N);
  for (let k1: i32 = 0; k1 < N1; k1++) {
    const cBase: i32 = k1 * N2;
    for (let k2: i32 = 0; k2 < N2; k2++) {
      const dst: i32 = N1 * k2 + k1;
      outReal[dst] = cOutReal[cBase + k2];
      outImag[dst] = cOutImag[cBase + k2];
    }
  }

  return { real: outReal, imag: outImag };
}

// =============================================================================
// Typed FFT Functions
// =============================================================================

/** The FFT result shape. `gen-public-overloads` reads the return annotation of each signature. */
type FftResult = { real: Float64Array; imag: Float64Array; originalLength: number };
type FftResultPromise = Promise<{ real: Float64Array; imag: Float64Array; originalLength: number }>;

/**
 * Parallel FFT with typed-function dispatch.
 *
 * Supports: number[], Float64Array.
 *
 * Return shape (both signatures): `{ real: Float64Array, imag: Float64Array, originalLength: number }`.
 * `real` and `imag` have length `nextPowerOf2(n)` (zero-padded when `n` is not a power of two).
 * `originalLength` is the input length `n`. This is not NumPy's length-n `np.fft.fft`; the
 * factory `fft` in `functions/src/matrix-functions/spectral/fft.ts` is the length-n `Complex[]` transform.
 * `parallelIFFT` of this object inverts the padded spectrum, so the first `originalLength`
 * samples of `.real` recover a real input.
 */
export const parallelFFT = mathTyped('parallelFFT', {
  // FFT of number array
  Array: (signal: number[]): FftResult => {
    // `toSamples` rejects an entry with no numeric reading (a nested Array gave NaN bins, #964).
    const samples = toSamples('parallelFFT', signal);
    const n: i32 = samples.length;
    if (n === 0) return { real: new Float64Array(0), imag: new Float64Array(0), originalLength: 0 };

    const paddedLength: i32 = nextPowerOf2(n);
    const real = paddedLength === n ? samples : new Float64Array(paddedLength);
    if (real !== samples) real.set(samples);

    const result = fftRealCoreFloat64(real);
    return { ...result, originalLength: n };
  },

  // FFT of Float64Array (parallel-ready)
  Float64Array: async (signal: Float64Array): FftResultPromise => {
    const n: i32 = signal.length;
    if (n === 0) return { real: new Float64Array(0), imag: new Float64Array(0), originalLength: 0 };

    const paddedLength: i32 = nextPowerOf2(n);
    const useWorkers = computePool.shouldParallelize(paddedLength, 'parallelFFT');
    const useGpu = implicitGpuAllowed();
    if (!useWorkers && !useGpu && paddedLength === n) {
      const result = fftRealCoreFloat64(signal);
      return { ...result, originalLength: n };
    }

    const real = new Float64Array(paddedLength);
    real.set(signal);
    if (!useWorkers && !useGpu) {
      const result = fftRealCoreFloat64(real);
      return { ...result, originalLength: n };
    }

    // GPU execution may defer reading the input, so use the private padded copy.
    const imag = new Float64Array(paddedLength);
    const gpu = useGpu ? await fftGpuDispatch(real, imag, false) : null;
    if (gpu) return { real: gpu.real, imag: gpu.imag, originalLength: n };

    const result = useWorkers ? await fourStepFFT(real, imag, false) : fftRealCoreFloat64(real);
    return { ...result, originalLength: n };
  },
}) as PublicParallelFFT;

/**
 * Parallel IFFT with typed-function dispatch.
 *
 * Async: large inverse transforms are parallelized across worker threads via
 * the four-step (transpose) decomposition; small ones run on this thread.
 */
export const parallelIFFT = mathTyped('parallelIFFT', {
  // IFFT from real/imag arrays
  'Float64Array, Float64Array': async (real: Float64Array, imag: Float64Array) => {
    // Same tier rules as parallelFFT — see the note there.
    const gpu = await fftGpuDispatch(real, imag, true);
    if (gpu) return gpu;

    return computePool.shouldParallelize(real.length, 'parallelFFT')
      ? fourStepFFT(real, imag, true)
      : fftCoreFloat64(real, imag, true);
  },

  // IFFT from object with real/imag
  Object: async (spectrum: { real: Float64Array; imag: Float64Array }) => {
    const gpu = await fftGpuDispatch(spectrum.real, spectrum.imag, true);
    if (gpu) return gpu;

    return computePool.shouldParallelize(spectrum.real.length, 'parallelFFT')
      ? fourStepFFT(spectrum.real, spectrum.imag, true)
      : fftCoreFloat64(spectrum.real, spectrum.imag, true);
  },
});

/**
 * FFT magnitude spectrum
 */
export const parallelFFTMagnitude = mathTyped('parallelFFTMagnitude', {
  'Float64Array, Float64Array': (real: Float64Array, imag: Float64Array): Promise<Float64Array> =>
    mapBinaryF64(
      real,
      imag,
      (re, im) => Math.sqrt(re * re + im * im),
      '(re, im) => Math.sqrt(re * re + im * im)',
      'parallelFFT'
    ),

  Object: async (spectrum: { real: Float64Array; imag: Float64Array }): Promise<Float64Array> => {
    return parallelFFTMagnitude(spectrum.real, spectrum.imag) as Promise<Float64Array>;
  },
});

/**
 * FFT power spectrum (|X|^2)
 */
export const parallelFFTPower = mathTyped('parallelFFTPower', {
  'Float64Array, Float64Array': (real: Float64Array, imag: Float64Array): Promise<Float64Array> =>
    mapBinaryF64(
      real,
      imag,
      (re, im) => re * re + im * im,
      '(re, im) => re * re + im * im',
      'parallelFFT'
    ),

  Object: async (spectrum: { real: Float64Array; imag: Float64Array }): Promise<Float64Array> => {
    return parallelFFTPower(spectrum.real, spectrum.imag) as Promise<Float64Array>;
  },
});
