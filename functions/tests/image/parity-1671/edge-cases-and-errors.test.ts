/**
 * Edge-case, non-finite (`NaN` / `±Infinity`), empty-input, and invalid-type
 * (`TypeError` / `RangeError`) contract tests across all image processing exports (#1671).
 */
import { describe, it, expect } from 'vitest';
import {
  padarray,
  psf2otf,
  otf2psf,
  integralImage,
  integralImage3,
  integralBoxFilter,
  integralBoxFilter3,
  centerOfMass,
  convmtx2,
  ndConvolve,
  ndCorrelate,
  imfilter,
  gaussianFilter1d,
  gaussianFilter,
  imgaussfilt,
  imgaussfilt3,
  uniformFilter,
  imboxfilt,
  imboxfilt3,
  sobel,
  maxhessiannorm,
  fibermetric,
  minimumFilter,
  maximumFilter,
  medianFilter,
  medfilt2,
  medfilt3,
  ordfilt2,
  modefilt,
  rangefilt,
  stdfilt,
  entropyfilt,
  nlfilter,
  roifilt2,
  wiener2,
  imbilatfilt,
  imguidedfilter,
  imnlmfilt,
  imdiffuseest,
  imdiffusefilt,
  fspecial,
  fspecial3,
  gabor,
  imgaborfilt,
  freqz2,
  fsamp2,
  ftrans2,
  fwind1,
  fwind2,
  edgetaper,
  deconvwnr,
  deconvreg,
  deconvlucy,
  deconvblind,
  imadd,
  imsubtract,
  immultiply,
  imdivide,
  imabsdiff,
  imcomplement,
  imlincomb,
  imapplymatrix,
  intlut,
  stretchlim,
  imadjust,
  imadjustn,
  decorrstretch,
  imflatfield,
  imsharpen,
  histeq,
  adapthisteq,
  imhistmatch,
  imhistmatchn,
  localcontrast,
  locallapfilt,
  localtonemap,
  imlocalbrighten,
  imreducehaze,
  imnoise,
  addnoise,
  burstinterpolant,
  bwareafilt,
  bwpropfilt,
  binarize,
  threshold,
  edgeDetect,
  imageAdjust,
  imageRotate,
  imagePeriodogram,
  alphaChannel,
} from '../../../src/index.js';

function invoke(fn: Function, ...args: unknown[]): unknown {
  return Reflect.apply(fn, undefined, args);
}

