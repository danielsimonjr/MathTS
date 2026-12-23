/**
 * Comprehensive tests for image arithmetic, contrast/histogram enhancement,
 * local Laplacian/tone mapping/dehazing, noise injection, burst super-resolution,
 * binary connected-component filtering, and Wolfram image functions (issue #1671).
 */
import { describe, it, expect } from 'vitest';
import {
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
  type Image2D,
  type Image3D,
} from '../../../src/index.js';

describe('img-enhance/arithmetic: saturating arithmetic, imlincomb, imapplymatrix, intlut', () => {
  it('imadd, imsubtract, immultiply, imdivide, imabsdiff, imcomplement saturate integer dtypes cleanly', () => {
    expect(imadd(250, 10, { dtype: 'uint8' })).toBe(255);
    expect(imadd(250, 10)).toBe(260);
    expect(imsubtract(5, 20, { dtype: 'uint8' })).toBe(0);
    expect(imsubtract(5, 20, { dtype: 'int16' })).toBe(-15);
    expect(immultiply([[200, 100]], [[2, 1.5]], { dtype: 'uint8' })).toEqual([[255, 150]]);
    expect(imdivide([[10, 0, 5]], [[4, 0, 0]], { dtype: 'uint8' })).toEqual([[3, 0, 255]]);
    expect(imabsdiff([[10, 50]], [[30, 20]])).toEqual([[20, 30]]);
    expect(imcomplement([[0, 0.25, 1]])).toEqual([[1, 0.75, 0]]);
    expect(imcomplement([[0, 100, 255]], { dtype: 'uint8' })).toEqual([[255, 155, 0]]);
    expect(imcomplement([[0, 1000]], { dtype: 'uint16' })).toEqual([[65535, 64535]]);
  });

  it('imlincomb accumulates in float64 before final uint8 saturation', () => {
    const a: Image2D = [[200, 100]];
    const b: Image2D = [[100, 200]];
    // 0.5*200 + 0.5*100 + 20 = 170; 2*200 - 1*100 = 300 -> clipped to 255
    expect(
      imlincomb(
        [
          { weight: 0.5, image: a },
          { weight: 0.5, image: b },
        ],
        20,
        { dtype: 'uint8' }
      )
    ).toEqual([[170, 170]]);
    expect(
      imlincomb(
        [
          { weight: 2, image: a },
          { weight: -1, image: b },
        ],
        0,
        { dtype: 'uint8' }
      )
    ).toEqual([[255, 0]]);
  });

  it('imapplymatrix transforms RGB channels to grayscale or YCbCr and intlut remaps intensities', () => {
    const rgb: Image3D = [
      [
        [1, 0, 0],
        [0, 1, 0],
      ],
      [
        [0, 0, 1],
        [1, 1, 1],
      ],
    ];
    const lumaM: Image2D = [[0.299, 0.587, 0.114]];
    const gray = imapplymatrix(lumaM, rgb) as Image2D;
    expect(gray[0]![0]).toBeCloseTo(0.299, 12);
    expect(gray[0]![1]).toBeCloseTo(0.587, 12);
    expect(gray[1]![0]).toBeCloseTo(0.114, 12);
    expect(gray[1]![1]).toBeCloseTo(1, 12);

    // 256-entry inversion LUT
    const invLut = Array.from({ length: 256 }, (_, i) => 255 - i);
    expect(
      intlut(
        [
          [0, 128, 255],
          [-5, 300, 10],
        ],
        invLut
      )
    ).toEqual([
      [255, 127, 0],
      [255, 0, 245],
    ]);
  });
});

