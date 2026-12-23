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
  SincOptions,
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
export { icwt } from './wavelets/inverse-cwt.js';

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
export type { WaveletFilterType } from './wavelets/wavelet-filter-coefficients.js';
export type { WaveletFamily, WaveletSpec } from './wavelets/biorthogonal-filters.js';

// Spectral estimation, linear prediction and signal measurements, part 1 (#1698).
export { edr, findsignal } from './correlation/edit-distance.js';
export type {
  EdrOptions,
  EdrResult,
  FindsignalOptions,
  FindsignalResult,
  SampleMetric,
} from './correlation/edit-distance.js';
export { alignsignals, finddelay } from './correlation/signal-alignment.js';
export type { AlignsignalsOptions, AlignsignalsResult } from './correlation/signal-alignment.js';
export {
  arburg,
  arcov,
  armcov,
  pburg,
  pcov,
  pmcov,
  pyulear,
} from './linear-prediction/ar-estimators.js';
export type { ArSpectrumOptions } from './linear-prediction/ar-estimators.js';
export { aryule, levinson, lpc, rlevinson, schurrc } from './linear-prediction/levinson-durbin.js';
export type {
  ArModel,
  LpcResult,
  RlevinsonResult,
  SchurRecursionResult,
} from './linear-prediction/levinson-durbin.js';
export { invfreqs, invfreqz, prony, stmcb } from './linear-prediction/rational-fit.js';
export type {
  InvfreqOptions,
  RationalFilter,
  StmcbOptions,
} from './linear-prediction/rational-fit.js';
export {
  ac2poly,
  ac2rc,
  is2rc,
  lar2rc,
  lsf2poly,
  poly2ac,
  poly2lsf,
  poly2rc,
  rc2ac,
  rc2is,
  rc2lar,
  rc2poly,
} from './linear-prediction/reflection-conversions.js';
export type { ReflectionResult } from './linear-prediction/reflection-conversions.js';
export { peig, pmusic, rooteig, rootmusic } from './linear-prediction/subspace-spectra.js';
export type {
  PseudospectrumOptions,
  PseudospectrumResult,
  RootSubspaceResult,
  SubspaceOptions,
} from './linear-prediction/subspace-spectra.js';
export { cusum, findchangepts, seqperiod } from './measurements/change-detection.js';
export type {
  CusumOptions,
  CusumResult,
  FindchangeptsOptions,
  FindchangeptsResult,
  SeqperiodResult,
} from './measurements/change-detection.js';
export { db, db2pow, enbw, peak2rms, pow2db, rssq } from './measurements/decibels.js';
export type { LevelOptions } from './measurements/decibels.js';
export { bandpassEnvelope, envelope } from './measurements/envelopes.js';
export type {
  BandpassEnvelopeOptions,
  BandpassEnvelopeResult,
  EnvelopeOptions,
  EnvelopeResult,
} from './measurements/envelopes.js';
export { sfdr, sinad, snr, thd, toi } from './measurements/harmonic-distortion.js';
export type {
  HarmonicOptions,
  SfdrOptions,
  SfdrResult,
  SinadResult,
  SnrResult,
  ThdResult,
  ToiResult,
  ToneOptions,
} from './measurements/harmonic-distortion.js';
export { bandpower, meanfreq, medfreq, obw, powerbw } from './measurements/power-bands.js';
export type {
  BandFrequencyResult,
  BandOptions,
  PowerBandwidthResult,
  ObwOptions,
  PowerbwOptions,
  SignalOrSpectrum,
  SpectrumObject,
} from './measurements/power-bands.js';
export {
  dutycycle,
  falltime,
  midcross,
  overshoot,
  pulseperiod,
  pulsesep,
  pulsewidth,
  risetime,
  settlingtime,
  slewrate,
} from './measurements/pulse-metrics.js';
export type {
  AberrationOptions,
  AberrationResult,
  MidcrossOptions,
  MidcrossResult,
  PulseResult,
  PulseTrainOptions,
  SettlingOptions,
  SettlingResult,
  SlewrateResult,
  TransitionOptions,
  TransitionTimeResult,
} from './measurements/pulse-metrics.js';
export {
  instbw,
  instfreq,
  spectralCrest,
  spectralEntropy,
  spectralFlatness,
  spectralKurtosis,
  spectralSkewness,
} from './measurements/spectral-shape.js';
export type {
  InstbwOptions,
  InstbwResult,
  InstfreqOptions,
  InstfreqResult,
  SpectralCrestResult,
  SpectralFlatnessResult,
  SpectralKurtosisResult,
  SpectralShapeOptions,
  SpectralSkewnessResult,
  TimeFrequencyDistribution,
} from './measurements/spectral-shape.js';
export { statelevels } from './measurements/state-levels.js';
export type {
  PulseOptions,
  StateLevelOptions,
  StateLevelResult,
} from './measurements/state-levels.js';
export type {
  AveragedSpectrumOptions,
  SegmentDetrend,
  SpectralScaling,
  SpectralWindow,
} from './spectral/averaged-spectrum.js';
export { pmtm } from './spectral/multitaper.js';
export type { PmtmOptions } from './spectral/multitaper.js';
export { poctave } from './spectral/octave-bands.js';
export type { PoctaveOptions, PoctaveResult } from './spectral/octave-bands.js';
export { peakProminences } from './spectral/peak-analysis.js';
export type {
  FindPeaksResult,
  PeakLimit,
  PeakProminencesResult,
  PeakProperties,
} from './spectral/peak-analysis.js';
export { plomb } from './spectral/plomb.js';
export type { PlombOptions, PlombResult } from './spectral/plomb.js';
export { cpsd, pwelch, tfestimate, welch } from './spectral/welch-estimates.js';
export type {
  CrossSpectrumResult,
  PowerSpectrumResult,
  TfestimateOptions,
  TfestimateResult,
} from './spectral/welch-estimates.js';
export type { DecimateOptions } from './signal-filter-extra.js';

