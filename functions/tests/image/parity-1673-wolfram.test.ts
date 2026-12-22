/**
 * Differential oracle, mathematical invariant, and edge-case tests for #1673
 * (`FN-IMG-1-p3`): all 42 Wolfram image-processing rows plus complete 83-export
 * surface verification on `@danielsimonjr/mathts-functions`.
 */

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import * as FunctionsNS from '../../src/index.js';
import {
  imageSynthesize,
  imageTake,
  imageTransformation,
  imageTrim,
  imageType,
  imageValue,
  imageValuePositions,
  inpaint,
  inverseDistanceTransform,
  inverseRadon,
  laplacianGaussianFilter,
  lighter,
  localAdaptiveBinarize,
  masking,
  morphologicalBinarize,
  morphologicalBranchPoints,
  morphologicalComponents,
  morphologicalEulerNumber,
  morphologicalPerimeter,
  morphologicalTransform,
  nonlocalMeansFilter,
  opening,
  peronaMalikFilter,
  pixelValue,
  pixelValuePositions,
  pruning,
  radon,
  randomImage,
  rangeFilter,
  regionBinarize,
  removeAlphaChannel,
  removeBackground,
  replaceImageValue,
  replacePixelValue,
  selectComponents,
  setAlphaChannel,
  sharpen,
  skeletonTransform,
  standardDeviationFilter,
  thinning,
  thumbnail,
  topHatTransform,
} from '../../src/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REF_RAW: unknown = JSON.parse(
  readFileSync(resolve(__dirname, '../parity-1673-oracle/parity-1673-ref.json'), 'utf8')
);

function getProp(obj: unknown, key: string): unknown {
  if (typeof obj !== 'object' || obj === null || !(key in obj)) {
    throw new Error(`Missing fixture key: ${key}`);
  }
  return Reflect.get(obj, key);
}

function asNumArray(val: unknown): number[] {
  if (!Array.isArray(val)) throw new Error('Expected number[]');
  return val.map((x) => {
    if (typeof x !== 'number') throw new Error('Expected number');
    return x;
  });
}

function asNum2D(val: unknown): number[][] {
  if (!Array.isArray(val)) throw new Error('Expected number[][]');
  return val.map((row) => asNumArray(row));
}

function expectClose2D(
  actual: readonly (readonly number[])[],
  expected: number[][],
  tol = 1e-12
): void {
  expect(actual.length).toBe(expected.length);
  for (let r = 0; r < expected.length; r += 1) {
    const aRow = actual[r] ?? [];
    const eRow = expected[r] ?? [];
    expect(aRow.length).toBe(eRow.length);
    for (let c = 0; c < eRow.length; c += 1) {
      const a = aRow[c] ?? 0;
      const e = eRow[c] ?? 0;
      expect(Math.abs(a - e)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(e)));
    }
  }
}

const SCIPY_REF = getProp(REF_RAW, 'scipy');
const WOLFRAM_REF = getProp(REF_RAW, 'wolfram');
const IMG2D = asNum2D(getProp(SCIPY_REF, 'img2d'));
const IMG5 = asNum2D(getProp(SCIPY_REF, 'img5'));

