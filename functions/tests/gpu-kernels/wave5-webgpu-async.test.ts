/**
 * Wave 5 (#1803) — Dual WebGPU (`gpu_impl` + TS fallback) async signal surfaces:
 * - Wave 5.1: `fft2dAsync` & `fft2dGpuDispatch` (`FFT_GPU_MIN_ELEMENTS = 262_144` per 2D transform)
 * - Wave 5.2: `convolveAsync`, `correlateAsync` & `convolveGpuDispatch` (`CONVOLVE_GPU_MIN_ELEMENTS = 1_048_576`)
 *
 * Verifies exact TS/f64 equivalence, never-throw GPU gate/fallback contracts,
 * matrix container preservation, and `@danielsimonjr/mathts-signal` re-export identity.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import * as FunctionsPkg from '@danielsimonjr/mathts-functions';
import {
  convolve,
  convolveAsync,
  correlate,
  correlateAsync,
  disableGpu,
  enableGpu,
  fft2d,
  fft2dAsync,
} from '../../src/index.js';
import * as SignalPkg from '../../../signal/src/index.js';
import { fft2dGpuDispatch, resetGpuFft } from '../../src/gpu-kernels/fft-gpu.js';
import {
  CONVOLVE_GPU_MIN_ELEMENTS,
  convolveGpuDispatch,
  resetGpuConvolution,
} from '../../src/gpu-kernels/convolution-gpu.js';

describe('Wave 5 WebGPU async signal surfaces (#1803)', () => {
  afterEach(() => {
    disableGpu();
    resetGpuFft();
    resetGpuConvolution();
  });

  describe('Wave 5.1: fft2dAsync and fft2dGpuDispatch', () => {
    it('re-exports identical fft2dAsync reference from @danielsimonjr/mathts-signal', () => {
      expect(SignalPkg.fft2dAsync).toBe(FunctionsPkg.fft2dAsync);
    });

    it('matches synchronous fft2d for power-of-two and non-power-of-two matrices', async () => {
      const matPow2 = [
        [1, 2, 3, 4],
        [5, 6, 7, 8],
        [-1, 0, 2, -3],
        [4, -2, 1, 0],
      ];
      const syncPow2 = fft2d(matPow2);
      const asyncPow2 = await fft2dAsync(matPow2);
      expect(asyncPow2).toEqual(syncPow2);

      const matNonPow2 = [
        [1, -2, 3],
        [0.5, 4, -1],
        [2, 1, 0],
      ];
      expect(await fft2dAsync(matNonPow2)).toEqual(fft2d(matNonPow2));

      // Empty edge cases match fft2d
      expect(await fft2dAsync([])).toEqual({ real: [], imag: [] });
      expect(await fft2dAsync([[], []])).toEqual({ real: [[], []], imag: [[], []] });
    });

    it('accepts DenseMatrix input and validates malformed inputs like fft2d', async () => {
      const dm = DenseMatrix.fromArray([
        [1, 2],
        [3, 4],
      ]);
      expect(await fft2dAsync(dm)).toEqual(fft2d(dm));

      await expect(fft2dAsync([[1, 2], [3]])).rejects.toThrow(RangeError);
    });

    it('fft2dGpuDispatch obeys never-throw gates (GPU off, below threshold, non-pow2, no adapter)', async () => {
      const smallRe = new Float64Array(16);
      const smallIm = new Float64Array(16);
      expect(await fft2dGpuDispatch(smallRe, smallIm, 4, 4)).toBeNull();

      enableGpu();
      // Below 262_144 elements per 2D transform -> null
      expect(await fft2dGpuDispatch(smallRe, smallIm, 4, 4)).toBeNull();

      // Non-power-of-two even at >= 262_144 -> null
      const nonPowRe = new Float64Array(500 * 600);
      const nonPowIm = new Float64Array(500 * 600);
      expect(await fft2dGpuDispatch(nonPowRe, nonPowIm, 500, 600)).toBeNull();

      // Power-of-two at 512x512 (= 262_144) in Node without WebGPU -> falls back gracefully (null)
      const bigRe = new Float64Array(512 * 512);
      const bigIm = new Float64Array(512 * 512);
      const res = await fft2dGpuDispatch(bigRe, bigIm, 512, 512);
      if (res !== null) {
        expect(res.real.length).toBe(512 * 512);
        expect(res.imag.length).toBe(512 * 512);
      }
    });

    it('falls back transparently to exact f64 CPU when enableGpu() is on without a WebGPU device', async () => {
      enableGpu();
      const mat = [
        [2, -1, 0, 3],
        [1, 4, -2, 0],
        [-3, 1, 2, 1],
        [0, 2, -1, 5],
      ];
      expect(await fft2dAsync(mat)).toEqual(fft2d(mat));
      expect(await fft2dAsync(mat, { gpu: true })).toEqual(fft2d(mat));
    });
  });

  describe('Wave 5.2: convolveAsync, correlateAsync, and convolveGpuDispatch', () => {
    it('re-exports identical convolveAsync and correlateAsync references from @danielsimonjr/mathts-signal', () => {
      expect(SignalPkg.convolveAsync).toBe(FunctionsPkg.convolveAsync);
      expect(SignalPkg.correlateAsync).toBe(FunctionsPkg.correlateAsync);
    });

    it('matches synchronous convolve and correlate across all modes (full, same, valid)', async () => {
      const a = [1, -2, 3.5, 4, -1.25, 2];
      const b = [0.5, -1, 2];

      for (const mode of ['full', 'same', 'valid'] as const) {
        expect(await convolveAsync(a, b, mode)).toEqual(convolve(a, b, mode));
        expect(await correlateAsync(a, b, mode)).toEqual(correlate(a, b, mode));
        // Swapped lengths (b longer than a)
        expect(await convolveAsync(b, a, mode)).toEqual(convolve(b, a, mode));
        expect(await correlateAsync(b, a, mode)).toEqual(correlate(b, a, mode));
      }

      expect(await convolveAsync([], b)).toEqual([]);
      expect(await correlateAsync(a, [])).toEqual([]);
    });

    it('matches direct convolve/correlate on the FFT CPU fallback path (na * nb > 4096)', async () => {
      const a = Array.from(
        { length: 120 },
        (_, i) => Math.sin(i * 0.17) + 0.25 * Math.cos(i * 0.5)
      );
      const b = Array.from({ length: 90 }, (_, i) => Math.cos(i * 0.13) - 0.1 * i);

      for (const mode of ['full', 'same', 'valid'] as const) {
        const expectedConv = convolve(a, b, mode);
        const actualConv = await convolveAsync(a, b, mode);
        expect(actualConv.length).toBe(expectedConv.length);
        for (let i = 0; i < expectedConv.length; i++) {
          expect(actualConv[i]).toBeCloseTo(expectedConv[i], 10);
        }

        const expectedCorr = correlate(a, b, mode);
        const actualCorr = await correlateAsync(a, b, mode);
        expect(actualCorr.length).toBe(expectedCorr.length);
        for (let i = 0; i < expectedCorr.length; i++) {
          expect(actualCorr[i]).toBeCloseTo(expectedCorr[i], 10);
        }
      }
    });

    it('preserves matrix containers and supports Float64Array inputs', async () => {
      const aMat = DenseMatrix.fromArray([1, 2, 3, 4]);
      const bMat = DenseMatrix.fromArray([1, 0, -1]);
      const convRes = await convolveAsync(aMat, bMat, 'same');
      expect(Array.isArray(convRes)).toBe(false);
      expect(convRes.toArray()).toEqual(convolve(aMat, bMat, 'same').toArray());

      const corrRes = await correlateAsync(aMat, [1, 0, -1], 'valid');
      expect(Array.isArray(corrRes)).toBe(false);
      expect(corrRes.toArray()).toEqual(correlate(aMat, [1, 0, -1], 'valid').toArray());

      const f64A = new Float64Array([1, 2, 3]);
      const f64B = new Float64Array([4, 5]);
      expect(await convolveAsync(f64A, f64B)).toEqual([4, 13, 22, 15]);
    });

    it('convolveGpuDispatch obeys never-throw gates (GPU off, below 1M threshold, no adapter)', async () => {
      expect(CONVOLVE_GPU_MIN_ELEMENTS).toBe(1_048_576);
      const smallA = new Float64Array(1024);
      const smallB = new Float64Array(1024);
      expect(await convolveGpuDispatch(smallA, smallB, false)).toBeNull();

      enableGpu();
      expect(await convolveGpuDispatch(smallA, smallB, false)).toBeNull();
      expect(await convolveGpuDispatch([], [1, 2], true)).toBeNull();

      // Above 1,048,576 padded length -> in Node without WebGPU returns null without throwing
      const largeA = new Float64Array(600_000);
      const largeB = new Float64Array(600_000);
      largeA[0] = 1;
      largeB[0] = 1;
      const res = await convolveGpuDispatch(largeA, largeB, false);
      if (res !== null) {
        expect(res.length).toBe(1_199_999);
        expect(res[0]).toBeCloseTo(1, 5);
      }
    });
  });
});
