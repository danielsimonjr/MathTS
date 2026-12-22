/**
 * Image processing domain barrel (`@danielsimonjr/mathts-functions`):
 * N-D spatial filtering, Gaussian/box/rank/nonlinear/anisotropic filters,
 * kernel & 2-D FIR filter design, deconvolution, contrast/histogram enhancement,
 * tone mapping, dehazing, noise injection, binary component filtering, and
 * Wolfram/Mathcad image utilities.
 *
 * @packageDocumentation
 */

// Core types, boundary handling, FFT/PSF/OTF, integral images, geometry
export type {
  BoundaryMode,
  CanonicalBoundaryMode,
  ComplexImage2D,
  ComplexNDImage,
  FlatND,
  Image2D,
  Image3D,
  ImageDtype,
  NDImage,
} from './img-core/types.js';
export { padarray } from './img-core/boundary.js';
export type { PadDirection, PadValue } from './img-core/boundary.js';
export { otf2psf, psf2otf } from './img-core/fft-nd.js';
export {
  integralBoxFilter,
  integralBoxFilter3,
  integralImage,
  integralImage3,
} from './img-core/integral.js';
export type { IntegralBoxFilterOptions, IntegralImageOrientation } from './img-core/integral.js';
export { centerOfMass, convmtx2 } from './img-core/geometry-matrix.js';

// Spatial filtering, Gaussian, box/uniform, derivatives & vesselness
export {
  convolveND,
  correlateND,
  imfilter,
  ndConvolve,
  ndCorrelate,
} from './img-spatial/nd-convolve.js';
export type { ImfilterOptions, NDFilterOptions } from './img-spatial/nd-convolve.js';
export {
  gaussianFilter,
  gaussianFilter1d,
  imgaussfilt,
  imgaussfilt3,
} from './img-spatial/gaussian.js';
export type {
  GaussianFilter1dOptions,
  GaussianFilterOptions,
  ImgaussfiltOptions,
} from './img-spatial/gaussian.js';
export { imboxfilt, imboxfilt3, uniformFilter } from './img-spatial/box-uniform.js';
export type { ImboxfiltOptions, UniformFilterOptions } from './img-spatial/box-uniform.js';
export { fibermetric, maxhessiannorm, sobel } from './img-spatial/derivatives.js';
export type {
  FibermetricOptions,
  MaxHessianNormOptions,
  SobelOptions,
} from './img-spatial/derivatives.js';

// Rank, order-statistic, local neighborhood, edge-preserving & anisotropic filters
export { maximumFilter, minimumFilter } from './img-rank/minmax.js';
export type { RankExtremumOptions } from './img-rank/minmax.js';
export { medfilt2, medfilt3, medianFilter, modefilt, ordfilt2 } from './img-rank/median-order.js';
export type {
  MatlabPadOption,
  MedianFilterOptions,
  ModefiltOptions,
  Ordfilt2Options,
} from './img-rank/median-order.js';
export {
  entropyfilt,
  nlfilter,
  rangefilt,
  roifilt2,
  stdfilt,
  wiener2,
} from './img-rank/local-stats.js';
export { imbilatfilt, imguidedfilter, imnlmfilt } from './img-rank/edge-preserving.js';
export type {
  ImbilatfiltOptions,
  ImguidedfilterOptions,
  ImnlmfiltOptions,
} from './img-rank/edge-preserving.js';
export { imdiffuseest, imdiffusefilt } from './img-rank/anisotropic.js';
export type {
  ConductionMethod,
  DiffusionConnectivity,
  ImdiffuseestOptions,
  ImdiffuseestResult,
  ImdiffusefiltOptions,
} from './img-rank/anisotropic.js';

// Kernel builders, Gabor filters & 2-D FIR filter design
export { fspecial, fspecial3 } from './img-kernels/fspecial.js';
export type { Fspecial3Type, FspecialType } from './img-kernels/fspecial.js';
export { gabor, imgaborfilt } from './img-kernels/gabor.js';
export type { GaborFilter, GaborOptions, ImgaborfiltResult } from './img-kernels/gabor.js';
export { freqz2, fsamp2, ftrans2, fwind1, fwind2 } from './img-kernels/freq-design.js';
export type { Freqz2Result } from './img-kernels/freq-design.js';

// Deconvolution & restoration
export { edgetaper } from './img-deconv/edgetaper.js';
export { deconvreg, deconvwnr } from './img-deconv/wiener-reg.js';
export type { DeconvregOptions, DeconvregResult } from './img-deconv/wiener-reg.js';
export { deconvblind, deconvlucy } from './img-deconv/lucy-blind.js';
export type { DeconvLucyOptions, DeconvblindResult } from './img-deconv/lucy-blind.js';

// Image arithmetic, contrast, histograms, tone mapping, dehazing, noise, burst, binary props
export {
  imabsdiff,
  imadd,
  imapplymatrix,
  imcomplement,
  imdivide,
  imlincomb,
  immultiply,
  imsubtract,
  intlut,
} from './img-enhance/arithmetic.js';
export type { ImageArithmeticOptions, LinearCombTerm } from './img-enhance/arithmetic.js';
export {
  decorrstretch,
  imadjust,
  imadjustn,
  imflatfield,
  imsharpen,
  stretchlim,
} from './img-enhance/contrast.js';
export type {
  DecorrstretchOptions,
  ImflatfieldOptions,
  ImsharpenOptions,
} from './img-enhance/contrast.js';
export { adapthisteq, histeq, imhistmatch, imhistmatchn } from './img-enhance/histogram.js';
export type { AdapthisteqOptions, ClaheDistribution } from './img-enhance/histogram.js';
export {
  imlocalbrighten,
  imreducehaze,
  localcontrast,
  locallapfilt,
  localtonemap,
} from './img-enhance/tone-dehaze.js';
export type {
  ImlocalbrightenOptions,
  ImreducehazeOptions,
  LocallapfiltOptions,
  LocaltonemapOptions,
} from './img-enhance/tone-dehaze.js';
export { addnoise, burstinterpolant, imnoise } from './img-enhance/noise-burst.js';
export type {
  AddnoiseOptions,
  AddnoiseType,
  BurstTransform,
  BurstinterpolantOptions,
  ImnoiseOptions,
  ImnoiseType,
} from './img-enhance/noise-burst.js';
export { bwareafilt, bwpropfilt } from './img-enhance/binary-props.js';
export type {
  BwareafiltOptions,
  BwpropfiltOptions,
  Connectivity2D,
  KeepMode,
  RegionProperty,
} from './img-enhance/binary-props.js';

// Wolfram Language image utilities
export {
  alphaChannel,
  binarize,
  edgeDetect,
  imageAdjust,
  imagePeriodogram,
  imageRotate,
  threshold,
} from './img-wolfram/wolfram-image.js';
export type {
  BinarizeMethod,
  EdgeDetectMethod,
  EdgeDetectOptions,
  ImagePeriodogramOptions,
  ImageRotateOptions,
  RotateResampling,
  ThresholdMethod,
  ThresholdOptions,
} from './img-wolfram/wolfram-image.js';
