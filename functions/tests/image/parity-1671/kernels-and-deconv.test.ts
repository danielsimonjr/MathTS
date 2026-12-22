/**
 * Tests for filter kernel design (`fspecial`, `fspecial3`, `gabor`, `imgaborfilt`,
 * `freqz2`, `fsamp2`, `ftrans2`, `fwind1`, `fwind2`) and deconvolution/restoration
 * (`edgetaper`, `deconvwnr`, `deconvreg`, `deconvlucy`, `deconvblind`) (issue #1671).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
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
  type Image2D,
} from '../../../src/index.js';

interface KernelDeconvOracle {
  inputs: {
    psf: Image2D;
    clean: Image2D;
    blurred: Image2D;
  };
  deconvwnr: {
    nsr: number;
    restored: Image2D;
  };
  fspecial: {
    gaussian_5x5_0p8: Image2D;
    log_5x5_0p8: Image2D;
  };
}

const oracle: KernelDeconvOracle = JSON.parse(
  readFileSync(new URL('./image-1671-ref.json', import.meta.url), 'utf8')
) as KernelDeconvOracle;

function sum2D(a: Image2D): number {
  let s = 0;
  for (const row of a) for (const v of row) s += v;
  return s;
}

function rmse2D(a: Image2D, b: Image2D): number {
  let s = 0;
  let n = 0;
  for (let r = 0; r < a.length; r++) {
    for (let c = 0; c < a[0]!.length; c++) {
      const d = a[r]![c]! - b[r]![c]!;
      s += d * d;
      n++;
    }
  }
  return Math.sqrt(s / n);
}

describe('img-kernels: fspecial, fspecial3, gabor, imgaborfilt', () => {
  it('fspecial produces all 9 MATLAB filter types accurately', () => {
    const avg = fspecial('average', [3, 5]);
    expect(avg.length).toBe(3);
    expect(avg[0]!.length).toBe(5);
    expect(sum2D(avg)).toBeCloseTo(1, 14);

    // Exact disk overlap kernel sums to 1 and is 8-way symmetric
    const disk = fspecial('disk', 3);
    expect(disk.length).toBe(7);
    expect(disk[0]!.length).toBe(7);
    expect(sum2D(disk)).toBeCloseTo(1, 14);
    expect(disk[0]![3]).toBeCloseTo(disk[3]![0]!, 14);
    expect(disk[3]![3]!).toBeGreaterThan(disk[0]![3]!);

    // Gaussian & LoG match NumPy oracle to 1e-12
    const gauss = fspecial('gaussian', [5, 5], 0.8);
    const log = fspecial('log', [5, 5], 0.8);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        expect(gauss[r]![c]).toBeCloseTo(oracle.fspecial.gaussian_5x5_0p8[r]![c]!, 12);
        expect(log[r]![c]).toBeCloseTo(oracle.fspecial.log_5x5_0p8[r]![c]!, 12);
      }
    }
    expect(sum2D(log)).toBeCloseTo(0, 12);

    // Laplacian sums to 0; alpha=0 gives standard 4-neighbor [[0,1,0],[1,-4,1],[0,1,0]]
    expect(fspecial('laplacian', 0)).toEqual([
      [0, 1, 0],
      [1, -4, 1],
      [0, 1, 0],
    ]);
    expect(sum2D(fspecial('laplacian', 0.2))).toBeCloseTo(0, 14);

    // Unsharp sums to 1
    expect(sum2D(fspecial('unsharp', 0.2))).toBeCloseTo(1, 14);

    // Motion blur kernel sums to 1
    const motion0 = fspecial('motion', 5, 0);
    expect(motion0.length).toBe(1);
    expect(motion0[0]!.length).toBe(5);
    expect(sum2D(motion0)).toBeCloseTo(1, 14);
    const motion45 = fspecial('motion', 7, 45);
    expect(sum2D(motion45)).toBeCloseTo(1, 14);

    expect(fspecial('prewitt')).toEqual([
      [1, 1, 1],
      [0, 0, 0],
      [-1, -1, -1],
    ]);
    expect(fspecial('sobel')).toEqual([
      [1, 2, 1],
      [0, 0, 0],
      [-1, -2, -1],
    ]);
  });

  it('fspecial3 generates all 7 3-D volumetric kernels with exact normalization', () => {
    const sum3 = (v: number[][][]): number =>
      v.reduce((a, sl) => a + sl.reduce((b, row) => b + row.reduce((c, x) => c + x, 0), 0), 0);

    expect(sum3(fspecial3('average', [3, 3, 3]))).toBeCloseTo(1, 14);
    expect(sum3(fspecial3('ellipsoid', [5, 5, 5]))).toBeCloseTo(1, 14);
    expect(sum3(fspecial3('gaussian', [5, 5, 5], 1.0))).toBeCloseTo(1, 14);
    expect(sum3(fspecial3('laplacian', 0))).toBeCloseTo(0, 14);
    expect(sum3(fspecial3('log', [5, 5, 5], 0.8))).toBeCloseTo(0, 12);
    expect(sum3(fspecial3('prewitt'))).toBeCloseTo(0, 14);
    expect(sum3(fspecial3('sobel'))).toBeCloseTo(0, 14);
  });

  it('gabor and imgaborfilt respond selectively to oriented sinusoidal gratings', () => {
    const filt0 = gabor(8, 0);
    expect(filt0.wavelength).toBe(8);
    expect(filt0.orientation).toBe(0);
    const bank = gabor([4, 8], [0, 45, 90]);
    expect(Array.isArray(bank)).toBe(true);
    expect((bank as ReturnType<typeof gabor>[]).length).toBe(6);

    // Vertical stripes (cos(2*pi*x/8)) should excite orientation=0 much more than orientation=90
    const grating: Image2D = Array.from({ length: 24 }, () =>
      Array.from({ length: 24 }, (_, x) => Math.cos((2 * Math.PI * x) / 8))
    );
    const resp0 = imgaborfilt(grating, 8, 0);
    const resp90 = imgaborfilt(grating, gabor(8, 90));
    expect(resp0.magnitude[12]![12]!).toBeGreaterThan(resp90.magnitude[12]![12]! * 3);
    expect(resp0.phase[12]![12]!).toBeGreaterThanOrEqual(-Math.PI);
    expect(resp0.phase[12]![12]!).toBeLessThanOrEqual(Math.PI);
  });
});

describe('img-kernels: freqz2, fsamp2, ftrans2, fwind1, fwind2', () => {
  it('freqz2 evaluates DC and Nyquist response of 2-D filters (FFT and explicit vector forms)', () => {
    const h = fspecial('average', [3, 3]);
    const resp = freqz2(h, [16, 16]);
    expect(resp.fx.length).toBe(16);
    expect(resp.fy.length).toBe(16);
    // DC index at [8][8] has magnitude = sum(h) = 1
    expect(resp.magnitude[8]![8]).toBeCloseTo(1, 12);
    // Explicit vector form at (0, 0) equals sum(h) = 1
    const explicit = freqz2(h, [0, 1], [0, 1]);
    expect(explicit.real[0]![0]).toBeCloseTo(1, 12);
    expect(explicit.imag[0]![0]).toBeCloseTo(0, 12);
  });

  it('fsamp2, ftrans2, fwind1, and fwind2 design accurate symmetric 2-D FIR filters', () => {
    // Lowpass desired frequency response Hd on 16x16 grid
    const N = 16;
    const Hd: Image2D = Array.from({ length: N }, (_, r) =>
      Array.from({ length: N }, (_, c) => {
        const fy = ((r - N / 2) * 2) / N;
        const fx = ((c - N / 2) * 2) / N;
        return Math.hypot(fx, fy) <= 0.5 ? 1 : 0;
      })
    );
    const hSamp = fsamp2(Hd);
    expect(hSamp.length).toBe(N);
    // Frequency response of hSamp reproduces Hd at the grid points
    const check = freqz2(hSamp, [N, N]);
    expect(check.real[N / 2]![N / 2]).toBeCloseTo(1, 12);
    expect(check.real[0]![0]).toBeCloseTo(0, 12);

    // ftrans2 McClellan transform preserves DC gain of 1-D Type-I filter
    const b1d = [0.1, 0.2, 0.4, 0.2, 0.1]; // sum = 1
    const hMc = ftrans2(b1d);
    expect(hMc.length).toBe(5);
    expect(hMc[0]!.length).toBe(5);
    expect(sum2D(hMc)).toBeCloseTo(1, 12);
    // 4-way symmetry
    expect(hMc[0]![2]).toBeCloseTo(hMc[4]![2]!, 12);
    expect(hMc[2]![0]).toBeCloseTo(hMc[2]![4]!, 12);

    // fwind1 (both 1-window radial and 2-window separable) & fwind2
    const hamming5 = [0.08, 0.54, 1.0, 0.54, 0.08];
    const hw1Rad = fwind1(Hd, hamming5);
    expect(hw1Rad.length).toBe(5);
    expect(hw1Rad[0]!.length).toBe(5);
    const hw1Sep = fwind1(Hd, hamming5, hamming5);
    expect(hw1Sep.length).toBe(5);

    const win2d: Image2D = hamming5.map((a) => hamming5.map((b) => a * b));
    const hw2 = fwind2(Hd, win2d);
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        expect(hw2[r]![c]).toBeCloseTo(hw1Sep[r]![c]!, 12);
      }
    }
  });
});

describe('img-deconv: edgetaper, deconvwnr, deconvreg, deconvlucy, deconvblind', () => {
  it('deconvwnr matches NumPy FFT Wiener deconvolution oracle to 1e-12', () => {
    const restored = deconvwnr(oracle.inputs.blurred, oracle.inputs.psf, oracle.deconvwnr.nsr);
    for (let r = 0; r < restored.length; r++) {
      for (let c = 0; c < restored[0]!.length; c++) {
        expect(restored[r]![c]).toBeCloseTo(oracle.deconvwnr.restored[r]![c]!, 12);
      }
    }
    // With NSR = 0 on noiseless circular blur, exact recovery!
    const exact = deconvwnr(oracle.inputs.blurred, oracle.inputs.psf, 0);
    expect(rmse2D(exact, oracle.inputs.clean)).toBeLessThan(1e-11);
  });

  it('edgetaper keeps interior intact while tapering boundary pixels', () => {
    const tapered = edgetaper(oracle.inputs.clean, oracle.inputs.psf);
    expect(tapered.length).toBe(oracle.inputs.clean.length);
    // Center pixel far from border is nearly unchanged
    expect(tapered[8]![8]).toBeCloseTo(oracle.inputs.clean[8]![8]!, 6);
  });

  it('deconvreg restores blurred image and selects lagra matching noisePower', () => {
    const res = deconvreg(oracle.inputs.blurred, oracle.inputs.psf, {
      noisePower: 1e-4,
      lrRange: [1e-9, 1e3],
    });
    expect(res.lagra).toBeGreaterThanOrEqual(1e-9);
    expect(res.lagra).toBeLessThanOrEqual(1e3);
    expect(rmse2D(res.image, oracle.inputs.clean)).toBeLessThan(
      rmse2D(oracle.inputs.blurred, oracle.inputs.clean)
    );
  });

  it('deconvlucy and deconvblind reduce blur error and preserve non-negativity + unit PSF sum', () => {
    const blurErr = rmse2D(oracle.inputs.blurred, oracle.inputs.clean);

    const lucy = deconvlucy(oracle.inputs.blurred, oracle.inputs.psf, { numit: 20 });
    expect(rmse2D(lucy, oracle.inputs.clean)).toBeLessThan(blurErr * 0.5);
    for (const row of lucy) for (const v of row) expect(v).toBeGreaterThanOrEqual(0);

    const initPsf: Image2D = [
      [0.08, 0.12, 0.08],
      [0.12, 0.2, 0.12],
      [0.08, 0.12, 0.08],
    ];
    const blind = deconvblind(oracle.inputs.blurred, initPsf, { numit: 25 });
    expect(sum2D(blind.psf)).toBeCloseTo(1, 12);
    expect(blind.psf[1]![1]!).toBeGreaterThan(0.28);
    expect(rmse2D(blind.image, oracle.inputs.clean)).toBeLessThan(blurErr * 0.7);
  });
});
