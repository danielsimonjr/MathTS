export type { FrequencyResponse, FreqzFunction, FreqzOptions } from './spectral/freqz.js';
export type { TransferFunction, ZPKValue, Zpk2tfFunction } from './systems/zpk2tf.js';

// Analog band transforms & conjugate pairing
export { lp2lp, lp2hp, lp2bp, lp2bs, cplxpair } from './filters/filter-transforms.js';
export type {
  AnalogProto,
  BaFilter,
  ComplexRootInput,
  FilterBtype,
  FilterOutput,
  IirDesignOptions,
  IirDesignResult,
  ZpkFilter,
} from './filters/filter-transforms.js';

// Digital & analog filter design + direct-form filtering
export { firwin, buttap, butter, lfilter, filtic, sinc } from './filters/filter-design.js';
export type {
  FirWindowSpec,
  FirwinOptions,
  LfilterOptions,
  LfilterStateResult,
} from './filters/filter-design.js';

export {
  cheb1ap,
  cheb2ap,
  ellipap,
  cheby1,
  cheby2,
  ellip,
  sosfilt,
  zpk2sos,
  bilinear,
  buttord,
  cheb1ord,
  cheb2ord,
  ellipord,
} from './filters/iir-design.js';
export type { BilinearOptions, IirOrdOptions } from './filters/iir-design.js';

export {
  besselap,
  bessel,
  besself,
  BesselFilterModel,
  iirfilter,
  iirdesign,
  impinvar,
} from './filters/iir-advanced.js';
export type {
  BesselDesignOptions,
  BesselFilterModelResult,
  BesselNorm,
  IirDesignSpecOptions,
  IirFamily,
  IirFilterOptions,
} from './filters/iir-advanced.js';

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

export {
  fir1,
  firwin2,
  fir2,
  firpm,
  firpmord,
  firtype,
  kaiserord,
  fircls,
  fircls1,
  cfirpm,
  gaussdesign,
  rcosdesign,
  intfilt,
  maxflat,
  yulewalk,
} from './filters/fir-design-extra.js';
export type {
  CfirpmAmpEntry,
  CfirpmSymmetry,
  Fir1Options,
  Fir1Type,
  Fir2Options,
  FirpmordResult,
  Firwin2Options,
  KaiserordMatlabResult,
  KaiserordSciPyResult,
} from './filters/fir-design-extra.js';

export {
  DigitalFilter,
  digitalFilter,
  designfilt,
  filtord,
  lowpass,
  highpass,
  bandpass,
  bandstop,
} from './filters/filter-objects.js';
export type {
  BandFilterOptions,
  BandFilterWithDesignResult,
  DesignfiltMethod,
  DesignfiltOptions,
  DesignfiltResponse,
  DigitalFilterSpec,
} from './filters/filter-objects.js';

export {
  BilateralFilter,
  GradientFilter,
  LaplacianFilter,
  MeanShiftFilter,
  TotalVariationFilter,
} from './filters/image-spatial-filters.js';
export type {
  BilateralFilterOptions,
  GaussianScaleSpec,
  GradientFilterOptions,
  MeanShiftFilterOptions,
  SpatialData,
  TotalVariationFilterOptions,
} from './filters/image-spatial-filters.js';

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
export type {
  ClassicWindowName,
  ExtraWindowName,
  GetWindowOptions,
  WindowName,
  WindowOptions,
  WindowSpec,
} from './windows-waveforms/windows.js';

export {
  barthann,
  barthannwin,
  bartlettHannWindow,
  blackmanNuttallWindow,
  cauchyWindow,
  chebwin,
  connesWindow,
  costaper,
  dirichletWindow,
  dpss,
  gausswin,
  generalCosine,
  generalGaussian,
  generalHamming,
  hannPoissonWindow,
  kaiserBesselDerived,
  lanczos,
  lanczosWindow,
  poissonWindow,
  taprect,
  taylorWindow,
  taylorwin,
  triang,
  welchWindow,
} from './windows-waveforms/windows-extra-families.js';
export type {
  DpssNorm,
  DpssOptions,
  DpssResult,
  TaylorWindowOptions,
} from './windows-waveforms/windows-extra-families.js';

export {
  chirp,
  squareWave,
  sawtooth,
  gaussPulse,
  unitImpulse,
  sweepPoly,
} from './windows-waveforms/waveforms.js';
export type { ChirpMethod, ChirpOptions } from './windows-waveforms/waveforms.js';

