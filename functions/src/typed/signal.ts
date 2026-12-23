/**
 * Typed Signal Processing Functions (Parallel-First)
 *
 * AssemblyScript-friendly TypeScript implementations with typed-function
 * integration and workerpool parallel execution.
 *
 * Includes FFT, IFFT, convolution, and correlation functions optimized
 * for Float64Array.
 *
 * Parallelism note: the element-wise spectrum operations (magnitude, power)
 * offload large Float64Array inputs to the worker pool. The radix-2 FFT
 * butterfly itself runs on the calling thread — its stages have tight
 * data dependencies that a chunked worker dispatch cannot exploit.
 *
 * @packageDocumentation
 */

// Load the original dependencies in order before registering the typed functions.
import '../shared/vector-transform.js';
import '@danielsimonjr/mathts-matrix/internal';
import '../matrix-functions/acceleration/native-matrix-rows.js';
import '../signal/spectral/spectral-segments.js';
import '@danielsimonjr/mathts-core';
import '../shared/limits.js';
import '@danielsimonjr/mathts-core/factory-substrate';
import '../signal/transforms/fft-core-f64.js';
import '../gpu-kernels/fft-gpu.js';
import '../gpu-kernels/implicit.js';
import '@danielsimonjr/mathts-parallel';
import './fast-paths/parallel-map.js';
import '../wasm/signal/wasm-bridge.js';
import '../signal/wavelets/wavelet-filters.js';
export {
  parallelFFT,
  parallelIFFT,
  parallelFFTMagnitude,
  parallelFFTPower,
} from './signal-processing/fft.js';
export {
  parallelConv,
  parallelXCorr,
  parallelAutoCorr,
  crossCorrelation,
  autoCorrelation,
} from './signal-processing/convolution.js';
export {
  groupDelay,
  unwrapPhase,
  type UnwrapPhaseCallable,
  type UnwrapPhaseOptions,
} from './signal-processing/phase.js';
export { dct, idct, dst, idst, dwt } from './signal-processing/transforms.js';
export {
  fft2d,
  fft2dAsync,
  fourier,
  invFourier,
  hilbertTransform,
  spectrogram,
  periodogram,
  type PeriodogramOptions,
  type SpectrogramMode,
  type SpectrogramOptions,
  type SpectrogramResult,
} from './signal-processing/spectral.js';
export { lowpassFilter, highpassFilter, bandpassFilter } from './signal-processing/fir.js';
export { resample, type ResampleOptions } from './signal-processing/resample.js';
export { medfilt, type MedfiltOptions } from './signal-processing/median.js';
export { windowFunction, type WindowFunctionOptions } from './signal-processing/windows.js';
export {
  convolve,
  convolveAsync,
  correlate,
  correlateAsync,
} from './signal-processing/direct-convolution.js';
export {
  welchPSD,
  bartlettPSD,
  multiTaperPSD,
  goertzel,
  chirpZTransform,
  type WelchPsdOptions,
} from './signal-processing/power-spectrum.js';
export { typedSignal, initializeSignal, terminateSignal } from './signal-processing/registry.js';