describe('img-enhance/contrast & histogram: stretchlim, imadjust, histeq, adapthisteq, decorrstretch, imflatfield, imsharpen', () => {
  it('stretchlim, imadjust, and imadjustn remap intensities with linear and gamma curves', () => {
    const lowContrast: Image2D = Array.from({ length: 10 }, (_, r) =>
      Array.from({ length: 10 }, (_, c) => 0.3 + 0.4 * ((r * 10 + c) / 99))
    );
    const [lo, hi] = stretchlim(lowContrast, [0.05, 0.95]);
    expect(lo).toBeGreaterThan(0.3);
    expect(hi).toBeLessThan(0.7);

    const stretched = imadjust(lowContrast, [0.3, 0.7], [0, 1], 1);
    expect(stretched[0]![0]).toBeCloseTo(0, 12);
    expect(stretched[9]![9]).toBeCloseTo(1, 12);

    // Gamma = 2 squares midtone 0.5 -> 0.25
    const gammaAdj = imadjust([[0.5]], [0, 1], [0, 1], 2);
    expect(gammaAdj[0]![0]).toBeCloseTo(0.25, 12);

    // 3-D volume imadjustn
    const vol3: Image3D = [[[0.2, 0.6]], [[0.4, 0.8]]];
    const adj3 = imadjustn(vol3, [0.2, 0.8], [0, 1], 1) as Image3D;
    expect(adj3[0]![0]![0]).toBeCloseTo(0, 12);
    expect(adj3[1]![0]![1]).toBeCloseTo(1, 12);
  });

  it('decorrstretch reduces inter-band correlation on strongly correlated RGB data', () => {
    const rgb: Image3D = Array.from({ length: 10 }, (_, r) =>
      Array.from({ length: 10 }, (_, c) => {
        const base = (r * 10 + c) / 99;
        return [
          0.3 + 0.4 * base + 0.03 * Math.sin(r),
          0.3 + 0.4 * base + 0.03 * Math.cos(c),
          0.3 + 0.4 * base - 0.02 * Math.sin(r + c),
        ];
      })
    );
    const stretched = decorrstretch(rgb, { mode: 'covariance' });
    expect(stretched.length).toBe(10);
    expect(stretched[0]![0]!.length).toBe(3);

    // Also test correlation mode + tol
    const stretchedCorr = decorrstretch(rgb, { mode: 'correlation', tol: [0.02, 0.98] });
    for (const row of stretchedCorr) {
      for (const px of row) {
        for (const v of px) {
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('imflatfield removes multiplicative shading gradient and imsharpen increases edge contrast', () => {
    // Uniform reflectance 0.5 multiplied by linear horizontal illumination ramp
    const shaded: Image2D = Array.from({ length: 16 }, () =>
      Array.from({ length: 16 }, (_, c) => 0.5 * (0.4 + 0.6 * (c / 15)))
    );
    const flat = imflatfield(shaded, 4);
    const origRange = shaded[8]![15]! - shaded[8]![0]!;
    const flatRange = Math.abs(flat[8]![15]! - flat[8]![0]!);
    expect(flatRange).toBeLessThan(origRange * 0.4);

    // Step edge sharpened by imsharpen overshoots edge contrast
    const step: Image2D = Array.from({ length: 9 }, () =>
      Array.from({ length: 9 }, (_, c) => (c < 4 ? 0.2 : 0.8))
    );
    const sharp = imsharpen(step, { radius: 1, amount: 1.0, threshold: 0 });
    expect(sharp[4]![4]! - sharp[4]![3]!).toBeGreaterThan(step[4]![4]! - step[4]![3]!);
  });

  it('histeq, adapthisteq, imhistmatch, and imhistmatchn equalize and match distributions', () => {
    const dark: Image2D = Array.from({ length: 16 }, (_, r) =>
      Array.from({ length: 16 }, (_, c) => 0.1 + 0.2 * ((r * 16 + c) / 255))
    );
    const eq = histeq(dark, 64);
    expect(() => histeq(dark, 100000001)).toThrow(RangeError);
    const eqMin = Math.min(...eq.flat());
    const eqMax = Math.max(...eq.flat());
    expect(eqMax - eqMin).toBeGreaterThan(0.8);

    // CLAHE across uniform, rayleigh, exponential distributions
    for (const distribution of ['uniform', 'rayleigh', 'exponential'] as const) {
      const clahe = adapthisteq(dark, { numTiles: [4, 4], clipLimit: 0.02, distribution });
      expect(clahe.length).toBe(16);
      expect(clahe[0]!.length).toBe(16);
      for (const v of clahe.flat()) {
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThanOrEqual(1);
      }
    }

    // Histogram matching shifts dark image mean toward bright reference mean
    const bright: Image2D = dark.map((row) => row.map((v) => v + 0.6));
    const matched = imhistmatch(dark, bright, 64);
    const meanMatched = matched.flat().reduce((a, b) => a + b, 0) / 256;
    const meanBright = bright.flat().reduce((a, b) => a + b, 0) / 256;
    expect(Math.abs(meanMatched - meanBright)).toBeLessThan(0.05);

    // N-D histogram matching
    const volMatched = imhistmatchn([dark, dark], [bright, bright], 32) as Image3D;
    expect(volMatched.length).toBe(2);
  });
});

describe('img-enhance/tone-dehaze, noise, burst, binary-props', () => {
  it('locallapfilt, localcontrast, localtonemap, imreducehaze, and imlocalbrighten work end-to-end', () => {
    const img: Image2D = Array.from({ length: 16 }, (_, r) =>
      Array.from({ length: 16 }, (_, c) => (c < 8 ? 0.25 : 0.75) + 0.05 * Math.sin(r + c))
    );

    // Identity when alpha = 1, beta = 1
    expect(locallapfilt(img, 0.2, 1, 1)).toEqual(img);
    const enhanced = locallapfilt(img, 0.2, 0.4, 1, { numIntensityLevels: 16 });
    expect(enhanced.length).toBe(16);

    const lc = localcontrast(img, 0.3, 0.5);
    expect(lc.length).toBe(16);
    expect(localcontrast(img, 0.3, 0)).toEqual(img);

    // HDR tone mapping compresses [0.01 .. 100] into [0, 1]
    const hdr: Image2D = Array.from({ length: 12 }, (_, r) =>
      Array.from({ length: 12 }, (_, c) => Math.pow(10, -1 + (3 * (r * 12 + c)) / 143))
    );
    const ldr = localtonemap(hdr, { rangeCompression: 0.6, enhanceContrast: 0.2 });
    for (const v of ldr.flat()) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }

    // Hazy image dehazing increases contrast
    const hazyRgb: Image3D = Array.from({ length: 12 }, (_, r) =>
      Array.from({ length: 12 }, (_, c) => {
        const scene = c < 6 ? 0.1 : 0.8;
        const t = 0.5;
        const val = scene * t + 0.9 * (1 - t);
        return [val, val * (0.95 + 0.05 * (r / 11)), val * 0.9];
      })
    );
    const dehazed = imreducehaze(hazyRgb, 0.9, { patchSize: 3 });
    expect(dehazed[6]![9]![0]! - dehazed[6]![2]![0]!).toBeGreaterThan(
      hazyRgb[6]![9]![0]! - hazyRgb[6]![2]![0]!
    );

    // Low-light image brightening raises dark pixel intensities
    const lowLight: Image2D = Array.from({ length: 12 }, (_, r) =>
      Array.from({ length: 12 }, (_, c) => 0.08 + 0.06 * ((r + c) / 22))
    );
    const bright = imlocalbrighten(lowLight, 0.8, { alphaBlend: true });
    const meanIn = lowLight.flat().reduce((a, b) => a + b, 0) / 144;
    const meanOut = bright.flat().reduce((a, b) => a + b, 0) / 144;
    expect(meanOut).toBeGreaterThan(meanIn);
  });

  it('imnoise (all 5 models), addnoise (all 3 models), and burstinterpolant behave deterministically', () => {
    const flatImg: Image2D = Array.from({ length: 16 }, () => new Array<number>(16).fill(0.5));

    const g1 = imnoise(flatImg, 'gaussian', { mean: 0, variance: 0.01, seed: 42 });
    const g2 = imnoise(flatImg, 'gaussian', { mean: 0, variance: 0.01, seed: 42 });
    expect(g1).toEqual(g2);

    const lv = imnoise(flatImg, 'localvar', {
      intensityMap: [0, 0.5, 1],
      varianceMap: [0.001, 0.01, 0.02],
      seed: 7,
    }) as Image2D;
    expect(lv.length).toBe(16);

    const pois = imnoise(flatImg, 'poisson', { seed: 7 }) as Image2D;
    expect(Math.abs(pois[0]![0]! - 0.5)).toBeLessThan(0.01);

    const sp = imnoise(flatImg, 'salt & pepper', { density: 0.2, seed: 11 }) as Image2D;
    const numFlipped = sp.flat().filter((v) => v === 0 || v === 1).length;
    expect(numFlipped).toBeGreaterThan(15);

    const speck = imnoise(flatImg, 'speckle', { variance: 0.04, seed: 19 }) as Image2D;
    expect(speck.length).toBe(16);

    // Mathcad addnoise
    const unif = addnoise(flatImg, 'uniform', 0.1, { seed: 5 }) as Image2D;
    for (const v of unif.flat()) {
      expect(v).toBeGreaterThanOrEqual(0.4);
      expect(v).toBeLessThanOrEqual(0.6);
    }
    const ag = addnoise(flatImg, 'gaussian', 0.05, { seed: 5, clipRange: [0, 1] }) as Image2D;
    expect(ag.length).toBe(16);
    const asp = addnoise(
      [
        [0, 0.5],
        [0.5, 1],
      ],
      'salt & pepper',
      0.5,
      { seed: 5 }
    ) as Image2D;
    expect(asp.length).toBe(2);

    // burstinterpolant super-resolves 2x from shifted burst frames
    const frame0: Image2D = Array.from({ length: 6 }, (_, r) =>
      Array.from({ length: 6 }, (_, c) => (r + c) / 10)
    );
    const frame1: Image2D = Array.from({ length: 6 }, (_, r) =>
      Array.from({ length: 6 }, (_, c) => (r + c - 0.5) / 10)
    );
    const sr = burstinterpolant(
      [frame0, frame1],
      [
        { dx: 0, dy: 0 },
        { dx: 0.5, dy: 0 },
      ],
      2
    );
    expect(sr.length).toBe(12);
    expect(sr[0]!.length).toBe(12);
    expect(sr[6]![6]!).toBeGreaterThan(0.3);
    expect(sr[6]![6]!).toBeLessThan(0.8);
  });

  it('bwareafilt and bwpropfilt filter binary components accurately', () => {
    // Three disjoint components: area 1 at (0,0), area 4 (2x2 square), area 6 (1x6 bar -> high eccentricity)
    const bw: Image2D = [
      [1, 0, 0, 0, 0, 0, 0],
      [0, 0, 1, 1, 0, 0, 0],
      [0, 0, 1, 1, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0],
      [1, 1, 1, 1, 1, 1, 0],
    ];
    // Keep areas in [2, 5] -> only the 2x2 square (area 4)
    const mid = bwareafilt(bw, [2, 5]);
    expect(mid[0]![0]).toBe(0);
    expect(mid[1]![2]).toBe(1);
    expect(mid[4]![0]).toBe(0);

    // Keep 1 largest -> the 1x6 bar
    const largest = bwareafilt(bw, 1, { keep: 'largest' });
    expect(largest[4]![0]).toBe(1);
    expect(largest[1]![2]).toBe(0);

    // Keep 1 smallest -> the isolated pixel at (0,0)
    const smallest = bwareafilt(bw, 1, { keep: 'smallest' });
    expect(smallest[0]![0]).toBe(1);
    expect(smallest[1]![2]).toBe(0);

    // bwpropfilt by Eccentricity: 1x6 bar has high eccentricity (>0.9), 2x2 square has 0
    const elongated = bwpropfilt(bw, 'Eccentricity', [0.8, 1.0]);
    expect(elongated[4]![0]).toBe(1);
    expect(elongated[1]![2]).toBe(0);

    // bwpropfilt by MeanIntensity
    const intensity: Image2D = bw.map((row, r) => row.map(() => r * 10));
    const brightest = bwpropfilt(bw, 'MeanIntensity', 1, {
      keep: 'largest',
      intensityImage: intensity,
    });
    expect(brightest[4]![0]).toBe(1);
    expect(brightest[0]![0]).toBe(0);

    // Verify all other properties run cleanly
    for (const prop of [
      'Area',
      'Perimeter',
      'EquivDiameter',
      'Extent',
      'MajorAxisLength',
      'MinorAxisLength',
      'Orientation',
      'Solidity',
      'Circularity',
      'MaxIntensity',
      'MinIntensity',
    ] as const) {
      const res = bwpropfilt(bw, prop, 1, { intensityImage: intensity });
      expect(res.length).toBe(5);
    }
  });
});

describe('img-wolfram: binarize, threshold, edgeDetect, imageAdjust, imageRotate, imagePeriodogram, alphaChannel', () => {
  it('binarize supports Otsu, Kapur, mean, median, scalar, range, and predicate', () => {
    const bimodal: Image2D = [
      [0.1, 0.15, 0.85, 0.9],
      [0.12, 0.1, 0.88, 0.92],
    ];
    expect(binarize(bimodal)).toEqual([
      [0, 0, 1, 1],
      [0, 0, 1, 1],
    ]);
    expect(binarize(bimodal, 0.5)).toEqual([
      [0, 0, 1, 1],
      [0, 0, 1, 1],
    ]);
    expect(binarize(bimodal, [0.11, 0.86])).toEqual([
      [0, 1, 1, 0],
      [1, 0, 0, 0],
    ]);
    expect(binarize(bimodal, (v) => v > 0.89)).toEqual([
      [0, 0, 0, 1],
      [0, 0, 0, 1],
    ]);
    expect(binarize(bimodal, 'mean')).toEqual([
      [0, 0, 1, 1],
      [0, 0, 1, 1],
    ]);
    expect(binarize(bimodal, 'median')).toEqual([
      [0, 0, 1, 1],
      [0, 0, 1, 1],
    ]);
    // Balanced bimodal distribution for Kapur maximum-entropy thresholding
    const balancedBimodal: Image2D = [
      [0.05, 0.1, 0.15, 0.2, 0.8, 0.85, 0.9, 0.95],
      [0.08, 0.12, 0.16, 0.18, 0.82, 0.86, 0.92, 0.96],
    ];
    expect(binarize(balancedBimodal, 'kapur')).toEqual([
      [0, 0, 0, 0, 1, 1, 1, 1],
      [0, 0, 0, 0, 1, 1, 1, 1],
    ]);
  });

  it('threshold supports hard, soft, firm, hyperbolic, piecewiseGarrote, largest, and median', () => {
    const v = [-5, -2, -0.5, 0, 0.5, 2, 5];
    expect(threshold(v, 1)).toEqual([-5, -2, 0, 0, 0, 2, 5]);
    expect(threshold(v, { method: 'soft', value: 1 })).toEqual([-4, -1, 0, 0, 0, 1, 4]);
    expect(threshold(v, { method: 'firm', value: 1, upperValue: 3 })).toEqual([
      -5, -1.5, 0, 0, 0, 1.5, 5,
    ]);
    const hyp = threshold(v, { method: 'hyperbolic', value: 3 }) as number[];
    expect(hyp[0]).toBeCloseTo(-4, 12); // -sqrt(25 - 9) = -4
    expect(hyp[1]).toBe(0);
    expect(hyp[6]).toBeCloseTo(4, 12);
    const pg = threshold(v, { method: 'piecewiseGarrote', value: 1 }) as number[];
    expect(pg[6]).toBeCloseTo(5 - 1 / 5, 12);
    expect(threshold(v, { method: 'largest', value: 2 })).toEqual([-5, 0, 0, 0, 0, 0, 5]);
    expect((threshold(v, { method: 'median' }) as number[]).length).toBe(7);
  });

  it('edgeDetect finds a vertical step edge under Canny, Sobel, Prewitt, Roberts, and Marr–Hildreth', () => {
    const step: Image2D = Array.from({ length: 15 }, () =>
      Array.from({ length: 15 }, (_, c) => (c < 7 ? 0 : 1))
    );
    for (const method of ['canny', 'sobel', 'prewitt', 'roberts', 'marrHildreth'] as const) {
      const edges = edgeDetect(step, 1, undefined, { method });
      // Edge pixels concentrated near boundary columns 6..8, zero far away at col 2
      const centerHits = edges[7]![6]! + edges[7]![7]! + edges[7]![8]!;
      expect(centerHits).toBeGreaterThanOrEqual(1);
      expect(edges[7]![2]).toBe(0);
    }
  });

  it('imageAdjust rescales to [0, 1] and applies contrast, brightness, and gamma', () => {
    const img: Image2D = [
      [10, 20],
      [30, 50],
    ];
    expect(imageAdjust(img)).toEqual([
      [0, 0.25],
      [0.5, 1],
    ]);
    const adj = imageAdjust([[0.5]], [0, 0.1, 2], [0, 1], [0, 10]) as Image2D;
    expect(adj[0]![0]).toBeCloseTo(3.6, 12);
  });

  it('imageRotate handles exact 90/180/270 deg rotations and arbitrary angles (nearest/bilinear/bicubic)', () => {
    const rect: Image2D = [
      [1, 2, 3],
      [4, 5, 6],
    ];
    // Default pi/2 CCW: [[3, 6], [2, 5], [1, 4]]
    expect(imageRotate(rect)).toEqual([
      [3, 6],
      [2, 5],
      [1, 4],
    ]);
    expect(imageRotate(rect, Math.PI)).toEqual([
      [6, 5, 4],
      [3, 2, 1],
    ]);
    expect(imageRotate(rect, (3 * Math.PI) / 2)).toEqual([
      [4, 1],
      [5, 2],
      [6, 3],
    ]);
    // 45-degree rotation expands canvas in 'fit' mode and preserves size in 'crop' mode
    const sq: Image2D = Array.from({ length: 9 }, (_, r) =>
      Array.from({ length: 9 }, (_, c) => (r === 4 && c === 4 ? 1 : 0))
    );
    const fit45 = imageRotate(sq, Math.PI / 4, { resampling: 'bilinear', size: 'fit' });
    expect(fit45.length).toBeGreaterThan(9);
    const crop45 = imageRotate(sq, Math.PI / 4, { resampling: 'bicubic', size: 'crop' });
    expect(crop45.length).toBe(9);
    expect(crop45[4]![4]).toBeCloseTo(1, 6);
    const near45 = imageRotate(sq, Math.PI / 4, { resampling: 'nearest', size: 'crop' });
    expect(near45[4]![4]).toBe(1);
  });

  it('imagePeriodogram peaks at center DC and alphaChannel extracts alpha or returns opaque 1s', () => {
    const constant: Image2D = Array.from({ length: 8 }, () => new Array<number>(8).fill(2));
    const pgram = imagePeriodogram(constant);
    expect(pgram[4]![4]).toBeCloseTo(1, 12);
    expect(pgram[0]![0]).toBeCloseTo(0, 12);

    const raw = imagePeriodogram(constant, { logScale: false, removeMean: true });
    expect(raw[4]![4]).toBeCloseTo(0, 12);

    // RGBA -> channel 3; Grayscale -> all 1s; RGB -> all 1s; Gray+Alpha -> channel 1
    const rgba: Image3D = [
      [
        [1, 0, 0, 0.25],
        [0, 1, 0, 0.75],
      ],
    ];
    expect(alphaChannel(rgba)).toEqual([[0.25, 0.75]]);
    expect(alphaChannel([[0.2, 0.8]])).toEqual([[1, 1]]);
    expect(alphaChannel([[[1, 2, 3]]])).toEqual([[1]]);
    expect(alphaChannel([[[0.5, 0.4]]])).toEqual([[0.4]]);
  });

  it('covers RGB/multi-channel and mask/option paths across enhancement and rotation', () => {
    const rgb: Image3D = Array.from({ length: 10 }, (_, r) =>
      Array.from({ length: 10 }, (_, c) => [
        0.15 + 0.5 * (r / 9),
        0.2 + 0.4 * (c / 9),
        0.1 + 0.6 * ((r + c) / 18),
      ])
    );
    const mask: Image2D = Array.from({ length: 10 }, (_, r) =>
      Array.from({ length: 10 }, (_, c) => (r >= 2 && r <= 7 && c >= 2 && c <= 7 ? 1 : 0))
    );

    const limsRgb = stretchlim(rgb);
    expect(limsRgb[0].length).toBe(3);
    expect(imadjust(rgb).length).toBe(10);
    expect(imflatfield(rgb, 2, mask).length).toBe(10);
    expect(imsharpen(rgb, { radius: 1, amount: 0.5, threshold: 0.05 }).length).toBe(10);
    expect(imhistmatch(rgb, rgb, 32).length).toBe(10);
    expect(locallapfilt(rgb, 0.25, 0.6, 1, { numIntensityLevels: 12 }).length).toBe(10);
    expect(localcontrast(rgb, 0.25, 0.3).length).toBe(10);
    expect(localtonemap(rgb, { rangeCompression: 0.5, enhanceContrast: 0.1 }).length).toBe(10);
    expect(imlocalbrighten(rgb, 0.7, { alphaBlend: true }).length).toBe(10);
    expect(imageRotate(rgb, Math.PI / 2).length).toBe(10);
    expect(
      imnoise(mask, 'localvar', {
        localVariance: mask.map((row) => row.map(() => 0.005)),
        seed: 3,
      })
    ).toBeDefined();
  });
});
