import { computePool } from '@danielsimonjr/mathts-parallel';
import { applyWindowDispatch } from '../../wasm/signal/wasm-bridge.js';
import { parallelFFT, parallelIFFT, parallelFFTMagnitude, parallelFFTPower } from './fft.js';
import {
  parallelConv,
  parallelXCorr,
  parallelAutoCorr,
  crossCorrelation,
  autoCorrelation,
} from './convolution.js';
import { groupDelay, unwrapPhase } from './phase.js';
import { dct, idct, dst, idst, dwt } from './transforms.js';
import {
  fft2d,
  fourier,
  invFourier,
  hilbertTransform,
  spectrogram,
  periodogram,
} from './spectral.js';
import { lowpassFilter, highpassFilter, bandpassFilter } from './fir.js';
import { resample } from './resample.js';
import { medfilt } from './median.js';
import { windowFunction } from './windows.js';
import { convolve, correlate } from './direct-convolution.js';
import {
  welchPSD,
  bartlettPSD,
  multiTaperPSD,
  goertzel,
  chirpZTransform,
} from './power-spectrum.js';

/**
 * Primary export: typed signal processing functions
 */
export const typedSignal = {
  fft: parallelFFT,
  ifft: parallelIFFT,
  fftMagnitude: parallelFFTMagnitude,
  fftPower: parallelFFTPower,
  conv: parallelConv,
  xcorr: parallelXCorr,
  autocorr: parallelAutoCorr,
  crossCorrelation,
  autoCorrelation,
  groupDelay,
  unwrapPhase,
  dct,
  idct,
  dst,
  idst,
  dwt,
  fft2d,
  fourier,
  invFourier,
  hilbertTransform,
  spectrogram,
  periodogram,
  lowpassFilter,
  highpassFilter,
  bandpassFilter,
  resample,
  medfilt,
  windowFunction,
  convolve,
  correlate,
  // Slice 5.6 additions
  welchPSD,
  bartlettPSD,
  multiTaperPSD,
  goertzel,
  chirpZTransform,
  applyWindow: (samples: Float64Array, window: string) => applyWindowDispatch(samples, window),
};

/**
 * Initialize signal processing pool
 */
export async function initializeSignal(): Promise<void> {
  await computePool.initialize();
}

/**
 * Terminate signal processing pool
 */
export async function terminateSignal(): Promise<void> {
  await computePool.terminate();
}
