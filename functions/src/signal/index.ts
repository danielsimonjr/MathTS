export type { FrequencyResponse, FreqzFunction } from './spectral/freqz.js';
export type { TransferFunction, ZPKValue, Zpk2tfFunction } from './systems/zpk2tf.js';

// Digital filter design + application (vs scipy.signal); lfilterZi/filtfilt are in ../composite.
export { firwin, butter, lfilter, sinc } from './filters/filter-design.js';
export {
  cheby1,
  cheby2,
  ellip,
  sosfilt,
  zpk2sos,
  bilinear,
  buttord,
} from './filters/iir-design.js';

export {
  firwinBandpass,
  firls,
  remez,
  savgol,
  wiener,
  deconvolve,
} from './filters/fir-smoothing.js';
export type { DeconvolveResult } from './filters/fir-smoothing.js';
export type { RemezType } from './filters/remez-exchange.js';

export { idwt, wavedec, waverec, cwt } from './wavelets/wavelet-transforms.js';

export { findPeaks, peakWidths, csd, coherence, stft, istft } from './spectral/spectral-peaks.js';
export type {
  FindPeaksOptions,
  CsdOptions,
  StftOptions,
  StftResult,
} from './spectral/spectral-peaks.js';

export { conv2 } from './correlation/conv.js';
export type { ConvMode } from './correlation/conv.js';

export {
  kaiserWindow,
  gaussianWindow,
  tukeyWindow,
  blackmanHarrisWindow,
  nuttallWindow,
  flattopWindow,
  bohmanWindow,
  parzenWindow,
  cosineWindow,
  exponentialWindow,
  getWindow,
} from './windows-waveforms/windows.js';
export type { ExtraWindowName, WindowOptions } from './windows-waveforms/windows.js';

export {
  chirp,
  squareWave,
  sawtooth,
  gaussPulse,
  unitImpulse,
  sweepPoly,
} from './windows-waveforms/waveforms.js';
export type { ChirpMethod, ChirpOptions } from './windows-waveforms/waveforms.js';

export { lombScargle } from './spectral/lomb-scargle.js';
export type { LombScargleOptions } from './spectral/lomb-scargle.js';

export {
  impulseResponse,
  stepResponse,
  tf2ss,
  ss2tf,
  cont2discrete,
  iirNotch,
  iirPeak,
  tf2zpk,
  sos2tf,
} from './systems/system-response.js';
export type {
  StateSpace,
  DiscretizeMethod,
  BiquadCoefficients,
} from './systems/system-response.js';

export { dtw } from './correlation/dtw.js';
export type { DtwOptions, DtwResult } from './correlation/dtw.js';

export { lfilterZi, filtfilt, decimate } from './signal-filter-extra.js';

export { rfft, irfft, fftshift, ifftshift, fftfreq, rfftfreq, fftn } from './fft-helpers.js';
