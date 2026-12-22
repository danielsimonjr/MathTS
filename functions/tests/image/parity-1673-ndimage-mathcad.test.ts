/**
 * Differential oracle and edge-case tests for #1673 (`FN-IMG-1-p3`):
 * 19 SciPy `scipy.ndimage` rows and 22 Mathcad image-processing rows.
 */

import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  imhist,
  imhist2,
  invertimage,
  iterateStructure,
  kirsch,
  labeledMaximum,
  labeledMaximumPosition,
  labeledMean,
  labeledMedian,
  labeledMinimum,
  labeledMinimumPosition,
  labeledStandardDeviation,
  labeledSum,
  labeledVariance,
  levelmap,
  mask,
  matconv,
  matdeconv,
  maximumFilter1d,
  minimumFilter1d,
  ndLaplace,
  percentileFilter,
  prewitt,
  quantfilt,
  rankFilter,
  replace,
  rgbToHls,
  rgbToHsv,
  rgbToYcbcr,
  rgbToYiq,
  roberts,
  robinson3,
  robinson5,
  rowgrad,
  subcolor,
  uniformFilter1d,
  vectorizedFilter,
  whiteTophat,
  wiener2d,
  ycbcrToRgb,
  yiqToRgb,
  type ImgP3BoundaryMode,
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
    if (x === 'NaN') return Number.NaN;
    if (typeof x !== 'number') throw new Error('Expected number element');
    return x;
  });
}

function asNum2D(val: unknown): number[][] {
  if (!Array.isArray(val)) throw new Error('Expected number[][]');
  return val.map((row) => asNumArray(row));
}

function asBool2D(val: unknown): boolean[][] {
  if (!Array.isArray(val)) throw new Error('Expected boolean[][]');
  return val.map((row) => {
    if (!Array.isArray(row)) throw new Error('Expected boolean[]');
    return row.map((b) => {
      if (typeof b !== 'boolean') throw new Error('Expected boolean');
      return b;
    });
  });
}

function expectCloseRecursive(actual: unknown, expected: unknown, tol = 1e-12): void {
  if (expected === 'NaN') {
    expect(typeof actual).toBe('number');
    expect(Number.isNaN(actual)).toBe(true);
    return;
  }
  if (typeof expected === 'number') {
    expect(typeof actual).toBe('number');
    const a = typeof actual === 'number' ? actual : Number.NaN;
    if (Number.isNaN(expected)) {
      expect(Number.isNaN(a)).toBe(true);
    } else {
      const scale = Math.max(1, Math.abs(expected));
      expect(Math.abs(a - expected)).toBeLessThanOrEqual(tol * scale);
    }
    return;
  }
  if (typeof expected === 'boolean') {
    expect(actual).toBe(expected);
    return;
  }
  expect(Array.isArray(actual)).toBe(true);
  expect(Array.isArray(expected)).toBe(true);
  if (Array.isArray(actual) && Array.isArray(expected)) {
    expect(actual.length).toBe(expected.length);
    for (let i = 0; i < expected.length; i += 1) {
      expectCloseRecursive(actual[i], expected[i], tol);
    }
  }
}

const SCIPY_REF = getProp(REF_RAW, 'scipy');
const MATHCAD_REF = getProp(REF_RAW, 'mathcad');
const ARR1D = asNumArray(getProp(SCIPY_REF, 'arr1d'));
const IMG2D = asNum2D(getProp(SCIPY_REF, 'img2d'));
const IMG5 = asNum2D(getProp(SCIPY_REF, 'img5'));
const LBL2D = asNum2D(getProp(SCIPY_REF, 'lbl2d'));
const CROSS = asBool2D(getProp(SCIPY_REF, 'cross'));

