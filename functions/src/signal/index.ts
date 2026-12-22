export type { FrequencyResponse, FreqzFunction } from './spectral/freqz.js';
export type { TransferFunction, ZPKValue, Zpk2tfFunction } from './systems/zpk2tf.js';

// Digital filter design + application (vs scipy.signal); lfilterZi/filtfilt are in ../composite.
export { firwin, butter, lfilter, sinc } from './filters/filter-design.js';
export type { LfilterOptions, LfilterStateResult } from './filters/filter-design.js';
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
  StftBoundary,
  StftOptions,
  StftResult,
  StftScaling,
} from './spectral/spectral-peaks.js';

export { conv2 } from './correlation/conv.js';
export type { ConvMode } from './correlation/conv.js';

export {
  convn,
  fftconvolve,
  oaconvolve,
  cconv,
  convmtx,
  corrmtx,
  filter2,
  xcorr2,
  fftfilt,
} from './conv-extra.js';
export type { CorrmtxMethod } from './conv-extra.js';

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

export {
  rfft,
  irfft,
  fftshift,
  ifftshift,
  fftfreq,
  rfftfreq,
  fftn,
  ifftn,
  fft2,
  ifft2,
  rfft2,
  irfft2,
  rfftn,
  irfftn,
  hfft,
  ihfft,
  hfft2,
  ihfft2,
  hfftn,
  ihfftn,
} from './fft-helpers.js';
export type { ComplexSplit, Fft1DOptions, FftNDOptions, FftNorm } from './fft-helpers.js';

export { dctn, idctn, dstn, idstn } from './dct-dst.js';
export type { DctOptions, DctType, DctnOptions } from './dct-dst.js';

export {
  fht,
  ifht,
  fhtoffset,
  dht,
  idht,
  fwht,
  ifwht,
  nextFastLen,
  prevFastLen,
  nextpow2,
  pow2,
  bitrevorder,
  digitrevorder,
  fourierParameters,
  nufft,
  nufftn,
} from './transforms-extra.js';
export type { DhtOptions, FwhtOrdering } from './transforms-extra.js';

export { rceps, cceps, icceps, cepstrumArray } from './cepstrum.js';
export type { CcepsResult, CepstrumKind, RcepsResult } from './cepstrum.js';

export {
  wvd,
  xwvd,
  xspectrogram,
  pspectrum,
  stftmag2sig,
  emd,
  hht,
  vmd,
  fsst,
  ifsst,
  cpt,
  icpt,
} from './time-frequency.js';
export type {
  CptOptions,
  EmdOptions,
  EmdResult,
  FsstOptions,
  FsstResult,
  HhtOptions,
  HhtResult,
  PspectrumOptions,
  PspectrumResult,
  StftMag2SigOptions,
  StftMag2SigResult,
  VmdOptions,
  VmdResult,
  WvdOptions,
  WvdResult,
  XspectrogramResult,
  XwvdResult,
} from './time-frequency.js';
