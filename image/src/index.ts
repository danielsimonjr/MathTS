/**
 * Image processing for MathTS (`@danielsimonjr/mathts-image`)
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

// SciPy ndimage, Mathcad and Wolfram image functions, part 2 (#1672)
export { genericFilter } from './img-ndimage/generic-rank.js';
export type { VectorizedFilterOptions } from './img-ndimage/generic-rank.js';
export { blackTophat } from './img-ndimage/grey-tophat.js';
export type { TophatOptions } from './img-ndimage/grey-tophat.js';
export { labeledExtrema, labeledHistogram } from './img-ndimage/labeled-reductions.js';
export type { LabeledExtrema } from './img-ndimage/labeled-reductions.js';
export { convolve1d, correlate1d, genericFilter1d } from './img-ndimage/line-filters.js';
export type { LineFilterFunction, LineFilterOptions } from './img-ndimage/line-filters.js';
export {
  gaussianGradientMagnitude,
  gaussianLaplace,
  genericGradientMagnitude,
  genericLaplace,
} from './img-ndimage/nd-derivatives.js';
export type {
  AxisDerivative,
  GaussianDerivativeOptions,
  NdDerivativeOptions,
  PrewittOptions,
} from './img-ndimage/nd-derivatives.js';
export { hlsToRgb, hsvToRgb } from './img-mathcad/color-spaces.js';
export type { YcbcrOptions } from './img-mathcad/color-spaces.js';
export {
  blend,
  centsmooth,
  cnvxhull,
  equalize,
  funcdeconv,
  funconv,
  funmap,
  getnoise,
  hist2d,
} from './img-mathcad/matrix-image-ops.js';
export type {
  BlendOptions,
  GetnoiseOptions,
  Hist2dResult,
  ImageKernelFunction,
  MatconvOptions,
} from './img-mathcad/matrix-image-ops.js';
export { canny, colgrad, compgrad, freichen } from './img-mathcad/template-gradients.js';
export type {
  CannyOptions,
  PixelGradientOptions,
  TemplateGradientOptions,
} from './img-mathcad/template-gradients.js';
export { chanVeseBinarize, findThreshold } from './img-regions/binarize-methods.js';
export type { ChanVeseOptions, FindThresholdMethod } from './img-regions/binarize-methods.js';
export {
  imageForestingComponents,
  imageMesh,
  imageSegmentationComponents,
  imageSegmentationFilter,
} from './img-regions/segmentation-components.js';
export type {
  ImageMeshOptions,
  ImageMeshResult,
  ImageSegmentationOptions,
} from './img-regions/segmentation-components.js';
export { bwpropfilt3, bwvolumefilt } from './img-regions/volume-filters.js';
export type {
  Bwpropfilt3Options,
  VolumeFilterOptions,
  VolumeRegionProperty,
} from './img-regions/volume-filters.js';
export {
  bottomHatTransform,
  closing,
  dilation,
  erosion,
  fillingTransform,
  hitMissTransform,
} from './img-regions/wolfram-morphology.js';
export type {
  CornerNeighborsOptions,
  MorphologicalRule,
  MorphologicalRuleName,
  StructuringKernel,
} from './img-regions/wolfram-morphology.js';
export { imageEffect } from './img-objects/image-effects.js';
export type { ImageEffectName, ImageEffectOptions } from './img-objects/image-effects.js';
export {
  borderDimensions,
  imageAssemble,
  imageCompose,
  imageCrop,
  imagePad,
  imagePartition,
  imageReflect,
  imageResize,
} from './img-objects/image-frames.js';
export type {
  BorderWidths,
  ImageAssembleOptions,
  ImageComposeOptions,
  ImagePadding,
  ImageResizeOptions,
  RemoveBackgroundOptions,
  ImageResizeMethod,
  TakeRange,
} from './img-objects/image-frames.js';
export { imageDistance, imageMeasurements } from './img-objects/image-measures.js';
export type { ImageDistanceFunction, ImageMeasurements } from './img-objects/image-measures.js';
export {
  arrayComponents,
  colorRules,
  darker,
  image,
  imageAdd,
  imageApply,
  imageApplyIndexed,
  imageClip,
  imageMultiply,
  imageScan,
  imageSubtract,
} from './img-objects/image-values.js';
export type {
  ArrayElement,
  ColorRule,
  ComponentArray,
  ImageObject,
  ImageStorageType,
  ImageValueOptions,
  PixelData,
  PixelPosition,
  RandomImageDistribution,
  RandomImageOptions,
} from './img-objects/image-values.js';
export {
  imageForwardTransformation,
  imagePerspectiveTransformation,
} from './img-objects/image-warps.js';
export type {
  ForwardTransformationOptions,
  ImageTransformationOptions,
  PositionMap,
} from './img-objects/image-warps.js';
export {
  commonestFilter,
  harmonicMeanFilter,
  imageFilter,
} from './img-objects/neighborhood-stats.js';
export type { FilterableData, ImageFilterOptions } from './img-objects/neighborhood-stats.js';
export {
  blur,
  brightnessEqualize,
  curvatureFlowFilter,
  fourierDCTFilter,
  gaborFilter,
  gradientOrientationFilter,
  histogramTransform,
  imageDeconvolve,
} from './img-objects/wolfram-filters.js';
export type {
  BlurOptions,
  BrightnessEqualizeOptions,
  ImageDeconvolveOptions,
  NonlocalMeansOptions,
} from './img-objects/wolfram-filters.js';
export { barcodeRecognize } from './img-features/barcode-recognize.js';
export type {
  BarcodeFormat,
  BarcodeRecognizeOptions,
  BarcodeResult,
} from './img-features/barcode-recognize.js';
export { imageCorners, imageKeypoints, imageLines } from './img-features/feature-detect.js';
export type {
  ImageCornersOptions,
  ImageKeypoint,
  ImageKeypointsOptions,
  ImageLine,
  ImageLinesOptions,
  MaskingOptions,
} from './img-features/feature-detect.js';
export { imageAlign, imageCorrespondingPoints, imageStitch } from './img-features/feature-match.js';
export type {
  AlignmentModel,
  CorrespondingPointsOptions,
  ImageAlignOptions,
} from './img-features/feature-match.js';
export { imageDisplacements, imageFeatureTrack } from './img-features/optical-flow.js';
export type {
  ImageDisplacementsOptions,
  ImageFeatureTrackOptions,
} from './img-features/optical-flow.js';
export type { RasterImage } from './img-objects/raster.js';

// SciPy ndimage, Mathcad and Wolfram image functions, part 3 (#1673)
export {
  percentileFilter,
  quantfilt,
  rankFilter,
  vectorizedFilter,
} from './img-ndimage/generic-rank.js';
// Mathcad `wiener2d` is the filter that MATLAB calls `wiener2`.
export { wiener2 as wiener2d } from './img-rank/local-stats.js';
export { iterateStructure, whiteTophat } from './img-ndimage/grey-tophat.js';
export {
  labeledMaximum,
  labeledMaximumPosition,
  labeledMean,
  labeledMedian,
  labeledMinimum,
  labeledMinimumPosition,
  labeledStandardDeviation,
  labeledSum,
  labeledVariance,
} from './img-ndimage/labeled-reductions.js';
export { maximumFilter1d, minimumFilter1d, uniformFilter1d } from './img-ndimage/line-filters.js';
export { ndLaplace, prewitt } from './img-ndimage/nd-derivatives.js';
export {
  rgbToHls,
  rgbToHsv,
  rgbToYcbcr,
  rgbToYiq,
  ycbcrToRgb,
  yiqToRgb,
} from './img-mathcad/color-spaces.js';
export {
  imhist,
  imhist2,
  invertimage,
  levelmap,
  mask,
  matconv,
  matdeconv,
  replaceGray,
  subcolor,
} from './img-mathcad/matrix-image-ops.js';
export {
  kirsch,
  roberts,
  robinson3,
  robinson5,
  rowgrad,
} from './img-mathcad/template-gradients.js';
export {
  localAdaptiveBinarize,
  morphologicalBinarize,
  regionBinarize,
} from './img-regions/binarize-methods.js';
export {
  inverseDistanceTransform,
  morphologicalBranchPoints,
  morphologicalComponents,
  morphologicalEulerNumber,
  morphologicalPerimeter,
  pruning,
  selectComponents,
  skeletonTransform,
  thinning,
} from './img-regions/skeleton-components.js';
export type {
  ComponentProperties,
  ComponentRankKey,
  MorphologicalComponentsOptions,
} from './img-regions/skeleton-components.js';
export {
  morphologicalTransform,
  opening,
  topHatTransform,
} from './img-regions/wolfram-morphology.js';
export {
  imageTake,
  imageTrim,
  removeAlphaChannel,
  removeBackground,
  setAlphaChannel,
  thumbnail,
} from './img-objects/image-frames.js';
export {
  imageType,
  imageValue,
  imageValuePositions,
  lighter,
  pixelValue,
  pixelValuePositions,
  randomImage,
  replaceImageValue,
  replacePixelValue,
} from './img-objects/image-values.js';
export { imageTransformation } from './img-objects/image-warps.js';
export { inpaint } from './img-objects/inpainting.js';
export type { InpaintMethod, InpaintOptions } from './img-objects/inpainting.js';
export { rangeFilter, standardDeviationFilter } from './img-objects/neighborhood-stats.js';
export {
  laplacianGaussianFilter,
  nonlocalMeansFilter,
  peronaMalikFilter,
  sharpen,
} from './img-objects/wolfram-filters.js';
// Issue #1674 — interpolating geometric transforms (scipy.ndimage, MATLAB, Mathcad)
export {
  geometricTransform,
  mapCoordinates,
  ndAffineTransform,
  ndRotate,
  ndShift,
  ndZoom,
  splineFilter,
  splineFilter1d,
} from './img-geom/nd-transforms.js';
export type {
  NDAffineOptions,
  NDInterpolationOptions,
  NDRotateOptions,
  NDTransformOptions,
  NDZoomOptions,
  SplineFilterOptions,
} from './img-geom/nd-transforms.js';
export type { InterpolationMode } from './img-geom/spline-core.js';
export { impyramid, imresize, imresize3 } from './img-geom/resize.js';
export type { ResizeMethod, ResizeOptions } from './img-geom/resize.js';
export { imcrop, imcrop3, imrotate, imrotate3, imtranslate } from './img-geom/im-transforms.js';
export type {
  Imrotate3Options,
  ImtranslateOptions,
  RotateBoundingBox,
} from './img-geom/im-transforms.js';

// Issue #1674 — binary and greyscale morphology
export { conndef, generateBinaryStructure, offsetstrel, strel } from './img-morph/structuring.js';
export type { ImageConnectivity, StrelShape, StructuringElement } from './img-morph/structuring.js';
export type { StrelInput } from './img-morph/neighborhood.js';
export {
  binaryClosing,
  binaryDilation,
  binaryErosion,
  binaryFillHoles,
  binaryHitOrMiss,
  binaryOpening,
  binaryPropagation,
} from './img-morph/nd-binary.js';
export type {
  NDBinaryMorphOptions,
  NDBinaryOptions,
  NDHitOrMissOptions,
  NDPropagationOptions,
} from './img-morph/nd-binary.js';
export {
  greyClosing,
  greyDilation,
  greyErosion,
  greyOpening,
  morphologicalGradient,
  morphologicalLaplace,
} from './img-morph/nd-grey.js';
export type { GreyMorphOptions } from './img-morph/nd-grey.js';
export {
  bwhitmiss,
  imbothat,
  imclose,
  imdilate,
  imerode,
  imopen,
  imtophat,
} from './img-morph/strel-morph.js';
export {
  imclearborder,
  imextendedmax,
  imextendedmin,
  imfill,
  imhmax,
  imhmin,
  imimposemin,
  imkeepborder,
  imreconstruct,
  imregionalmax,
  imregionalmin,
} from './img-morph/reconstruction.js';
export type { BorderOptions, ImageBorder } from './img-morph/reconstruction.js';
export { bwmorph } from './img-morph/bwmorph.js';
export type { BwmorphOperation } from './img-morph/bwmorph.js';
export { applylut, bwlookup, makelut } from './img-morph/lut.js';
export { bwpack, bwperim, bwulterode, bwunpack } from './img-morph/binary-tools.js';
export type { BwdistMethod } from './img-morph/binary-tools.js';
export { bwmorph3, bwskel } from './img-morph/thinning-3d.js';
export type { Bwmorph3Operation, BwskelOptions } from './img-morph/thinning-3d.js';

// Issue #1674 — labels, distances and watershed
export {
  findObjects,
  labeledComprehension,
  ndLabel,
  sumLabels,
  valueIndices,
} from './img-label/labeling.js';
export type { LabelResult, ValueIndicesOptions } from './img-label/labeling.js';
export {
  distanceTransformBf,
  distanceTransformCdt,
  distanceTransformEdt,
} from './img-label/distance-maps.js';
export type {
  DistanceBfMetric,
  DistanceBfOptions,
  DistanceCdtOptions,
  DistanceEdtOptions,
  DistanceTransformResult,
} from './img-label/distance-maps.js';
export { watershedIft } from './img-label/watershed.js';

// Issue #1674 — image transforms
export { dct2, dctmtx, idct2 } from './img-transform/dct2d.js';
export {
  fourierEllipsoid,
  fourierGaussian,
  fourierShift,
  fourierUniform,
} from './img-transform/fourier-filters.js';
export type { FourierFilterOptions } from './img-transform/fourier-filters.js';
export { hough, houghlines, houghpeaks } from './img-transform/hough-lines.js';
export type {
  HoughLine,
  HoughLinesOptions,
  HoughOptions,
  HoughPeaksOptions,
  HoughResult,
} from './img-transform/hough-lines.js';
export { iradon, radon } from './img-transform/radon-projection.js';
export type {
  IradonFilter,
  IradonInterpolation,
  IradonOptions,
  RadonResult,
} from './img-transform/radon-projection.js';
export { fan2para, fanbeam, ifanbeam, para2fan } from './img-transform/fan-beam.js';
export type {
  Fan2paraOptions,
  FanGeometryOptions,
  FanProjections,
  FanSensorGeometry,
  FanbeamOptions,
  IfanbeamOptions,
  Para2fanOptions,
  ParallelProjections,
} from './img-transform/fan-beam.js';
export { iwave2d, wave2d, wavescale } from './img-transform/wavelet-2d.js';
export type { Wave2dOptions } from './img-transform/wavelet-2d.js';

// Issue #1675 — Mathcad image processing
export {
  grayClose,
  grayDilate,
  grayErode,
  grayOpen,
  imageClose,
  imageDilate,
  imageErode,
  imageOpen,
  imageSkeleton,
  imageThin,
} from './img-mathimage/plane-morphology.js';
export type { ElementOriginOptions, ImageMorphOptions } from './img-mathimage/plane-morphology.js';
export {
  extractColorPlane,
  grayToRgb,
  horzflip,
  imageBinarize,
  imageScale,
  imageThreshold,
  imageTranslate,
  putregion,
  rgbToGray,
  vertflip,
} from './img-mathimage/plane-edit.js';
export type {
  ColorPlanes,
  GrayToRgbOptions,
  ImageThresholdOptions,
} from './img-mathimage/plane-edit.js';
export {
  SHAPE_FEATURE_COLUMNS,
  concomp,
  distform,
  momentInvariant,
  regGrow,
  shapeFeatures,
} from './img-mathimage/plane-regions.js';

export {
  currentImage,
  imageContents,
  imageCases,
  imageIdentify,
  imageSynthesize,
} from './img-objects/providers.js';
export type { ImageProviders, ImagePrediction, ImageDetection } from './img-objects/providers.js';