describe('parity #1673: SciPy ndimage filters and structure iteration (19 rows)', () => {
  it('iterateStructure matches SciPy for iterations=1, 2 (with origin), and 3', () => {
    expect(iterateStructure(CROSS, 1)).toEqual(CROSS);
    const [s2, o2] = iterateStructure(CROSS, 2, [1, -1]);
    const ref2 = getProp(SCIPY_REF, 'iterateStructure_2_origin');
    expect(s2).toEqual(getProp(ref2, 'structure'));
    expect(o2).toEqual(getProp(ref2, 'origin'));
    expect(iterateStructure(CROSS, 3)).toEqual(getProp(SCIPY_REF, 'iterateStructure_3'));
  });

  it('ndLaplace matches scipy.ndimage.laplace across boundary modes and axis subsets', () => {
    expectCloseRecursive(ndLaplace(IMG2D), getProp(SCIPY_REF, 'ndLaplace_reflect'));
    expectCloseRecursive(
      ndLaplace(IMG2D, { mode: 'constant', cval: 1 }),
      getProp(SCIPY_REF, 'ndLaplace_constant')
    );
    expectCloseRecursive(
      ndLaplace(IMG2D, { mode: 'reflect', axes: [0] }),
      getProp(SCIPY_REF, 'ndLaplace_axis0')
    );
  });

  it('prewitt matches scipy.ndimage.prewitt and Mathcad gradient magnitude mode', () => {
    expectCloseRecursive(prewitt(IMG2D), getProp(SCIPY_REF, 'prewitt_axis_neg1'));
    expectCloseRecursive(prewitt(IMG2D, { axis: 0 }), getProp(SCIPY_REF, 'prewitt_axis_0'));
    expectCloseRecursive(
      prewitt(IMG2D, { magnitude: true }),
      getProp(SCIPY_REF, 'prewitt_magnitude')
    );
  });

  it('uniformFilter1d, maximumFilter1d, and minimumFilter1d match SciPy across all 5 boundary modes', () => {
    const modes: readonly ImgP3BoundaryMode[] = [
      'reflect',
      'constant',
      'nearest',
      'mirror',
      'wrap',
    ];
    const u1dRef = getProp(SCIPY_REF, 'uniformFilter1d_modes');
    const maxRef = getProp(SCIPY_REF, 'maximumFilter1d_modes');
    const minRef = getProp(SCIPY_REF, 'minimumFilter1d_modes');

    for (const mode of modes) {
      expectCloseRecursive(uniformFilter1d(ARR1D, 3, { mode, cval: -1 }), getProp(u1dRef, mode));
      expectCloseRecursive(maximumFilter1d(ARR1D, 3, { mode, cval: -1 }), getProp(maxRef, mode));
      expectCloseRecursive(minimumFilter1d(ARR1D, 3, { mode, cval: 10 }), getProp(minRef, mode));
    }

    expectCloseRecursive(
      uniformFilter1d(ARR1D, 4, { mode: 'constant', cval: -1, origin: -1 }),
      getProp(SCIPY_REF, 'uniformFilter1d_even_origin')
    );
    expectCloseRecursive(
      uniformFilter1d(IMG2D, 3, { axis: 0, mode: 'mirror' }),
      getProp(SCIPY_REF, 'uniformFilter1d_2d_axis0')
    );
  });

  it('rankFilter and percentileFilter match SciPy for positive/negative rank, percentile, and footprints', () => {
    expectCloseRecursive(rankFilter(IMG2D, -1, { size: 3 }), getProp(SCIPY_REF, 'rankFilter_neg1'));
    expectCloseRecursive(
      rankFilter(IMG2D, 2, { footprint: CROSS, mode: 'nearest' }),
      getProp(SCIPY_REF, 'rankFilter_2_footprint')
    );
    expectCloseRecursive(
      percentileFilter(IMG2D, 25, { size: 3 }),
      getProp(SCIPY_REF, 'percentileFilter_25')
    );
    expectCloseRecursive(
      percentileFilter(IMG2D, -20, { size: 3 }),
      getProp(SCIPY_REF, 'percentileFilter_neg20')
    );
    expectCloseRecursive(
      percentileFilter(IMG2D, 100, { footprint: CROSS }),
      getProp(SCIPY_REF, 'percentileFilter_100')
    );
  });

  it('whiteTophat matches SciPy with size, footprint, and non-flat structure', () => {
    expectCloseRecursive(whiteTophat(IMG5, { size: 3 }), getProp(SCIPY_REF, 'whiteTophat_size3'));
    expectCloseRecursive(
      whiteTophat(IMG5, { footprint: CROSS }),
      getProp(SCIPY_REF, 'whiteTophat_footprint')
    );
    const nonflat = [
      [0, 1, 0],
      [1, 2, 1],
      [0, 1, 0],
    ];
    expectCloseRecursive(
      whiteTophat(IMG5, { structure: nonflat }),
      getProp(SCIPY_REF, 'whiteTophat_structure')
    );
  });

  it('vectorizedFilter matches SciPy in reflect and valid modes', () => {
    const meanFn = (w: number[]): number => w.reduce((a, b) => a + b, 0) / w.length;
    expectCloseRecursive(
      vectorizedFilter(IMG2D, meanFn, { size: 3, mode: 'reflect' }),
      getProp(SCIPY_REF, 'vectorizedFilter_reflect')
    );
    expectCloseRecursive(
      vectorizedFilter(IMG2D, meanFn, { size: 3, mode: 'valid' }),
      getProp(SCIPY_REF, 'vectorizedFilter_valid')
    );
  });

  it('all 9 labeled reductions match scipy.ndimage across labels=undefined, index=undefined, scalar, and list', () => {
    const ref = getProp(SCIPY_REF, 'labeled');

    expectCloseRecursive(labeledSum(IMG2D), getProp(ref, 'sum_none'));
    expectCloseRecursive(labeledSum(IMG2D, LBL2D), getProp(ref, 'sum_lbl_none'));
    expectCloseRecursive(labeledSum(IMG2D, LBL2D, 1), getProp(ref, 'sum_lbl_1'));
    expectCloseRecursive(labeledSum(IMG2D, LBL2D, [1, 2, 3, 99]), getProp(ref, 'sum_lbl_list'));

    expectCloseRecursive(labeledMean(IMG2D), getProp(ref, 'mean_none'));
    expectCloseRecursive(labeledMean(IMG2D, LBL2D), getProp(ref, 'mean_lbl_none'));
    expectCloseRecursive(labeledMean(IMG2D, LBL2D, [1, 2, 3, 99]), getProp(ref, 'mean_lbl_list'));

    expectCloseRecursive(labeledMedian(IMG2D), getProp(ref, 'median_none'));
    expectCloseRecursive(labeledMedian(IMG2D, LBL2D), getProp(ref, 'median_lbl_none'));
    expectCloseRecursive(
      labeledMedian(IMG2D, LBL2D, [1, 2, 3, 99]),
      getProp(ref, 'median_lbl_list')
    );

    expectCloseRecursive(labeledVariance(IMG2D), getProp(ref, 'variance_none'));
    expectCloseRecursive(labeledVariance(IMG2D, LBL2D), getProp(ref, 'variance_lbl_none'));
    expectCloseRecursive(
      labeledVariance(IMG2D, LBL2D, [1, 2, 3, 99]),
      getProp(ref, 'variance_lbl_list')
    );

    expectCloseRecursive(labeledStandardDeviation(IMG2D), getProp(ref, 'std_none'));
    expectCloseRecursive(labeledStandardDeviation(IMG2D, LBL2D), getProp(ref, 'std_lbl_none'));
    expectCloseRecursive(
      labeledStandardDeviation(IMG2D, LBL2D, [1, 2, 3, 99]),
      getProp(ref, 'std_lbl_list')
    );

    expectCloseRecursive(labeledMinimum(IMG2D), getProp(ref, 'min_none'));
    expectCloseRecursive(labeledMinimum(IMG2D, LBL2D), getProp(ref, 'min_lbl_none'));
    expectCloseRecursive(labeledMinimum(IMG2D, LBL2D, [1, 2, 3]), getProp(ref, 'min_lbl_list'));

    expectCloseRecursive(labeledMaximum(IMG2D), getProp(ref, 'max_none'));
    expectCloseRecursive(labeledMaximum(IMG2D, LBL2D), getProp(ref, 'max_lbl_none'));
    expectCloseRecursive(labeledMaximum(IMG2D, LBL2D, [1, 2, 3]), getProp(ref, 'max_lbl_list'));

    expect(labeledMinimumPosition(IMG2D)).toEqual(getProp(ref, 'min_pos_none'));
    expect(labeledMinimumPosition(IMG2D, LBL2D)).toEqual(getProp(ref, 'min_pos_lbl_none'));
    expect(labeledMinimumPosition(IMG2D, LBL2D, [1, 2, 3])).toEqual(
      getProp(ref, 'min_pos_lbl_list')
    );

    expect(labeledMaximumPosition(IMG2D)).toEqual(getProp(ref, 'max_pos_none'));
    expect(labeledMaximumPosition(IMG2D, LBL2D)).toEqual(getProp(ref, 'max_pos_lbl_none'));
    expect(labeledMaximumPosition(IMG2D, LBL2D, [1, 2, 3])).toEqual(
      getProp(ref, 'max_pos_lbl_list')
    );
  });
});