describe('image parity #1671: wrong types throw TypeError, never silent NaN', () => {
  it('rejects non-array image inputs with TypeError', () => {
    const bad = 'not-an-array';
    const badNum = 123;

    expect(() => invoke(padarray, bad, 1)).toThrow(TypeError);
    expect(() => invoke(psf2otf, bad)).toThrow(TypeError);
    expect(() => invoke(otf2psf, bad)).toThrow(TypeError);
    expect(() => invoke(integralImage, bad)).toThrow(TypeError);
    expect(() => invoke(integralImage3, bad)).toThrow(TypeError);
    expect(() => invoke(integralBoxFilter, bad)).toThrow(TypeError);
    expect(() => invoke(integralBoxFilter3, bad)).toThrow(TypeError);
    expect(() => invoke(centerOfMass, bad)).toThrow(TypeError);
    expect(() => invoke(convmtx2, bad, 2, 2)).toThrow(TypeError);
    expect(() => invoke(ndConvolve, bad, [[1]])).toThrow(TypeError);
    expect(() => invoke(ndCorrelate, bad, [[1]])).toThrow(TypeError);
    expect(() => invoke(imfilter, bad, [[1]])).toThrow(TypeError);
    expect(() => invoke(gaussianFilter1d, bad, 1)).toThrow(TypeError);
    expect(() => invoke(gaussianFilter, bad, 1)).toThrow(TypeError);
    expect(() => invoke(imgaussfilt, bad, 1)).toThrow(TypeError);
    expect(() => invoke(imgaussfilt3, bad, 1)).toThrow(TypeError);
    expect(() => invoke(uniformFilter, bad, 3)).toThrow(TypeError);
    expect(() => invoke(imboxfilt, bad, 3)).toThrow(TypeError);
    expect(() => invoke(imboxfilt3, bad, 3)).toThrow(TypeError);
    expect(() => invoke(sobel, bad)).toThrow(TypeError);
    expect(() => invoke(maxhessiannorm, bad)).toThrow(TypeError);
    expect(() => invoke(fibermetric, bad)).toThrow(TypeError);
    expect(() => invoke(minimumFilter, bad, 3)).toThrow(TypeError);
    expect(() => invoke(maximumFilter, bad, 3)).toThrow(TypeError);
    expect(() => invoke(medianFilter, bad, 3)).toThrow(TypeError);
    expect(() => invoke(medfilt2, bad)).toThrow(TypeError);
    expect(() => invoke(medfilt3, bad)).toThrow(TypeError);
    expect(() => invoke(ordfilt2, bad, 1, [[1]])).toThrow(TypeError);
    expect(() => invoke(modefilt, bad)).toThrow(TypeError);
    expect(() => invoke(rangefilt, bad)).toThrow(TypeError);
    expect(() => invoke(stdfilt, bad)).toThrow(TypeError);
    expect(() => invoke(entropyfilt, bad)).toThrow(TypeError);
    expect(() => invoke(nlfilter, bad, [3, 3], () => 0)).toThrow(TypeError);
    expect(() => invoke(roifilt2, [[1]], bad, [[1]])).toThrow(TypeError);
    expect(() => invoke(wiener2, bad)).toThrow(TypeError);
    expect(() => invoke(imbilatfilt, bad)).toThrow(TypeError);
    expect(() => invoke(imguidedfilter, bad)).toThrow(TypeError);
    expect(() => invoke(imnlmfilt, bad)).toThrow(TypeError);
    expect(() => invoke(imdiffuseest, bad)).toThrow(TypeError);
    expect(() => invoke(imdiffusefilt, bad)).toThrow(TypeError);
    expect(() => invoke(fspecial, 'unknown')).toThrow(TypeError);
    expect(() => invoke(fspecial3, 'unknown')).toThrow(TypeError);
    expect(() => invoke(gabor, 'bad', 0)).toThrow(TypeError);
    expect(() => invoke(imgaborfilt, bad, 4, 0)).toThrow(TypeError);
    expect(() => invoke(freqz2, bad)).toThrow(TypeError);
    expect(() => invoke(fsamp2, bad)).toThrow(TypeError);
    expect(() => invoke(ftrans2, bad)).toThrow(TypeError);
    expect(() => invoke(fwind1, bad, [1])).toThrow(TypeError);
    expect(() => invoke(fwind2, bad, [[1]])).toThrow(TypeError);
    expect(() => invoke(edgetaper, bad, [[1]])).toThrow(TypeError);
    expect(() => invoke(deconvwnr, bad, [[1]])).toThrow(TypeError);
    expect(() => invoke(deconvreg, bad, [[1]])).toThrow(TypeError);
    expect(() => invoke(deconvlucy, bad, [[1]])).toThrow(TypeError);
    expect(() => invoke(deconvblind, bad, [[1]])).toThrow(TypeError);
    expect(() => invoke(imlincomb, bad)).toThrow(TypeError);
    expect(() => invoke(imapplymatrix, bad, [[1]])).toThrow(TypeError);
    expect(() => invoke(intlut, bad, [0])).toThrow(TypeError);
    expect(() => invoke(stretchlim, bad)).toThrow(TypeError);
    expect(() => invoke(imadjust, bad)).toThrow(TypeError);
    expect(() => invoke(imadjustn, bad)).toThrow(TypeError);
    expect(() => invoke(decorrstretch, bad)).toThrow(TypeError);
    expect(() => invoke(imflatfield, bad, 1)).toThrow(TypeError);
    expect(() => invoke(imsharpen, bad)).toThrow(TypeError);
    expect(() => invoke(histeq, bad)).toThrow(TypeError);
    expect(() => invoke(adapthisteq, bad)).toThrow(TypeError);
    expect(() => invoke(imhistmatch, bad, [[1]])).toThrow(TypeError);
    expect(() => invoke(imhistmatchn, bad, [[1]])).toThrow(TypeError);
    expect(() => invoke(localcontrast, bad)).toThrow(TypeError);
    expect(() => invoke(locallapfilt, bad, 0.2, 0.5)).toThrow(TypeError);
    expect(() => invoke(localtonemap, bad)).toThrow(TypeError);
    expect(() => invoke(imlocalbrighten, bad)).toThrow(TypeError);
    expect(() => invoke(imreducehaze, bad)).toThrow(TypeError);
    expect(() => invoke(imnoise, bad, 'gaussian')).toThrow(TypeError);
    expect(() => invoke(addnoise, bad)).toThrow(TypeError);
    expect(() => invoke(burstinterpolant, bad)).toThrow(TypeError);
    expect(() => invoke(bwareafilt, bad, 1)).toThrow(TypeError);
    expect(() => invoke(bwpropfilt, bad, 'Area', 1)).toThrow(TypeError);
    expect(() => invoke(binarize, bad)).toThrow(TypeError);
    expect(() => invoke(threshold, bad)).toThrow(TypeError);
    expect(() => invoke(edgeDetect, bad)).toThrow(TypeError);
    expect(() => invoke(imageAdjust, bad)).toThrow(TypeError);
    expect(() => invoke(imageRotate, bad)).toThrow(TypeError);
    expect(() => invoke(imagePeriodogram, bad)).toThrow(TypeError);
    expect(() => invoke(alphaChannel, bad)).toThrow(TypeError);
    expect(() => invoke(imadd, bad, 1)).toThrow(TypeError);
    expect(() => invoke(imsubtract, bad, 1)).toThrow(TypeError);
    expect(() => invoke(immultiply, bad, 1)).toThrow(TypeError);
    expect(() => invoke(imdivide, bad, 1)).toThrow(TypeError);
    expect(() => invoke(imabsdiff, bad, 1)).toThrow(TypeError);
    expect(() => invoke(imcomplement, bad)).toThrow(TypeError);
    expect(() => invoke(padarray, badNum, 1)).toThrow(TypeError);
  });

  it('rejects ragged arrays and invalid domain parameters with clear errors', () => {
    const ragged = [[1, 2], [3]];
    expect(() => ndConvolve(ragged, [[1]])).toThrow(TypeError);
    expect(() => imboxfilt(ragged)).toThrow(TypeError);

    // Invalid parameter ranges
    expect(() => gaussianFilter1d([1, 2, 3], -1)).toThrow(RangeError);
    expect(() => gaussianFilter1d([1, 2, 3], NaN)).toThrow(RangeError);
    expect(() => gaussianFilter1d([1, 2, 3], Infinity)).toThrow(RangeError);
    expect(() =>
      imboxfilt(
        [
          [1, 2],
          [3, 4],
        ],
        2
      )
    ).toThrow(RangeError); // even size
    expect(() => fspecial('laplacian', 2)).toThrow(RangeError);
    expect(() => gabor(1, 0)).toThrow(RangeError); // wavelength < 2
    expect(() => ftrans2([1, 2])).toThrow(RangeError); // even length
    expect(() => imnoise([[0.5]], 'salt & pepper', { density: 2 })).toThrow(RangeError);
    expect(() => bwareafilt([[1]], [5, 2])).toThrow(RangeError);
    expect(() => bwpropfilt([[1]], 'MeanIntensity', 1)).toThrow(TypeError); // missing intensityImage
  });

  it('handles empty inputs and propagates NaN cleanly without hanging', () => {
    expect(gaussianFilter1d([], 1)).toEqual([]);
    expect(uniformFilter([], 3)).toEqual([]);
    expect(minimumFilter([], 3)).toEqual([]);
    expect(maximumFilter([], 3)).toEqual([]);
    expect(medianFilter([], 3)).toEqual([]);
    expect(sobel([])).toEqual([]);
    expect(binarize([])).toEqual([]);
    expect(threshold([])).toEqual([]);
    expect(imageAdjust([])).toEqual([]);
    expect(integralImage([])).toEqual([[0]]);

    // NaN propagation in numeric filters & arithmetic
    expect(imadd(NaN, 1)).toBeNaN();
    expect(imsubtract(1, NaN)).toBeNaN();
    expect(immultiply(NaN, 2)).toBeNaN();
    expect(imdivide(NaN, 2)).toBeNaN();
    expect(imabsdiff(NaN, 2)).toBeNaN();
    expect(imcomplement(NaN)).toBeNaN();

    const withNaN = [
      [1, NaN, 2],
      [3, 4, 5],
      [6, 7, 8],
    ];
    expect((gaussianFilter(withNaN, 1) as number[][])[0]![1]).toBeNaN();
    expect((uniformFilter(withNaN, 3) as number[][])[0]![1]).toBeNaN();
    expect((minimumFilter(withNaN, 3) as number[][])[0]![1]).toBeNaN();
    expect((maximumFilter(withNaN, 3) as number[][])[0]![1]).toBeNaN();
    expect((medianFilter(withNaN, 3) as number[][])[0]![1]).toBeNaN();
    expect(rangefilt(withNaN)[0]![1]).toBeNaN();
    expect(stdfilt(withNaN)[0]![1]).toBeNaN();
    expect(
      entropyfilt(withNaN, [
        [1, 1, 1],
        [1, 1, 1],
        [1, 1, 1],
      ])[0]![1]
    ).toBeNaN();
    expect((binarize(withNaN, 3) as number[][])[0]![1]).toBeNaN();
    expect((threshold(withNaN, 0.5) as number[][])[0]![1]).toBeNaN();
    expect((imageAdjust(withNaN) as number[][])[0]![1]).toBeNaN();
    expect(edgeDetect(withNaN)[0]![1]).toBeNaN();
    expect(maxhessiannorm(withNaN)).toBeNaN();
  });
});