describe('parity #1673: Wolfram filtering, diffusion, Radon, inpainting, background & alpha (16 rows)', () => {
  it('laplacianGaussianFilter, rangeFilter, and standardDeviationFilter match SciPy/NumPy references', () => {
    expectClose2D(
      laplacianGaussianFilter(IMG5, 1),
      asNum2D(getProp(WOLFRAM_REF, 'laplacianGaussianFilter_sigma1'))
    );
    expectClose2D(rangeFilter(IMG2D, 1), asNum2D(getProp(WOLFRAM_REF, 'rangeFilter_r1')));
    expectClose2D(
      standardDeviationFilter(IMG2D, 1, { ddof: 1 }),
      asNum2D(getProp(WOLFRAM_REF, 'standardDeviationFilter_ddof1'))
    );
    expectClose2D(
      standardDeviationFilter(IMG2D, 1, { ddof: 0 }),
      asNum2D(getProp(WOLFRAM_REF, 'standardDeviationFilter_ddof0'))
    );
  });

  it('nonlocalMeansFilter preserves constant images and reduces impulse noise', () => {
    const flat = [
      [0.4, 0.4, 0.4],
      [0.4, 0.4, 0.4],
      [0.4, 0.4, 0.4],
    ];
    expectClose2D(nonlocalMeansFilter(flat, 1, { h: 0.1 }), flat, 1e-12);

    const noisy = [
      [0.2, 0.2, 0.2, 0.2, 0.2],
      [0.2, 0.2, 0.2, 0.2, 0.2],
      [0.2, 0.2, 0.5, 0.2, 0.2],
      [0.2, 0.2, 0.2, 0.2, 0.2],
      [0.2, 0.2, 0.2, 0.2, 0.2],
    ];
    const clean = nonlocalMeansFilter(noisy, 2, { patchRadius: 1, h: 0.3 });
    expect(clean[2]?.[2] ?? 1).toBeLessThan(0.45);
  });

  it('peronaMalikFilter conserves total intensity and smooths small fluctuations while preserving edges', () => {
    const step = [
      [0.0, 0.05, 0.0, 1.0, 0.95, 1.0],
      [0.05, 0.0, 0.02, 0.98, 1.0, 0.95],
      [0.0, 0.02, 0.0, 1.0, 0.98, 1.0],
    ];
    const sumBefore = step.flat().reduce((a, b) => a + b, 0);
    const diffused = peronaMalikFilter(step, 15, {
      kappa: 0.1,
      deltaT: 0.1,
      conductance: 'exponential',
    });
    const sumAfter = diffused.flat().reduce((a, b) => a + b, 0);
    expect(Math.abs(sumAfter - sumBefore)).toBeLessThan(1e-12);
    // Edge jump between col 2 and col 3 remains sharp
    expect((diffused[1]?.[3] ?? 0) - (diffused[1]?.[2] ?? 0)).toBeGreaterThan(0.8);

    const quad = peronaMalikFilter(step, 5, { conductance: 'quadratic' });
    expect(quad.length).toBe(3);
  });

  it('sharpen leaves flat images invariant and increases edge contrast; lighter matches SymPy', () => {
    const flat = [
      [0.5, 0.5, 0.5],
      [0.5, 0.5, 0.5],
      [0.5, 0.5, 0.5],
    ];
    expectClose2D(sharpen(flat, 2), flat, 1e-12);

    const edge = [
      [0, 0, 1, 1],
      [0, 0, 1, 1],
      [0, 0, 1, 1],
    ];
    const sharp = sharpen(edge, 2, { amount: 1 });
    expect(sharp[1]?.[2] ?? 0).toBeGreaterThan(1);
    expect(sharp[1]?.[1] ?? 0).toBeLessThan(0);

    const lightRef = asNumArray(getProp(WOLFRAM_REF, 'lighter_default_02_05_08'));
    const lightActual = lighter([0.2, 0.5, 0.8]);
    for (let i = 0; i < 3; i += 1) {
      expect(Math.abs((lightActual[i] ?? 0) - (lightRef[i] ?? 0))).toBeLessThan(1e-12);
    }
    // Alpha channel preserved on RGBA
    const rgbaLight = lighter([0.2, 0.4, 0.6, 0.5], 0.5);
    expect(rgbaLight[0]).toBeCloseTo(0.6, 12);
    expect(rgbaLight[1]).toBeCloseTo(0.7, 12);
    expect(rgbaLight[2]).toBeCloseTo(0.8, 12);
    expect(rgbaLight[3]).toBe(0.5);
  });

  it('localAdaptiveBinarize and regionBinarize segment local contrast and connected regions', () => {
    const img = [
      [0.1, 0.1, 0.9, 0.9],
      [0.1, 0.1, 0.9, 0.9],
      [0.1, 0.1, 0.9, 0.9],
    ];
    const adapted = localAdaptiveBinarize(img, 1);
    expect(adapted[1]?.[2]).toBe(1);
    expect(adapted[1]?.[1]).toBe(0);

    const marker = [
      [1, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ];
    const grown = regionBinarize(img, marker, 0.05);
    expect(grown).toEqual([
      [1, 1, 0, 0],
      [1, 1, 0, 0],
      [1, 1, 0, 0],
    ]);
  });

  it('inpaint recovers exact harmonic values on linear ramps and preserves unmasked pixels', () => {
    const ramp: number[][] = Array.from({ length: 5 }, (_, r) =>
      Array.from({ length: 5 }, (_, c) => 2 * r + 3 * c)
    );
    const damaged = ramp.map((row) => [...row]);
    if (damaged[2]) damaged[2][2] = 999;
    const hole = Array.from({ length: 5 }, (_, r) =>
      Array.from({ length: 5 }, (_, c) => (r === 2 && c === 2 ? 1 : 0))
    );
    const restored = inpaint(damaged, hole, { iterations: 200, tolerance: 1e-10 });
    expectClose2D(restored, ramp, 1e-8);
  });

  it('inverseDistanceTransform exactly reconstructs binary shapes from SciPy EDT', () => {
    const binShape = asNum2D(getProp(WOLFRAM_REF, 'bin_shape'));
    const edtRef = asNum2D(getProp(WOLFRAM_REF, 'edt_bin_shape'));
    expect(inverseDistanceTransform(edtRef)).toEqual(binShape);
  });

  it('radon matches analytical disk chord length and inverseRadon reconstructs a centered disk', () => {
    const n = 33;
    const center = (n - 1) / 2;
    const radius = 8;
    const disk: number[][] = Array.from({ length: n }, (_, r) =>
      Array.from({ length: n }, (_, c) => (Math.hypot(r - center, c - center) <= radius ? 1 : 0))
    );
    const { sinogram, angles, offsets } = radon(disk, undefined, { numAngles: 60 });
    const chordRef = getProp(WOLFRAM_REF, 'radon_disk_chord_r8_t3');
    const idx3 = offsets.indexOf(3);
    expect(idx3).toBeGreaterThanOrEqual(0);
    const measuredChord = sinogram[idx3]?.[0] ?? 0;
    expect(typeof chordRef).toBe('number');
    if (typeof chordRef === 'number') {
      // Discrete pixelization accuracy within ~1 pixel on a 33x33 grid
      expect(Math.abs(measuredChord - chordRef)).toBeLessThan(1.0);
    }

    const recon = inverseRadon(sinogram, angles, {
      outputSize: [n, n],
      filter: 'ram-lak',
      circle: true,
    });
    expect(recon[center]?.[center] ?? 0).toBeGreaterThan(0.7);
    expect(Math.abs(recon[2]?.[2] ?? 0)).toBeLessThan(0.15);
  });

  it('removeBackground, setAlphaChannel, and removeAlphaChannel round-trip cleanly', () => {
    const scene = [
      [0, 0, 0, 0],
      [0, 1, 1, 0],
      [0, 1, 1, 0],
      [0, 0, 0, 0],
    ];
    expect(removeBackground(scene)).toEqual(scene);

    const gray = [
      [0.2, 0.8],
      [0.4, 0.6],
    ];
    const withAlpha = setAlphaChannel(gray, 0.5);
    expect(withAlpha).toEqual([
      [
        [0.2, 0.5],
        [0.8, 0.5],
      ],
      [
        [0.4, 0.5],
        [0.6, 0.5],
      ],
    ]);
    const flattened = removeAlphaChannel(withAlpha, 1.0);
    expect(Array.isArray(flattened)).toBe(true);
    expectClose2D(asNum2D(flattened), [
      [0.6, 0.9],
      [0.7, 0.8],
    ]);

    const rgba = [[[1, 0, 0, 0.5]]];
    const rgb = removeAlphaChannel(rgba, [0, 0, 1]);
    expect(rgb).toEqual([[[0.5, 0, 0.5]]]);
  });
});

describe('parity #1673: Wolfram morphology, topology, skeleton, thinning & pruning (12 rows)', () => {
  it('opening and topHatTransform match SciPy grey_opening and white_tophat', () => {
    expectClose2D(opening(IMG5, 1), asNum2D(getProp(WOLFRAM_REF, 'opening_r1')));
    expectClose2D(topHatTransform(IMG5, 1), asNum2D(getProp(WOLFRAM_REF, 'topHatTransform_r1')));
  });

  it('morphologicalBinarize performs hysteresis growth from strong seeds through weak pixels', () => {
    const img = [
      [0.1, 0.5, 0.9, 0.1],
      [0.1, 0.45, 0.1, 0.5],
      [0.1, 0.1, 0.1, 0.1],
    ];
    // (0,2)=0.9 is strong; (0,1)=0.5 and (1,1)=0.45 connect to it; isolated (1,3)=0.5 does NOT
    expect(morphologicalBinarize(img, [0.4, 0.8], { connectivity: 4 })).toEqual([
      [0, 1, 1, 0],
      [0, 1, 0, 0],
      [0, 0, 0, 0],
    ]);
  });

  it('morphologicalComponents matches scipy.ndimage.label and selectComponents filters by area/largest', () => {
    const compBin = asNum2D(getProp(WOLFRAM_REF, 'comp_bin'));
    const lbl8 = morphologicalComponents(compBin, { connectivity: 8 });
    const lbl4 = morphologicalComponents(compBin, { connectivity: 4 });
    expect(lbl8).toEqual(asNum2D(getProp(WOLFRAM_REF, 'morphologicalComponents_8')));
    expect(lbl4).toEqual(asNum2D(getProp(WOLFRAM_REF, 'morphologicalComponents_4')));

    const largeOnly = selectComponents(lbl4, { property: 'area', min: 3 });
    const keptLabels = new Set(largeOnly.flat().filter((v) => v > 0));
    expect(keptLabels.size).toBe(2);

    const top1 = selectComponents(lbl4, { property: 'area', largest: 1 });
    expect(new Set(top1.flat().filter((v) => v > 0)).size).toBe(1);
  });

  it('morphologicalEulerNumber returns exact topological Euler characteristic', () => {
    const solidSquare = [
      [0, 0, 0, 0, 0],
      [0, 1, 1, 1, 0],
      [0, 1, 1, 1, 0],
      [0, 1, 1, 1, 0],
      [0, 0, 0, 0, 0],
    ];
    expect(morphologicalEulerNumber(solidSquare)).toBe(1);

    const ring = [
      [0, 0, 0, 0, 0],
      [0, 1, 1, 1, 0],
      [0, 1, 0, 1, 0],
      [0, 1, 1, 1, 0],
      [0, 0, 0, 0, 0],
    ];
    expect(morphologicalEulerNumber(ring)).toBe(0);

    const figure8 = [
      [1, 1, 1, 1, 1],
      [1, 0, 1, 0, 1],
      [1, 1, 1, 1, 1],
    ];
    expect(morphologicalEulerNumber(figure8)).toBe(-1);

    const diag2 = [
      [1, 0],
      [0, 1],
    ];
    expect(morphologicalEulerNumber(diag2, { connectivity: 8 })).toBe(1);
    expect(morphologicalEulerNumber(diag2, { connectivity: 4 })).toBe(2);
  });

  it('morphologicalPerimeter, morphologicalBranchPoints, and morphologicalTransform behave accurately', () => {
    const square3 = [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ];
    expect(morphologicalPerimeter(square3)).toEqual([
      [1, 1, 1],
      [1, 0, 1],
      [1, 1, 1],
    ]);

    const plus = [
      [0, 1, 0],
      [1, 1, 1],
      [0, 1, 0],
    ];
    expect(morphologicalBranchPoints(plus)).toEqual([
      [0, 0, 0],
      [0, 1, 0],
      [0, 0, 0],
    ]);

    const dilated = morphologicalTransform(
      [
        [0, 0, 0],
        [0, 1, 0],
        [0, 0, 0],
      ],
      (w) => Math.max(...w.flat()),
      1
    );
    expect(dilated).toEqual(square3);
  });

  it('thinning preserves Euler number, skeletonTransform weights medial pixels, and pruning preserves loops', () => {
    const thickRing: number[][] = Array.from({ length: 9 }, (_, r) =>
      Array.from({ length: 9 }, (_, c) => {
        const outer = r >= 1 && r <= 7 && c >= 1 && c <= 7;
        const hole = r >= 3 && r <= 5 && c >= 3 && c <= 5;
        return outer && !hole ? 1 : 0;
      })
    );
    const thinned = thinning(thickRing);
    expect(morphologicalEulerNumber(thinned)).toBe(morphologicalEulerNumber(thickRing));
    expect(thinned.flat().reduce((a, b) => a + b, 0)).toBeLessThan(
      thickRing.flat().reduce((a, b) => a + b, 0)
    );

    const binShape = asNum2D(getProp(WOLFRAM_REF, 'bin_shape'));
    const skel = skeletonTransform(binShape);
    expect(skel[3]?.[3] ?? 0).toBeCloseTo(3, 12);

    // Loop with a 2-pixel open spur attached
    const loopWithSpur = [
      [0, 1, 1, 1, 0, 0],
      [0, 1, 0, 1, 1, 1],
      [0, 1, 1, 1, 0, 0],
    ];
    const pruned = pruning(loopWithSpur);
    expect(pruned).toEqual([
      [0, 1, 1, 1, 0, 0],
      [0, 1, 0, 1, 0, 0],
      [0, 1, 1, 1, 0, 0],
    ]);
  });
});

describe('parity #1673: Wolfram image synthesis, slicing, warping, pixel ops & surface check (14 rows)', () => {
  it('imageSynthesize and randomImage generate deterministic reproducible patterns', () => {
    const cb = imageSynthesize('checkerboard', 4, 4, { cellSize: 2 });
    expect(cb).toEqual([
      [1, 1, 0, 0],
      [1, 1, 0, 0],
      [0, 0, 1, 1],
      [0, 0, 1, 1],
    ]);
    expect(imageSynthesize('voronoi', 6, 6, { seed: 7 })).toEqual(
      imageSynthesize('voronoi', 6, 6, { seed: 7 })
    );
    expect(imageSynthesize('gaussian', 5, 5, { sigma: 1 })).toHaveLength(5);
    expect(imageSynthesize('sine', 4, 4, { frequency: 1 })).toHaveLength(4);
    expect(imageSynthesize('gradient', 3, 5)).toHaveLength(3);
    expect(imageSynthesize('radial', 5, 5)).toHaveLength(5);
    expect(imageSynthesize('stripes', 4, 4, { cellSize: 2 })).toHaveLength(4);

    const r1 = randomImage('uniform', [4, 5], { seed: 123, min: 2, max: 5 });
    const r2 = randomImage('uniform', [4, 5], { seed: 123, min: 2, max: 5 });
    expect(r1).toEqual(r2);
    const r1Flat = asNum2D(r1).flat();
    expect(r1Flat.every((v) => v >= 2 && v <= 5)).toBe(true);

    const bern = asNum2D(randomImage('bernoulli', [6, 6], { seed: 9, p: 0.5 }));
    expect(bern.flat().every((v) => v === 0 || v === 1)).toBe(true);
    expect(randomImage('normal', [3, 3, 3], { seed: 1 })).toHaveLength(3);
    expect(randomImage('poisson', [3, 3], { seed: 2, lambda: 4 })).toHaveLength(3);
    expect(randomImage('exponential', [3, 3], { seed: 3, rate: 2 })).toHaveLength(3);
  });

  it('imageTake, imageTrim, imageTransformation, and thumbnail transform geometry accurately', () => {
    const grid = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ];
    expect(imageTake(grid, [0, 1], [1, 2])).toEqual([
      [2, 3],
      [5, 6],
    ]);
    expect(imageTake(grid, -1, -2)).toEqual([[8, 9]]);

    const padded = [
      [0, 0, 0, 0],
      [0, 5, 6, 0],
      [0, 0, 0, 0],
    ];
    expect(imageTrim(padded)).toEqual([[5, 6]]);
    expect(imageTrim(grid, { rows: [1, 2], cols: [0, 1] })).toEqual([
      [4, 5],
      [7, 8],
    ]);

    const shifted = imageTransformation(
      [
        [1, 2],
        [3, 4],
      ],
      ([r, c]) => [r - 1, c],
      { interpolation: 'nearest', mode: 'constant', cval: 0 }
    );
    expect(shifted).toEqual([
      [0, 0],
      [1, 2],
    ]);

    const wide: number[][] = Array.from({ length: 4 }, (_, r) =>
      Array.from({ length: 8 }, (_, c) => r * 8 + c)
    );
    const thumb = thumbnail(wide, 4);
    expect(thumb.length).toBe(2);
    expect(thumb[0]?.length).toBe(4);
  });

  it('imageType, imageValue, pixelValue, value/pixel positions, replacements, and masking work accurately', () => {
    expect(
      imageType([
        [0, 1],
        [1, 0],
      ])
    ).toBe('Bit');
    expect(
      imageType([
        [0, 128],
        [255, 64],
      ])
    ).toBe('Byte');
    expect(imageType([[0, 1000]])).toBe('Bit16');
    expect(imageType([[0.25, 0.75]])).toBe('Real');

    const g = [
      [0, 2],
      [4, 6],
    ];
    expect(imageValue(g, [0.5, 0.5])).toBeCloseTo(3, 12);
    expect(pixelValue(g, 1, 0)).toBe(4);
    expect(pixelValue(g, -1, -1)).toBe(6);

    expect(imageValuePositions(g, 4)).toEqual([[1, 0]]);
    expect(pixelValuePositions(g, (v) => typeof v === 'number' && v >= 4)).toEqual([
      [1, 0],
      [1, 1],
    ]);

    const replacedImg = replaceImageValue(g, [{ position: [0.2, 0.9], value: 99 }]);
    expect(replacedImg).toEqual([
      [0, 99],
      [4, 6],
    ]);
    // Pure / non-mutating
    expect(g[0]?.[1]).toBe(2);

    const replacedPix = replacePixelValue(g, [{ position: [1, 1], value: -5 }]);
    expect(replacedPix).toEqual([
      [0, 2],
      [4, -5],
    ]);

    expect(
      masking(
        [
          [10, 20],
          [30, 40],
        ],
        [
          [1, 0],
          [0.5, 1],
        ],
        { background: 0 }
      )
    ).toEqual([
      [10, 0],
      [15, 40],
    ]);
  });

  it('validates invalid arguments with clear TypeError/RangeError', () => {
    expect(() => laplacianGaussianFilter(IMG2D, 0)).toThrow(RangeError);
    expect(() => peronaMalikFilter(IMG2D, 5, { deltaT: 0.5 })).toThrow(RangeError);
    expect(() => lighter([0.2, 0.5, 0.8], 1.5)).toThrow(RangeError);
    expect(() => inverseDistanceTransform([[-1, 0]])).toThrow(RangeError);
    expect(() => pixelValue([[1, 2]], 5, 0)).toThrow(RangeError);
    expect(() => replacePixelValue([[1, 2]], [{ position: [0.5, 0], value: 3 }])).toThrow(
      TypeError
    );
    expect(() => Reflect.apply(imageTransformation, undefined, [IMG2D, 'not-fn'])).toThrow(
      TypeError
    );
  });

  it('exports all 83 #1673 public symbols from @danielsimonjr/mathts-functions', () => {
    const expected83 = [
      'iterateStructure',
      'ndLaplace',
      'prewitt',
      'uniformFilter1d',
      'maximumFilter1d',
      'minimumFilter1d',
      'rankFilter',
      'percentileFilter',
      'whiteTophat',
      'vectorizedFilter',
      'labeledSum',
      'labeledMean',
      'labeledMedian',
      'labeledVariance',
      'labeledStandardDeviation',
      'labeledMinimum',
      'labeledMaximum',
      'labeledMinimumPosition',
      'labeledMaximumPosition',
      'imhist',
      'imhist2',
      'invertimage',
      'levelmap',
      'mask',
      'replace',
      'subcolor',
      'kirsch',
      'roberts',
      'robinson3',
      'robinson5',
      'rowgrad',
      'matconv',
      'matdeconv',
      'quantfilt',
      'wiener2d',
      'rgbToHls',
      'rgbToHsv',
      'rgbToYcbcr',
      'ycbcrToRgb',
      'rgbToYiq',
      'yiqToRgb',
      'laplacianGaussianFilter',
      'nonlocalMeansFilter',
      'peronaMalikFilter',
      'rangeFilter',
      'standardDeviationFilter',
      'sharpen',
      'lighter',
      'localAdaptiveBinarize',
      'regionBinarize',
      'inpaint',
      'inverseDistanceTransform',
      'radon',
      'inverseRadon',
      'removeBackground',
      'removeAlphaChannel',
      'setAlphaChannel',
      'opening',
      'topHatTransform',
      'morphologicalBinarize',
      'morphologicalComponents',
      'selectComponents',
      'morphologicalEulerNumber',
      'morphologicalPerimeter',
      'morphologicalBranchPoints',
      'morphologicalTransform',
      'thinning',
      'skeletonTransform',
      'pruning',
      'imageSynthesize',
      'randomImage',
      'imageTake',
      'imageTrim',
      'imageTransformation',
      'imageType',
      'imageValue',
      'pixelValue',
      'imageValuePositions',
      'pixelValuePositions',
      'replaceImageValue',
      'replacePixelValue',
      'masking',
      'thumbnail',
    ];
    expect(expected83).toHaveLength(83);
    for (const sym of expected83) {
      expect(typeof Reflect.get(FunctionsNS, sym)).toBe('function');
    }
  });
});