// Spectral estimation, wavelets and signal measurements, part 2 (#1699).
export { burg } from './linear-prediction/ar-estimators.js';
export { yulew } from './linear-prediction/levinson-durbin.js';
export { music } from './linear-prediction/subspace-spectra.js';
export { zerocrossrate } from './measurements/change-detection.js';
export type { ZerocrossrateOptions, ZerocrossrateResult } from './measurements/change-detection.js';
export { vectorstrength } from './measurements/decibels.js';
export type { VectorStrengthResult } from './measurements/decibels.js';
export { undershoot } from './measurements/pulse-metrics.js';
export { InverseSpectrogram } from './spectral/inverse-spectrogram.js';
export type { InverseSpectrogramOptions } from './spectral/inverse-spectrogram.js';
export { freqoctspace } from './spectral/octave-bands.js';
export type { FreqoctspaceOptions, OctaveBands } from './spectral/octave-bands.js';
export {
  argrelextrema,
  argrelmax,
  argrelmin,
  findPeaksCwt,
  refinepeaks,
} from './spectral/peak-analysis.js';
export type {
  ArgrelOptions,
  FindPeaksCwtOptions,
  RefinepeaksOptions,
  RefinepeaksResult,
} from './spectral/peak-analysis.js';
export { closestStftDualWindow, ShortTimeFFT } from './spectral/short-time-fft.js';
export type {
  ClosestDualWindowResult,
  FftMode,
  ShortTimeFFTOptions,
  ShortTimeScaling,
  StftRangeOptions,
} from './spectral/short-time-fft.js';
export { PeriodogramArray } from './spectral/welch-estimates.js';
export type { PartitionWindow } from './spectral/welch-estimates.js';
export { WaveletPhi, WaveletPsi } from './wavelets/scaling-and-wavelet-functions.js';
export type { WaveletFunctionOptions } from './wavelets/scaling-and-wavelet-functions.js';
export {
  DiscreteWaveletPacketTransform,
  DiscreteWaveletTransform,
  InverseWaveletTransform,
  LiftingWaveletTransform,
  StationaryWaveletPacketTransform,
  StationaryWaveletTransform,
} from './wavelets/wavelet-data.js';
export type {
  WaveletCoefficients,
  WaveletData,
  WaveletIndex,
  WaveletTransformKind,
} from './wavelets/wavelet-data.js';
export {
  BattleLemarieWavelet,
  BiorthogonalSplineWavelet,
  CDFWavelet,
  CoifletWavelet,
  DGaussianWavelet,
  GaborWavelet,
  MexicanHatWavelet,
  MeyerWavelet,
  MorletWavelet,
  PaulWavelet,
  ReverseBiorthogonalSplineWavelet,
  ShannonWavelet,
  SymletWavelet,
} from './wavelets/wavelet-families.js';
export type {
  ContinuousWaveletFamily,
  DiscreteWaveletFamily,
  Wavelet,
} from './wavelets/wavelet-families.js';
export {
  WaveletBestBasis,
  WaveletMapIndexed,
  WaveletThreshold,
} from './wavelets/wavelet-shrinkage.js';
// Transform matrices, chirp spirals and the cepstrogram (#1620)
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
  Cepstrogram,
  type CepstrogramPlotOptions,
  type CepstrogramResult,
} from './spectral/cepstrogram.js';
export type {
  BestBasisCost,
  ThresholdFunction,
  ThresholdRule,
  WaveletThresholdSpec,
} from './wavelets/wavelet-shrinkage.js';
// Multirate, vibration, time-scale and filter-design functions (#1701)
export {
  allpassbpc2bpc,
  allpasslp2bp,
  allpasslp2bpc,
  allpasslp2bs,
  allpasslp2bsc,
  allpasslp2hp,
  allpasslp2lp,
  allpasslp2mb,
  allpasslp2mbc,
  allpasslp2xc,
  allpasslp2xn,
  allpassrateup,
  allpassshift,
  allpassshiftc,
  type AllpassMapping,
  type MappingBand,
} from './frequency-transforms/allpass-mappings.js';
export {
  allpass2wdf,
  ca2tf,
  cl2tf,
  type CoupledAllpass,
  type CoupledLattice,
  type CoupledPhase,
  type CoupledTransfer,
} from './frequency-transforms/coupled-allpass.js';
export {
  iirbpc2bpc,
  iirftransf,
  iirlp2bp,
  iirlp2bpc,
  iirlp2bs,
  iirlp2bsc,
  iirlp2hp,
  iirlp2lp,
  type TransformedFilter,
} from './frequency-transforms/iir-transforms.js';
export { euclidfactors, type EuclidFactors } from './multirate/euclidfactors.js';
export {
  fillgaps,
  interpolateSignal,
  type FillgapsOptions,
  type InterpolateSignalOptions,
} from './multirate/interpolate-signal.js';
export { iscola, type IscolaResult } from './multirate/overlap-condition.js';
export { downsample, upfirdn, type UpfirdnMode, type UpfirdnOptions } from './multirate/upfirdn.js';
export {
  firceqrip,
  firlp2hp,
  firlp2lp,
  ifir,
  type FirceqripOptions,
  type InterpolatedFir,
} from './equiripple/ceqrip-ifir.js';
export {
  fircband,
  firgr,
  type EquirippleFir,
  type FirgrOptions,
  type FirOrder,
} from './equiripple/firgr.js';
export { firminphase } from './equiripple/minimum-phase-factor.js';
export {
  fireqint,
  firhalfband,
  firnyquist,
  firpr2chfb,
  type FireqintOptions,
  type FirhalfbandOptions,
  type FirnyquistOptions,
  type TwoChannelBank,
} from './equiripple/nyquist-fir.js';
export {
  designHalfbandIIR,
  iirlinphase,
  type HalfbandIir,
  type HalfbandIirOptions,
} from './filter-responses/halfband-iir.js';
export {
  designFracDelayFIR,
  designHalfbandFIR,
  designMultirateFIR,
  type FracDelayFilter,
  type FracDelayOptions,
  type HalfbandFirOptions,
  type MultirateFirOptions,
} from './filter-responses/multirate-fir.js';
export {
  designBandpassFIR,
  designBandpassIIR,
  designBandstopFIR,
  designBandstopIIR,
  designHighpassFIR,
  designHighpassIIR,
  designLowpassFIR,
  designLowpassIIR,
  designNotchPeakIIR,
  type FirResponseOptions,
  type IirResponseOptions,
  type NotchPeakOptions,
  type ResponseFrequency,
} from './filter-responses/response-designs.js';
export {
  cspline1d,
  cspline1dEval,
  cspline2d,
  gaussSpline,
  type SplineImage,
} from './spline-filters/bspline-coefficients.js';
export {
  firlpnorm,
  iirgrpdelay,
  type FirLpNormOptions,
  type GroupDelayFilter,
  type GroupDelayOptions,
  type LpNormFilter,
  type LpNormOptions,
} from './iir-optimization/lp-norm-designs.js';
export type {
  AnalyticCwt,
  AnalyticCwtOptions,
  AnalyticWavelet,
} from './time-scale/analytic-cwt.js';
export {
  cqt,
  ewt,
  tqwt,
  type CqtOptions,
  type CqtResult,
  type EwtOptions,
  type EwtResult,
  type TqwtOptions,
  type TqwtResult,
} from './time-scale/band-splitting.js';
export {
  wcoherence,
  wsst,
  type WcoherenceOptions,
  type WcoherenceResult,
  type WsstOptions,
  type WsstResult,
} from './time-scale/coherence-synchrosqueezing.js';
export type { OrthogonalFilterPair, OrthogonalWavelet } from './time-scale/fejer-korovkin.js';
export {
  modwpt,
  modwt,
  type ModwptOptions,
  type ModwptResult,
  type ModwtOptions,
} from './time-scale/maximal-overlap.js';
export {
  tfridge,
  type TfridgeOptions,
  type TfridgeResult,
  type TimeFrequencyMatrix,
} from './time-scale/ridge-tracking.js';
export {
  envspectrum,
  tsa,
  type EnvspectrumOptions,
  type EnvspectrumResult,
  type TsaOptions,
  type TsaResult,
} from './vibration/averages-and-envelopes.js';
export { rainflow, type RainflowCycle, type RainflowOptions } from './vibration/cycle-counting.js';
export {
  modalfrf,
  type ModalfrfOptions,
  type ModalfrfResult,
  type SignalChannels,
} from './vibration/modal-frequency-response.js';
export {
  modalfit,
  modalsd,
  type FrequencyResponses,
  type ModalfitOptions,
  type ModalfitResult,
  type ModalsdOptions,
  type StabilizationPole,
} from './vibration/modal-parameters.js';
export {
  orderspectrum,
  ordertrack,
  rpmfreqmap,
  rpmordermap,
  type OrdertrackOptions,
  type OrdertrackResult,
  type RpmFrequencyMap,
  type RpmMapOptions,
  type RpmOrderMap,
  type SpectrumAmplitude,
} from './vibration/order-analysis.js';
export { orderwaveform, type VoldKalmanOptions } from './vibration/order-waveforms.js';
export {
  rpmtrack,
  tachorpm,
  type RpmtrackOptions,
  type TachorpmOptions,
  type TachorpmResult,
} from './vibration/rotation-speed.js';
export {
  ChirpZTransform,
  czt,
  cztPoints,
  type ChirpZOptions,
} from './transforms/chirp-z-objects.js';
// Frequency transformations, least p-th designs, spline filters and shock spectra (#1702)
export {
  iirpowcomp,
  tf2ca,
  tf2cl,
  wdf2allpass,
  type PowerComplement,
} from './frequency-transforms/coupled-allpass.js';
export {
  iirlp2mb,
  iirlp2mbc,
  iirlp2xc,
  iirlp2xn,
  iirrateup,
  iirshift,
  iirshiftc,
} from './frequency-transforms/iir-transforms.js';
export {
  zpkbpc2bpc,
  zpkftransf,
  zpklp2bp,
  zpklp2bpc,
  zpklp2bs,
  zpklp2bsc,
  zpklp2hp,
  zpklp2lp,
  zpklp2mb,
  zpklp2mbc,
  zpklp2xc,
  zpklp2xn,
  zpkrateup,
  zpkshift,
  zpkshiftc,
  type MappedZpk,
  type TransformedZpk,
} from './frequency-transforms/zpk-transforms.js';
export { iirparameq, type ParametricEqOptions } from './filter-responses/parametric-equalizer.js';
export { kaiserwin } from './filter-responses/response-designs.js';
export {
  qspline1d,
  qspline1dEval,
  qspline2d,
  smoothingSplineFilter,
} from './spline-filters/bspline-coefficients.js';
export {
  iirlpnorm,
  iirlpnormc,
  iirls,
  type IirLpNormOptions,
} from './iir-optimization/lp-norm-designs.js';
export { srs, type SrsOptions } from './vibration/shock-response.js';
export { ZoomFFT, zoomFft, type ZoomFFTOptions } from './transforms/chirp-z-objects.js';
export type { ContinuousWaveletTransform } from './wavelets/wavelet-transforms.js';
export type { NotchPeakWidthOptions } from './systems/system-response.js';
