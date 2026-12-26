import { registerSignalAcceleration } from '@danielsimonjr/mathts-signal/internal';
import {
  applyWindowDispatch,
  welchPSDDispatch,
  bartlettPSDDispatch,
  goertzelDispatch,
  chirpZTransformDispatch,
} from '../wasm/signal/wasm-bridge.js';
import { tridiagSolveDispatch } from '../wasm/interpolation/wasm-bridge.js';
registerSignalAcceleration({
  applyWindowDispatch,
  welchPSDDispatch,
  bartlettPSDDispatch,
  goertzelDispatch,
  chirpZTransformDispatch,
  tridiagSolveDispatch,
});

// Name runtime exports explicitly. A wildcard from an external package causes
// the bundler to retain the whole namespace even for a lone evaluate import.
export type * from '@danielsimonjr/mathts-signal/internal/typed';
export {
  autoCorrelation,
  bandpassFilter,
  bartlettPSD,
  chirpZTransform,
  convolve,
  convolveAsync,
  correlate,
  correlateAsync,
  crossCorrelation,
  dct,
  dst,
  dwt,
  fft2d,
  fft2dAsync,
  fourier,
  goertzel,
  groupDelay,
  highpassFilter,
  hilbertTransform,
  idct,
  idst,
  initializeSignal,
  invFourier,
  lowpassFilter,
  medfilt,
  multiTaperPSD,
  parallelAutoCorr,
  parallelConv,
  parallelFFT,
  parallelFFTMagnitude,
  parallelFFTPower,
  parallelIFFT,
  parallelXCorr,
  periodogram,
  resample,
  spectrogram,
  terminateSignal,
  typedSignal,
  unwrapPhase,
  welchPSD,
  windowFunction,
} from '@danielsimonjr/mathts-signal/internal/typed';