export {
  gauspuls,
  gmonopuls,
  diric,
  marcumq,
  rectpuls,
  tripuls,
  pulstran,
  sawtoothWave,
  triangleWave,
  modulate,
  demod,
  vco,
} from './windows-waveforms/modulation-pulses.js';
export type {
  GauspulsOptions,
  GauspulsResult,
  ModulationMethod,
  PeriodicWaveOptions,
  PulseName,
  PulsePrototype,
  PulstranDelays,
  QamDemodResult,
} from './windows-waveforms/modulation-pulses.js';

export {
  savgolCoeffs,
  savgolFilter,
  sgolay,
  hampel,
  medfilt1,
  medfilt2d,
  symiirorder1,
  symiirorder2,
  resamplePoly,
  upsample,
  multirate,
  unwrap,
  phase,
  phasecor,
} from './filters/smoothing-extra.js';
export type {
  PhaseValue,
  HampelResult,
  Medfilt1Options,
  ResamplePadType,
  ResamplePolyOptions,
  SavgolCoeffsOptions,
  SavgolFilterOptions,
  SavgolMode,
  SgolayResult,
  UpsampleOptions,
} from './filters/smoothing-extra.js';

export {
  buffer,
  framesig,
  shiftdata,
  unshiftdata,
  uencode,
  udecode,
  quantize,
  gaussn,
  onefn,
  walsh,
  lcorr,
  plcorr,
  timecorr,
  standardize,
} from './windows-waveforms/framing-quantize.js';
export type {
  BufferResult,
  SignalNestedNumberArray,
  NoiseGeneratorOptions,
  ShiftDataResult,
  TimecorrType,
  UdecodeOptions,
} from './windows-waveforms/framing-quantize.js';

export {
  binaryReadList,
  contourDetect,
  crossingDetect,
  deleteAnomalies,
  deleteMissing,
  findAnomalies,
  findFaces,
  maxDetect,
  minDetect,
  missing,
  padding,
  pitchRecognize,
  resourceSearch,
  synthesizeMissingValues,
  transferFunctionTransform,
} from './windows-waveforms/mathematica-signal-helpers.js';
export type {
  AnomalyMethod,
  AnomalyOptions,
  AnomalyResult,
  BinaryDataType,
  BinaryReadOptions,
  CrossingDetectOptions,
  DeleteMissingOptions,
  ExtremaDetectOptions,
  FaceBoundingBox,
  FindFacesOptions,
  ImputeMethod,
  MissingValue,
  PaddingMode,
  PitchRecognizeOptions,
  PitchRecognizeResult,
  RationalTransferFunction,
  ResourceEntry,
  ResourceSearchOptions,
  ResourceSearchResult,
  SynthesizeMissingOptions,
  TransferTransformParams,
  TransferTransformType,
} from './windows-waveforms/mathematica-signal-helpers.js';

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

export {
  freqs,
  freqz_sos,
  impzlength,
  impz,
  stepz,
  phasez,
  phasedelay,
  eqtflength,
  isfir,
  isstable,
  isallpass,
  islinphase,
  isminphase,
  ismaxphase,
  filternorm,
  tf2latc,
  latc2tf,
  latcfilt,
  polyscale,
  polystab,
  residuez,
  scaleFilterSections,
  tf2sos,
  sos2zp,
  sos2ss,
  ss2zp,
  ss2sos,
} from './systems/system-analysis.js';
export type {
  DigitalResponseOptions,
  EqTfLengthResult,
  LatticeCoefficients,
  LatticeFilterResult,
  PhaseResponseResult,
  ResidueZResult,
  ScaledSosResult,
  SosConvertOptions,
  SystemFreqResponse,
  TimeResponseResult,
} from './systems/system-analysis.js';

export { dtw } from './correlation/dtw.js';
export type { DtwOptions, DtwResult } from './correlation/dtw.js';

export { lfilterZi, filtfilt, sosfiltfilt, hilbert, decimate } from './signal-filter-extra.js';
export type {
  FiltfiltMethod,
  FiltfiltOptions,
  FiltfiltPadType,
  HilbertOptions,
  PadlenOptions,
  SosFiltfiltOptions,
} from './signal-filter-extra.js';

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

export {
  rceps,
  cceps,
  icceps,
  cepstrumArray,
  cepstrum,
  ccepstrum,
  cepstrogramArray,
} from './cepstrum.js';
export type { CcepsResult, CepstrogramOptions, CepstrumKind, RcepsResult } from './cepstrum.js';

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