describe('parity #1673: Mathcad histograms, pixel transforms, edge kernels, deconvolution, filters, and colour spaces (22 rows)', () => {
  it('imhist and imhist2 match NumPy histogram / histogram2d', () => {
    const h1 = imhist(IMG2D, 4, [0, 6]);
    const ref1 = getProp(MATHCAD_REF, 'imhist');
    expect(h1.counts).toEqual(getProp(ref1, 'counts'));
    expectCloseRecursive(h1.edges, getProp(ref1, 'edges'));

    const transposed = IMG2D[0]?.map((_, c) => IMG2D.map((row) => row[c] ?? 0)) ?? [];
    const h2 = imhist2(
      IMG2D,
      transposed,
      [3, 2],
      [
        [0, 6],
        [0, 6],
      ]
    );
    const ref2 = getProp(MATHCAD_REF, 'imhist2');
    expect(h2.counts).toEqual(getProp(ref2, 'counts'));
    expectCloseRecursive(h2.xEdges, getProp(ref2, 'xEdges'));
    expectCloseRecursive(h2.yEdges, getProp(ref2, 'yEdges'));
  });

  it('invertimage, levelmap, mask, replace, and subcolor transform pixels accurately', () => {
    expectCloseRecursive(
      invertimage([
        [0, 0.25],
        [0.75, 1],
      ]),
      [
        [1, 0.75],
        [0.25, 0],
      ]
    );
    expect(
      invertimage([
        [0, 100],
        [200, 255],
      ])
    ).toEqual([
      [255, 155],
      [55, 0],
    ]);
    expect(
      levelmap(
        [
          [0, 1],
          [2, 5],
        ],
        [10, 20, 30, 40]
      )
    ).toEqual([
      [10, 20],
      [30, 40],
    ]);
    expect(
      mask(
        [
          [10, 20],
          [30, 40],
        ],
        [
          [1, 0],
          [0, 1],
        ],
        -1
      )
    ).toEqual([
      [10, -1],
      [-1, 40],
    ]);
    expect(
      replace(
        [
          [1, 2.05],
          [2, 3],
        ],
        2,
        9,
        0.1
      )
    ).toEqual([
      [1, 9],
      [9, 3],
    ]);
    expect(
      subcolor(
        [
          [10, 50],
          [100, 200],
        ],
        40,
        120,
        0
      )
    ).toEqual([
      [10, 0],
      [0, 200],
    ]);
  });

  it('kirsch, roberts, robinson3, robinson5, and rowgrad match SciPy correlate references', () => {
    expectCloseRecursive(kirsch(IMG2D), getProp(MATHCAD_REF, 'kirsch'));
    expectCloseRecursive(robinson3(IMG2D), getProp(MATHCAD_REF, 'robinson3'));
    expectCloseRecursive(robinson5(IMG2D), getProp(MATHCAD_REF, 'robinson5'));
    expectCloseRecursive(rowgrad(IMG2D), getProp(MATHCAD_REF, 'rowgrad'));

    const step = [
      [0, 0, 1],
      [0, 0, 1],
      [0, 0, 1],
    ];
    const rob = roberts(step, { mode: 'nearest' });
    expectCloseRecursive(rob[0]?.[1], Math.SQRT2);
    expectCloseRecursive(rob[0]?.[0], 0);
  });

  it('matconv matches scipy.signal.convolve2d and matdeconv recovers blurred images', () => {
    const ker = asNum2D(getProp(MATHCAD_REF, 'conv_kernel'));
    expectCloseRecursive(
      matconv(IMG2D, ker, { mode: 'full' }),
      getProp(MATHCAD_REF, 'matconv_full')
    );
    expectCloseRecursive(
      matconv(IMG2D, ker, { mode: 'same' }),
      getProp(MATHCAD_REF, 'matconv_same')
    );
    expectCloseRecursive(
      matconv(IMG2D, ker, { mode: 'valid' }),
      getProp(MATHCAD_REF, 'matconv_valid')
    );

    const impulse: number[][] = Array.from({ length: 9 }, (_, r) =>
      Array.from({ length: 9 }, (_, c) => (r === 4 && c === 4 ? 10 : 0))
    );
    const psf = [
      [0.05, 0.1, 0.05],
      [0.1, 0.4, 0.1],
      [0.05, 0.1, 0.05],
    ];
    const blurred = matconv(impulse, psf, { mode: 'same' });
    const restored = matdeconv(blurred, psf, { reg: 1e-8 });
    expect(restored[4]?.[4] ?? 0).toBeCloseTo(10, 3);
    expect(Math.abs(restored[0]?.[0] ?? 0)).toBeLessThan(1e-3);
  });

  it('quantfilt and wiener2d match NumPy/SciPy references to 1e-12', () => {
    expectCloseRecursive(
      quantfilt(IMG2D, 0.25, { size: 3 }),
      getProp(MATHCAD_REF, 'quantfilt_q25')
    );
    expectCloseRecursive(wiener2d(IMG5, 3), getProp(MATHCAD_REF, 'wiener2d_auto'));
    expectCloseRecursive(wiener2d(IMG5, 3, 0.5), getProp(MATHCAD_REF, 'wiener2d_noise'));
  });

  it('rgbToHls, rgbToHsv, rgbToYcbcr, ycbcrToRgb, rgbToYiq, yiqToRgb match colorsys/SymPy BT.601', () => {
    const samples = asNum2D(getProp(MATHCAD_REF, 'rgb_samples'));
    const hlsRef = asNum2D(getProp(MATHCAD_REF, 'rgb_to_hls'));
    const hsvRef = asNum2D(getProp(MATHCAD_REF, 'rgb_to_hsv'));
    const yiqRef = asNum2D(getProp(MATHCAD_REF, 'rgb_to_yiq'));
    const yiqBackRef = asNum2D(getProp(MATHCAD_REF, 'yiq_to_rgb'));
    const ycbcrRef = asNum2D(getProp(MATHCAD_REF, 'rgb_to_ycbcr_unit'));

    for (let i = 0; i < samples.length; i += 1) {
      const s = samples[i] ?? [0, 0, 0];
      const triplet: readonly [number, number, number] = [s[0] ?? 0, s[1] ?? 0, s[2] ?? 0];
      expectCloseRecursive(rgbToHls(triplet), hlsRef[i]);
      expectCloseRecursive(rgbToHsv(triplet), hsvRef[i]);
      expectCloseRecursive(rgbToYiq(triplet), yiqRef[i]);
      expectCloseRecursive(yiqToRgb(rgbToYiq(triplet)), yiqBackRef[i]);
      expectCloseRecursive(rgbToYcbcr(triplet), ycbcrRef[i]);
      expectCloseRecursive(ycbcrToRgb(rgbToYcbcr(triplet)), triplet);

      // Verify 8-bit BT.601 studio round-trip
      const rgb8: readonly [number, number, number] = [
        triplet[0] * 255,
        triplet[1] * 255,
        triplet[2] * 255,
      ];
      expectCloseRecursive(
        ycbcrToRgb(rgbToYcbcr(rgb8, { range: '8bit' }), { range: '8bit' }),
        rgb8,
        1e-11
      );
    }

    // Verify 3-D image support
    const img3d = [
      [
        [0.2, 0.5, 0.8],
        [0.9, 0.25, 0.1],
      ],
    ];
    expectCloseRecursive(rgbToHls(img3d), [[hlsRef[0], hlsRef[3]]]);
    expectCloseRecursive(ycbcrToRgb(rgbToYcbcr(img3d)), img3d);
  });

  it('rejects empty, NaN/Inf, and invalid-type inputs with clear TypeError/RangeError', () => {
    expect(() => Reflect.apply(ndLaplace, undefined, ['bad'])).toThrow(TypeError);
    expect(() => ndLaplace([[Number.NaN, 1]])).toThrow(RangeError);
    expect(() => uniformFilter1d([1, Number.POSITIVE_INFINITY], 3)).toThrow(RangeError);
    expect(() => uniformFilter1d([1, 2, 3], 0)).toThrow(RangeError);
    expect(() => rankFilter(IMG2D, 99, { size: 3 })).toThrow(RangeError);
    expect(() => percentileFilter(IMG2D, 150, { size: 3 })).toThrow(RangeError);
    expect(() => imhist([])).toThrow(RangeError);
    expect(() => matdeconv(IMG2D, [[1]], { reg: -1 })).toThrow(RangeError);
    expect(() => quantfilt(IMG2D, 1.5)).toThrow(RangeError);
    expect(() => Reflect.apply(rgbToHls, undefined, ['not-a-color'])).toThrow(TypeError);
    expect(() => labeledSum(IMG2D, undefined, 1)).toThrow(RangeError);
  });
});
