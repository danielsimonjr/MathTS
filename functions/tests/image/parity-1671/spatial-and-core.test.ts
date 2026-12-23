/**
 * Pinned SciPy 1.18.1 / NumPy 2.5.5 differential tests for core image utilities
 * and N-D linear / separable spatial filters (issue #1671).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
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
  convolveND,
  ndCorrelate,
  correlateND,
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
  type Image2D,
  type Image3D,
  type NDImage,
  type BoundaryMode,
} from '../../../src/index.js';

interface OracleData {
  versions: { numpy: string; scipy: string };
  inputs: {
    img1d: number[];
    img2d: Image2D;
    img3d: Image3D;
    w1d_odd: number[];
    w1d_even: number[];
    w2d_odd: Image2D;
    w2d_even: Image2D;
    w3d: Image3D;
    cm_lbl: Image2D;
    psf: Image2D;
    H_mtx: Image2D;
    X_mtx: Image2D;
  };
  gaussian1d: {
    cases: Array<{
      mode: BoundaryMode;
      order: number;
      sigma: number;
      cval: number;
      expected: number[];
    }>;
    axis0: Image2D;
    radius2: number[];
  };
  gaussian_nd: Record<string, NDImage>;
  conv_corr: Record<string, NDImage>;
  uniform: Record<string, NDImage>;
  sobel: Record<string, NDImage>;
  center_of_mass: {
    unlabeled_2d: number[];
    unlabeled_3d: number[];
    labeled_all_pos: number[];
    labeled_single_2: number[];
    labeled_multi: number[][];
  };
  psf_otf: {
    otf_real: Image2D;
    otf_imag: Image2D;
    psf_back: Image2D;
  };
  convmtx2: {
    conv_expected: Image2D;
  };
  integral: {
    upright: Image2D;
    box3: Image2D;
    integral3: Image3D;
  };
}

const oracle: OracleData = JSON.parse(
  readFileSync(new URL('./image-1671-ref.json', import.meta.url), 'utf8')
) as OracleData;

function expectNDClose(actual: unknown, expected: unknown, tol = 1e-11): void {
  if (typeof expected === 'number') {
    expect(typeof actual).toBe('number');
    const a = actual as number;
    if (Number.isNaN(expected)) {
      expect(Number.isNaN(a)).toBe(true);
    } else {
      const scale = Math.max(1, Math.abs(expected));
      expect(Math.abs(a - expected)).toBeLessThanOrEqual(tol * scale);
    }
    return;
  }
  expect(Array.isArray(actual)).toBe(true);
  const aArr = actual as unknown[];
  const eArr = expected as unknown[];
  expect(aArr.length).toBe(eArr.length);
  for (let i = 0; i < eArr.length; i++) {
    expectNDClose(aArr[i], eArr[i], tol);
  }
}

describe('image-core: padarray, psf2otf/otf2psf, integral images, centerOfMass, convmtx2', () => {
  it('padarray supports constant, replicate, symmetric, mirror, circular and pre/post/both', () => {
    const a = [10, 20, 30, 40];
    expect(padarray(a, 2, -1)).toEqual([-1, -1, 10, 20, 30, 40, -1, -1]);
    expect(padarray(a, 2, 'replicate', 'both')).toEqual([10, 10, 10, 20, 30, 40, 40, 40]);
    expect(padarray(a, 2, 'symmetric', 'both')).toEqual([20, 10, 10, 20, 30, 40, 40, 30]);
    expect(padarray(a, 2, 'mirror', 'both')).toEqual([30, 20, 10, 20, 30, 40, 30, 20]);
    expect(padarray(a, 2, 'circular', 'both')).toEqual([30, 40, 10, 20, 30, 40, 10, 20]);
    expect(padarray(a, 2, 0, 'pre')).toEqual([0, 0, 10, 20, 30, 40]);
    expect(padarray(a, 2, 0, 'post')).toEqual([10, 20, 30, 40, 0, 0]);

    const m: Image2D = [
      [1, 2],
      [3, 4],
    ];
    expect(padarray(m, [1, 2], 'replicate')).toEqual([
      [1, 1, 1, 2, 2, 2],
      [1, 1, 1, 2, 2, 2],
      [3, 3, 3, 4, 4, 4],
      [3, 3, 3, 4, 4, 4],
    ]);
    expect(padarray([], 2, 5)).toEqual([5, 5, 5, 5]);
    expect(() => padarray([1, 2, 3], 50000000)).toThrow(RangeError);
  });

  it('psf2otf and otf2psf match NumPy FFT oracle to 1e-12 and round-trip cleanly', () => {
    const otf = psf2otf(oracle.inputs.psf, [6, 7]);
    expectNDClose(otf.real, oracle.psf_otf.otf_real, 1e-12);
    expectNDClose(otf.imag, oracle.psf_otf.otf_imag, 1e-12);

    const back = otf2psf(otf, [3, 3]);
    expectNDClose(back, oracle.psf_otf.psf_back, 1e-12);
    expectNDClose(back, oracle.inputs.psf, 1e-12);

    // Real-only array passed directly to otf2psf
    const realOnly = otf2psf(otf.real, [3, 3]);
    expectNDClose(realOnly, oracle.inputs.psf, 1e-12);
  });

  it('integralImage (upright & rotated), integralBoxFilter, integralImage3, integralBoxFilter3', () => {
    const ii = integralImage(oracle.inputs.img2d);
    expectNDClose(ii, oracle.integral.upright, 1e-12);
    const box = integralBoxFilter(ii, [3, 3]);
    expectNDClose(box, oracle.integral.box3, 1e-12);

    // Rotated 45-degree integral image dimensions & values
    const rii = integralImage(
      [
        [1, 2],
        [3, 4],
      ],
      'rotated'
    );
    expect(rii.length).toBe(3);
    expect(rii[0]!.length).toBe(4);
    expect(rii[0]).toEqual([0, 0, 0, 0]);
    expect(rii[1]![1]).toBe(1);
    expect(rii[1]![2]).toBe(2);

    // 3-D integral image & integral box filter
    const ii3 = integralImage3(oracle.inputs.img3d);
    expectNDClose(ii3, oracle.integral.integral3, 1e-12);
    // Test 3x3x3 box filter on a 4x4x4 volume
    const vol4: Image3D = Array.from({ length: 4 }, (_, z) =>
      Array.from({ length: 4 }, (_, r) =>
        Array.from({ length: 4 }, (_, c) => z * 16 + r * 4 + c + 1)
      )
    );
    const iiVol = integralImage3(vol4);
    const box3d = integralBoxFilter3(iiVol, [3, 3, 3]);
    expect(box3d.length).toBe(2);
    expect(box3d[0]!.length).toBe(2);
    expect(box3d[0]![0]!.length).toBe(2);
    // Mean of 3x3x3 cube starting at (0,0,0) = center voxel (1,1,1) = 16 + 4 + 1 + 1 = 22
    expect(box3d[0]![0]![0]).toBeCloseTo(22, 12);
    expect(box3d[1]![1]![1]).toBeCloseTo(22 + 16 + 4 + 1, 12);
  });

  it('centerOfMass matches SciPy 1.18.1 across 2D, 3D, unlabeled, single label, and multi-label', () => {
    expectNDClose(centerOfMass(oracle.inputs.img2d), oracle.center_of_mass.unlabeled_2d, 1e-12);
    expectNDClose(centerOfMass(oracle.inputs.img3d), oracle.center_of_mass.unlabeled_3d, 1e-12);
    expectNDClose(
      centerOfMass(oracle.inputs.img2d, oracle.inputs.cm_lbl),
      oracle.center_of_mass.labeled_all_pos,
      1e-12
    );
    expectNDClose(
      centerOfMass(oracle.inputs.img2d, oracle.inputs.cm_lbl, 2),
      oracle.center_of_mass.labeled_single_2,
      1e-12
    );
    expectNDClose(
      centerOfMass(oracle.inputs.img2d, oracle.inputs.cm_lbl, [1, 2, 3]),
      oracle.center_of_mass.labeled_multi,
      1e-12
    );
    // Zero-mass array gives NaN coordinates
    const zCom = centerOfMass([
      [0, 0],
      [0, 0],
    ]);
    expect(zCom.every(Number.isNaN)).toBe(true);
  });

  it('convmtx2 matches full 2-D convolution under MATLAB column-major vectorization', () => {
    const H = oracle.inputs.H_mtx;
    const X = oracle.inputs.X_mtx;
    const m = X.length;
    const n = X[0]!.length;
    const T = convmtx2(H, m, n);
    const Tpair = convmtx2(H, [m, n]);
    expect(T).toEqual(Tpair);

    // Flatten X column-major: x[c * m + r] = X[r][c]
    const xVec: number[] = [];
    for (let c = 0; c < n; c++) {
      for (let r = 0; r < m; r++) xVec.push(X[r]![c]!);
    }
    const yVec = T.map((row) => row.reduce((acc, v, j) => acc + v * xVec[j]!, 0));
    const expected = oracle.convmtx2.conv_expected;
    const outH = expected.length;
    const outW = expected[0]!.length;
    for (let c = 0; c < outW; c++) {
      for (let r = 0; r < outH; r++) {
        expect(yVec[c * outH + r]).toBeCloseTo(expected[r]![c]!, 12);
      }
    }
  });
});

describe('img-spatial: Gaussian, convolve/correlate, imfilter, uniform/box, sobel, fibermetric', () => {
  it('gaussianFilter1d matches SciPy 1.18.1 across all modes, orders 0..3, axis, radius, sigma=0', () => {
    for (const c of oracle.gaussian1d.cases) {
      const res = gaussianFilter1d(oracle.inputs.img1d, c.sigma, {
        order: c.order,
        mode: c.mode,
        cval: c.cval,
      });
      expectNDClose(res, c.expected, 1e-12);
    }
    expectNDClose(
      gaussianFilter1d(oracle.inputs.img2d, 1.1, { axis: 0, mode: 'reflect' }),
      oracle.gaussian1d.axis0,
      1e-12
    );
    expectNDClose(
      gaussianFilter1d(oracle.inputs.img1d, 1.5, { radius: 2, mode: 'nearest' }),
      oracle.gaussian1d.radius2,
      1e-12
    );
    expect(gaussianFilter1d(oracle.inputs.img1d, 0)).toEqual(oracle.inputs.img1d);
  });

  it('gaussianFilter matches SciPy 1.18.1 for 2D, anisotropic derivatives, 3D, and axes subset', () => {
    expectNDClose(
      gaussianFilter(oracle.inputs.img2d, 1.25, { mode: 'reflect' }),
      oracle.gaussian_nd.iso2d,
      1e-12
    );
    expectNDClose(
      gaussianFilter(oracle.inputs.img2d, [1.0, 1.5], {
        order: [1, 2],
        mode: 'constant',
        cval: 0.25,
      }),
      oracle.gaussian_nd.aniso2d_deriv,
      1e-12
    );
    expectNDClose(
      gaussianFilter(oracle.inputs.img3d, 0.9, { mode: 'nearest' }),
      oracle.gaussian_nd.iso3d,
      1e-12
    );
    expectNDClose(
      gaussianFilter(oracle.inputs.img2d, 1.2, { axes: [1], mode: 'mirror' }),
      oracle.gaussian_nd.axes_subset,
      1e-12
    );
  });

  it('imgaussfilt and imgaussfilt3 smooth grayscale, RGB, and 3-D volumes with MATLAB defaults', () => {
    const smooth2 = imgaussfilt(oracle.inputs.img2d, 1.0);
    // MATLAB imgaussfilt uses filterSize = 2*ceil(2*sigma)+1 = 5 (radius 2), padding = 'replicate'
    const ref2 = gaussianFilter(oracle.inputs.img2d, 1.0, { mode: 'nearest', radius: 2 });
    expectNDClose(smooth2, ref2, 1e-12);

    // RGB HxWx3 support
    const rgb: Image3D = oracle.inputs.img2d.map((row) => row.map((v) => [v, v * 0.5, 10 - v]));
    const rgbSmooth = imgaussfilt(rgb, 0.8);
    expect(rgbSmooth.length).toBe(oracle.inputs.img2d.length);
    expect(rgbSmooth[0]![0]!.length).toBe(3);

    // 3-D volume
    const smooth3 = imgaussfilt3(oracle.inputs.img3d, 0.8);
    const ref3 = gaussianFilter(oracle.inputs.img3d, 0.8, { mode: 'nearest', radius: 2 });
    expectNDClose(smooth3, ref3, 1e-12);
  });

  it('ndConvolve/convolveND and ndCorrelate/correlateND match SciPy 1.18.1 across 1D, 2D, 3D', () => {
    expect(convolveND).toBe(ndConvolve);
    expect(correlateND).toBe(ndCorrelate);

    const { img1d, img2d, img3d, w1d_even, w2d_odd, w2d_even, w3d } = oracle.inputs;
    expectNDClose(
      ndCorrelate(img1d, w1d_even, { mode: 'constant', cval: 0 }),
      oracle.conv_corr.correlate_1d_even_o0,
      1e-12
    );
    expectNDClose(
      ndConvolve(img1d, w1d_even, { mode: 'constant', cval: 0 }),
      oracle.conv_corr.convolve_1d_even_o0,
      1e-12
    );
    expectNDClose(
      ndCorrelate(img1d, w1d_even, { mode: 'reflect', origin: 1 }),
      oracle.conv_corr.correlate_1d_even_o1,
      1e-12
    );
    expectNDClose(
      ndConvolve(img1d, w1d_even, { mode: 'reflect', origin: 1 }),
      oracle.conv_corr.convolve_1d_even_o1,
      1e-12
    );
    expectNDClose(
      ndCorrelate(img2d, w2d_odd, { mode: 'reflect' }),
      oracle.conv_corr.correlate_2d_odd_reflect,
      1e-12
    );
    expectNDClose(
      ndConvolve(img2d, w2d_odd, { mode: 'mirror' }),
      oracle.conv_corr.convolve_2d_odd_mirror,
      1e-12
    );
    expectNDClose(
      ndCorrelate(img2d, w2d_even, { mode: 'wrap' }),
      oracle.conv_corr.correlate_2d_even_wrap,
      1e-12
    );
    expectNDClose(
      ndConvolve(img2d, w2d_even, { mode: 'nearest' }),
      oracle.conv_corr.convolve_2d_even_nearest,
      1e-12
    );
    expectNDClose(
      ndCorrelate(img2d, w2d_odd, { mode: 'constant', cval: 2.5 }),
      oracle.conv_corr.correlate_2d_constant,
      1e-12
    );
    expectNDClose(ndConvolve(img3d, w3d, { mode: 'reflect' }), oracle.conv_corr.convolve_3d, 1e-12);
    expectNDClose(
      ndCorrelate(img3d, w3d, { mode: 'nearest' }),
      oracle.conv_corr.correlate_3d,
      1e-12
    );
  });

  it('imfilter supports corr/conv, same/full, boundary padding modes, and HxWxC color images', () => {
    const a: Image2D = [
      [1, 2],
      [3, 4],
    ];
    const k: Image2D = [
      [1, 1],
      [1, 1],
    ];
    expect(imfilter(a, k, { method: 'conv', outputSize: 'full', padding: 0 })).toEqual([
      [1, 3, 2],
      [4, 10, 6],
      [3, 7, 4],
    ]);
    // Symmetric boundary correlation with odd kernel matches SciPy reflect
    expectNDClose(
      imfilter(oracle.inputs.img2d, oracle.inputs.w2d_odd, { padding: 'symmetric' }),
      oracle.conv_corr.correlate_2d_odd_reflect,
      1e-12
    );
    // Multi-channel RGB with 2-D kernel
    const rgb: Image3D = a.map((row) => row.map((v) => [v, v * 2, v * 3]));
    const filtRgb = imfilter(rgb, [[2]], { padding: 'replicate' }) as Image3D;
    expect(filtRgb[1]![1]).toEqual([8, 16, 24]);
  });

  it('uniformFilter, imboxfilt, and imboxfilt3 match SciPy 1.18.1 and running-sum semantics', () => {
    const { img1d, img2d, img3d } = oracle.inputs;
    expectNDClose(
      uniformFilter(img1d, 3, { mode: 'reflect' }),
      oracle.uniform.u1d_s3_reflect,
      1e-12
    );
    expectNDClose(
      uniformFilter(img1d, 4, { mode: 'constant', cval: 1.0 }),
      oracle.uniform.u1d_s4_constant,
      1e-12
    );
    expectNDClose(
      uniformFilter(img2d, 3, { mode: 'nearest' }),
      oracle.uniform.u2d_s3_nearest,
      1e-12
    );
    expectNDClose(
      uniformFilter(img2d, [2, 4], { mode: 'wrap' }),
      oracle.uniform.u2d_s2x4_wrap,
      1e-12
    );
    expectNDClose(uniformFilter(img3d, 2, { mode: 'mirror' }), oracle.uniform.u3d_s2_mirror, 1e-12);

    // imboxfilt default padding = 'replicate' === SciPy 'nearest'
    expectNDClose(imboxfilt(img2d, 3), oracle.uniform.u2d_s3_nearest, 1e-12);
    // Custom normalizationFactor = 1 gives exact window sums
    const sums = imboxfilt(
      [
        [1, 1],
        [1, 1],
      ],
      3,
      { normalizationFactor: 1 }
    );
    expect(sums).toEqual([
      [9, 9],
      [9, 9],
    ]);
    // 3-D box filter on constant volume preserves value
    const ones3: Image3D = Array.from({ length: 3 }, () =>
      Array.from({ length: 3 }, () => [5, 5, 5])
    );
    expectNDClose(imboxfilt3(ones3, 3), ones3, 1e-12);
  });

  it('sobel matches SciPy 1.18.1 along every axis and supports Mathcad magnitude mode', () => {
    const { img2d, img3d } = oracle.inputs;
    expectNDClose(
      sobel(img2d, { axis: 0, mode: 'reflect' }),
      oracle.sobel.sobel_2d_ax0_reflect,
      1e-12
    );
    expectNDClose(
      sobel(img2d, { axis: 1, mode: 'reflect' }),
      oracle.sobel.sobel_2d_ax1_reflect,
      1e-12
    );
    expectNDClose(
      sobel(img2d, { axis: 0, mode: 'constant', cval: 0 }),
      oracle.sobel.sobel_2d_ax0_const,
      1e-12
    );
    expectNDClose(
      sobel(img3d, { axis: 2, mode: 'nearest' }),
      oracle.sobel.sobel_3d_ax2_nearest,
      1e-12
    );

    const mag = sobel(img2d, { axis: 'magnitude', mode: 'reflect' }) as Image2D;
    const gx = oracle.sobel.sobel_2d_ax1_reflect as Image2D;
    const gy = oracle.sobel.sobel_2d_ax0_reflect as Image2D;
    for (let r = 0; r < img2d.length; r++) {
      for (let c = 0; c < img2d[0]!.length; c++) {
        expect(mag[r]![c]).toBeCloseTo(Math.hypot(gx[r]![c]!, gy[r]![c]!), 12);
      }
    }
  });

  it('maxhessiannorm and fibermetric detect bright and dark tubular lines', () => {
    // Bright horizontal ridge in a 15x15 image
    const ridge: Image2D = Array.from({ length: 15 }, (_, r) =>
      Array.from({ length: 15 }, () => Math.exp(-0.5 * Math.pow((r - 7) / 1.5, 2)))
    );
    const hNorm = maxhessiannorm(ridge);
    expect(hNorm).toBeGreaterThan(0);

    const vessel = fibermetric(ridge, [4, 6], { objectPolarity: 'bright' });
    // Center ridge row should have much higher vesselness than background rows
    expect(vessel[7]![7]!).toBeGreaterThan(0.5);
    expect(vessel[7]![7]!).toBeGreaterThan(vessel[0]![7]! + 0.3);

    // Inverted (dark) ridge detected with objectPolarity: 'dark'
    const darkRidge: Image2D = ridge.map((row) => row.map((v) => 1 - v));
    const darkVessel = fibermetric(darkRidge, 4, { objectPolarity: 'dark' });
    expect(darkVessel[7]![7]!).toBeGreaterThan(darkVessel[0]![7]!);
  });
});
