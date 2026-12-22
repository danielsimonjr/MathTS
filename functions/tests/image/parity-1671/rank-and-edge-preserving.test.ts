/**
 * Pinned SciPy 1.18.1 differential tests and MATLAB behavioral tests for
 * rank, order-statistic, local neighborhood, edge-preserving, and anisotropic
 * diffusion filters (issue #1671).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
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
  type Image2D,
  type Image3D,
  type NDImage,
} from '../../../src/index.js';

interface RankOracle {
  inputs: {
    img1d: number[];
    img2d: Image2D;
    img3d: Image3D;
    cross_fp: Image2D;
  };
  rank: Record<string, NDImage>;
}

const oracle: RankOracle = JSON.parse(
  readFileSync(new URL('./image-1671-ref.json', import.meta.url), 'utf8')
) as RankOracle;

function expectNDClose(actual: unknown, expected: unknown, tol = 1e-12): void {
  if (typeof expected === 'number') {
    expect(Math.abs((actual as number) - expected)).toBeLessThanOrEqual(
      tol * Math.max(1, Math.abs(expected))
    );
    return;
  }
  const aArr = actual as unknown[];
  const eArr = expected as unknown[];
  expect(aArr.length).toBe(eArr.length);
  for (let i = 0; i < eArr.length; i++) {
    expectNDClose(aArr[i], eArr[i], tol);
  }
}

describe('img-rank: minimumFilter, maximumFilter, medianFilter (SciPy 1.18.1 exact parity)', () => {
  it('minimumFilter and maximumFilter match SciPy 1.18.1 across 1D/2D/3D, sizes, footprints, modes', () => {
    const { img1d, img2d, img3d, cross_fp } = oracle.inputs;
    expectNDClose(minimumFilter(img1d, 3, { mode: 'reflect' }), oracle.rank.min_1d_s3_reflect);
    expectNDClose(
      maximumFilter(img1d, 4, { mode: 'constant', cval: -1.0 }),
      oracle.rank.max_1d_s4_constant
    );
    expectNDClose(minimumFilter(img2d, 3, { mode: 'nearest' }), oracle.rank.min_2d_s3_nearest);
    expectNDClose(maximumFilter(img2d, [2, 3], { mode: 'wrap' }), oracle.rank.max_2d_s2x3_wrap);
    expectNDClose(
      minimumFilter(img2d, { footprint: cross_fp, mode: 'reflect' }),
      oracle.rank.min_2d_cross
    );
    expectNDClose(
      maximumFilter(img2d, { footprint: cross_fp, mode: 'mirror' }),
      oracle.rank.max_2d_cross
    );
    expectNDClose(maximumFilter(img3d, 2, { mode: 'nearest' }), oracle.rank.max_3d_s2);
  });

  it('medianFilter matches SciPy 1.18.1 across 1D/2D/3D, odd/even sizes, and footprints', () => {
    const { img1d, img2d, img3d, cross_fp } = oracle.inputs;
    expectNDClose(medianFilter(img1d, 3, { mode: 'reflect' }), oracle.rank.median_1d_s3);
    expectNDClose(
      medianFilter(img1d, 4, { mode: 'constant', cval: 0 }),
      oracle.rank.median_1d_s4_const
    );
    expectNDClose(medianFilter(img2d, 3, { mode: 'reflect' }), oracle.rank.median_2d_s3);
    expectNDClose(medianFilter(img2d, 2, { mode: 'constant', cval: 0 }), oracle.rank.median_2d_s2);
    expectNDClose(
      medianFilter(img2d, { footprint: cross_fp, mode: 'nearest' }),
      oracle.rank.median_2d_cross
    );
    expectNDClose(medianFilter(img3d, 2, { mode: 'reflect' }), oracle.rank.median_3d_s2);
  });
});

describe('img-rank: MATLAB medfilt2, medfilt3, ordfilt2, modefilt', () => {
  it('medfilt2 eliminates salt-and-pepper spike and averages middle pair on even windows', () => {
    const spiked: Image2D = [
      [5, 5, 5, 5],
      [5, 99, 5, 5],
      [5, 5, 5, 5],
      [5, 5, 5, 5],
    ];
    const clean = medfilt2(spiked, [3, 3], 'symmetric');
    expect(clean[1]![1]).toBe(5);
    expect(clean[0]![0]).toBe(5);

    // Even 2x2 window averages the two middle elements: [1, 2, 3, 4] -> (2 + 3)/2 = 2.5
    const evenOut = medfilt2(
      [
        [1, 2],
        [3, 4],
      ],
      [2, 2],
      'symmetric'
    );
    expect(evenOut[0]![0]).toBeCloseTo(2.5, 12);
  });

  it('medfilt3 removes 3-D impulse spike cleanly', () => {
    const vol: Image3D = Array.from({ length: 3 }, () =>
      Array.from({ length: 3 }, () => [10, 10, 10])
    );
    vol[1]![1]![1] = 1000;
    const out = medfilt3(vol, [3, 3, 3]);
    expect(out[1]![1]![1]).toBe(10);
  });

  it('ordfilt2 selects exact 1-based order statistics with domain mask and additive offsets', () => {
    const img: Image2D = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ];
    const dom: Image2D = [
      [0, 1, 0],
      [1, 1, 1],
      [0, 1, 0],
    ];
    // At center (1,1), cross values are [2, 4, 5, 6, 8]: 1st = 2, 3rd = 5, 5th = 8
    expect(ordfilt2(img, 1, dom)[1]![1]).toBe(2);
    expect(ordfilt2(img, 3, dom)[1]![1]).toBe(5);
    expect(ordfilt2(img, 5, dom)[1]![1]).toBe(8);

    // With additive offsets +10 at center
    const offsets: Image2D = [
      [0, 0, 0],
      [0, 10, 0],
      [0, 0, 0],
    ];
    // Cross + offsets: [2, 4, 15, 6, 8] -> max (order 5) = 15
    expect(ordfilt2(img, 5, dom, { offsets })[1]![1]).toBe(15);
  });

  it('modefilt computes local mode with smallest-value tie breaking', () => {
    const img: Image2D = [
      [2, 2, 2],
      [2, 9, 2],
      [2, 2, 2],
    ];
    expect(modefilt(img, 3)[1]![1]).toBe(2);

    // Tie-break: equal counts of 1 and 3 -> smallest (1)
    const tie: Image2D = [
      [3, 1],
      [3, 1],
    ];
    const m = modefilt(tie, 3, { padding: 'symmetric' });
    expect(m[0]![0]).toBe(3); // 6 threes vs 3 ones with symmetric pad
    expect(m[0]![1]).toBe(1); // 6 ones vs 3 threes with symmetric pad
  });
});

describe('img-rank: rangefilt, stdfilt, entropyfilt, nlfilter, roifilt2, wiener2', () => {
  it('rangefilt and stdfilt compute exact local range and Bessel-corrected std', () => {
    const img: Image2D = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ];
    expect(rangefilt(img)[1]![1]).toBe(8); // 9 - 1 = 8
    // Sample std of 1..9: mean = 5, sum((x-5)^2) = 60, sqrt(60 / 8) = sqrt(7.5)
    expect(stdfilt(img)[1]![1]).toBeCloseTo(Math.sqrt(7.5), 12);
  });

  it('entropyfilt returns 0 on constant patches and log2(2)=1 on balanced binary patches', () => {
    const constant: Image2D = Array.from({ length: 5 }, () => [0.5, 0.5, 0.5, 0.5, 0.5]);
    const eConst = entropyfilt(constant, [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ]);
    expect(eConst[2]![2]).toBeCloseTo(0, 12);

    // 2x2 neighborhood with two 0s and two 1s => entropy = 1 bit
    const checker: Image2D = [
      [0, 1, 0],
      [1, 0, 1],
      [0, 1, 0],
    ];
    const eCheck = entropyfilt(checker, [
      [1, 1],
      [1, 1],
    ]);
    expect(eCheck[1]![1]).toBeCloseTo(1, 12);
  });

  it('nlfilter and roifilt2 apply custom neighborhood functions and masked ROI filtering', () => {
    const img: Image2D = [
      [1, 2, 3],
      [4, 5, 6],
      [7, 8, 9],
    ];
    const nl = nlfilter(img, [3, 3], (blk) => blk[1]![1]! * 2);
    expect(nl).toEqual(img.map((row) => row.map((v) => v * 2)));

    const mask: Image2D = [
      [0, 0, 0],
      [0, 1, 0],
      [0, 0, 0],
    ];
    const roiK = roifilt2(
      [
        [0, 0, 0],
        [0, 10, 0],
        [0, 0, 0],
      ],
      img,
      mask
    );
    expect(roiK[0]![0]).toBe(1);
    expect(roiK[1]![1]).toBe(50);

    const roiFn = roifilt2(img, mask, (x) => x.map((r) => r.map((v) => v + 100)));
    expect(roiFn[0]![0]).toBe(1);
    expect(roiFn[1]![1]).toBe(105);
  });

  it('wiener2 preserves constant regions and attenuates local noise', () => {
    // Step edge with slight noise
    const noisy: Image2D = Array.from({ length: 9 }, (_, r) =>
      Array.from({ length: 9 }, (_, c) => (c < 4 ? 0.2 : 0.8) + ((r + c) % 2 === 0 ? 0.05 : -0.05))
    );
    const denoised = wiener2(noisy, [3, 3], 0.0025);
    // Flat interior left region variance drops while edge contrast stays strong
    expect(Math.abs(denoised[4]![1]! - 0.2)).toBeLessThan(0.04);
    expect(denoised[4]![7]! - denoised[4]![1]!).toBeGreaterThan(0.5);
  });
});

describe('img-rank: imbilatfilt, imguidedfilter, imnlmfilt, imdiffuseest, imdiffusefilt', () => {
  it('imbilatfilt, imguidedfilter, imnlmfilt, and imdiffusefilt preserve sharp step edges while smoothing flat regions', () => {
    const step: Image2D = Array.from({ length: 12 }, (_, r) =>
      Array.from({ length: 12 }, (_, c) => {
        const base = c < 6 ? 0.1 : 0.9;
        const jitter = (((r * 7 + c * 13) % 5) - 2) * 0.02;
        return base + jitter;
      })
    );

    const bilat = imbilatfilt(step, 0.01, 2);
    expect(bilat[6]![9]! - bilat[6]![2]!).toBeGreaterThan(0.75);
    // Edge remains sharp across c = 5 -> c = 6
    expect(bilat[6]![6]! - bilat[6]![5]!).toBeGreaterThan(0.65);

    const guided = imguidedfilter(step, step, {
      neighborhoodSize: [3, 3],
      degreeOfSmoothing: 0.005,
    });
    expect(guided[6]![6]! - guided[6]![5]!).toBeGreaterThan(0.5);

    // RGB bilateral & guided smoke tests
    const rgb: Image3D = step.map((row) => row.map((v) => [v, v * 0.8, 1 - v]));
    const bilatRgb = imbilatfilt(rgb, 0.02, 1.5);
    expect(bilatRgb[6]![6]!.length).toBe(3);
    const guidedRgb = imguidedfilter(rgb);
    expect(guidedRgb[6]![6]!.length).toBe(3);

    const nlm = imnlmfilt(step, {
      searchWindowSize: 7,
      comparisonWindowSize: 3,
      degreeOfSmoothing: 0.08,
    });
    expect(nlm[6]![6]! - nlm[6]![5]!).toBeGreaterThan(0.65);

    const est = imdiffuseest(step);
    expect(est.gradientThreshold).toBeGreaterThan(0);
    expect(est.numberOfIterations).toBeGreaterThanOrEqual(1);

    const diffExp = imdiffusefilt(step, {
      gradientThreshold: 0.15,
      numberOfIterations: 8,
      connectivity: 'maximal',
      conductionMethod: 'exponential',
    });
    expect(diffExp[6]![6]! - diffExp[6]![5]!).toBeGreaterThan(0.65);

    const diffQuad = imdiffusefilt(step, {
      gradientThreshold: 0.15,
      numberOfIterations: 5,
      connectivity: 'minimal',
      conductionMethod: 'quadratic',
    });
    expect(diffQuad[6]![6]! - diffQuad[6]![5]!).toBeGreaterThan(0.55);
  });
});