// #1697: filtering API and filter design, part 2.
export { kaiserAtten, kaiserBeta, lfiltic } from './filters/filter-design.js';
export {
  bilinearZpk,
  lp2bpZpk,
  lp2bsZpk,
  lp2hpZpk,
  lp2lpZpk,
} from './filters/filter-transforms.js';
export { sosfiltZi } from './filters/iir-design.js';
export { bandStopObj, gammatone, iircomb } from './filters/iir-comb-gammatone.js';
export type {
  BandStopFamily,
  GammatoneOptions,
  IircombOptions,
} from './filters/iir-comb-gammatone.js';
export { firwin2d, minimumPhase } from './filters/fir-2d-minimum-phase.js';
export type { Firwin2dOptions, MinimumPhaseOptions } from './filters/fir-2d-minimum-phase.js';
export { whittakerHenderson } from './filters/whittaker-henderson.js';
export type {
  WhittakerHendersonOptions,
  WhittakerHendersonResult,
} from './filters/whittaker-henderson.js';
export { cheby, iirhigh, iirlow, iirpass, iirstop } from './filters/mathcad-iir.js';
export type {
  MathcadChebyOptions,
  MathcadIirOptions,
  MathcadIirOutput,
  MathcadIirResult,
  MathcadPrototype,
} from './filters/mathcad-iir.js';
export {
  BiquadraticFilterModel,
  DifferentiatorFilter,
  EquirippleFilterKernel,
  FrequencySamplingFilterKernel,
  HilbertFilter,
} from './filters/wolfram-filter-design.js';
export type {
  BiquadraticFilterModelResult,
  BiquadraticGainType,
  BiquadraticType,
  EquirippleSpec,
  EquirippleType,
  FilterWindow,
} from './filters/wolfram-filter-design.js';
export {
  CornerFilter,
  EntropyFilter,
  KuwaharaFilter,
  MaxFilter,
  MinFilter,
  RidgeFilter,
} from './filters/wolfram-neighborhood-filters.js';
export type {
  CornerFilterOptions,
  CornerMethod,
  NeighborhoodRadius,
} from './filters/wolfram-neighborhood-filters.js';
export { sosfreqz } from './systems/system-analysis.js';
export { findfreqs, freqsZpk, freqzZpk, sos2zpk } from './systems/zpk-responses.js';
export type { FindfreqsKind } from './systems/zpk-responses.js';
export {
  invres,
  invresz,
  normalizeTransferFunction,
  uniqueRoots,
} from './systems/partial-fractions.js';
export type {
  InvresResult,
  NormalizedTransferFunction,
  RootGroupOptions,
  RootReduction,
  UniqueRootsResult,
} from './systems/partial-fractions.js';
export { zp2ss } from './systems/zp2ss.js';
export { cascade, ctf, ctf2zp, ctffilt, sos2ctf, zp2ctf } from './systems/ctf.js';
export type {
  CascadeOptions,
  CtfInput,
  CtfOptions,
  CtfScale,
  CtfSections,
  CtffiltOptions,
  CtffiltStateResult,
  ScaledCtfSections,
  Zp2CtfOptions,
} from './systems/ctf.js';
export { zerophase } from './systems/zerophase.js';
export type { ZerophaseResult } from './systems/zerophase.js';
export { correlate2d, correlationLags, orderFilter, sepfir2d } from './correlation/correlate-2d.js';
export type { Correlate2dBoundary, Correlate2dOptions } from './correlation/correlate-2d.js';
export { hilbert2 } from './transforms/hilbert-2d.js';
export type { Hilbert2Options } from './transforms/hilbert-2d.js';
export {
  checkCOLA,
  checkNOLA,
  KaiserBesselWindow,
  maxLenSeq,
} from './windows-waveforms/overlap-mls.js';
export type {
  MaxLenSeqOptions,
  MaxLenSeqResult,
  OverlapWindow,
} from './windows-waveforms/overlap-mls.js';
export { WaveletFilterCoefficients } from './wavelets/wavelet-filter-coefficients.js';
export type {
  WaveletFamily,
  WaveletFilterType,
  WaveletSpec,
} from './wavelets/wavelet-filter-coefficients.js';
// Transform matrices, chirp spirals, wavelet packets and the cepstrogram (#1620)
export {
  FourierDCTMatrix,
  FourierDSTMatrix,
  DiscreteHadamardTransform,
  type HadamardTransformOptions,
  type TrigTransformType,
} from './transforms/orthogonal-matrices.js';
export {
  DiscreteChirpZTransform,
  type ChirpSpiralOptions,
  type SpiralNumber,
} from './transforms/chirp-spiral.js';
export {
  DiscreteWaveletPacketTransform,
  InverseWaveletPacketTransform,
  type WaveletPacketNode,
  type WaveletPacketTransform,
} from './wavelets/wavelet-packets.js';
export {
  Cepstrogram,
  type CepstrogramPlotOptions,
  type CepstrogramResult,
} from './spectral/cepstrogram.js';
