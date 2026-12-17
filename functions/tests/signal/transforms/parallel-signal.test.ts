/**
 * Tests for parallel-first typed signal processing functions
 *
 * Tests both Float64Array operations and number array operations.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { computePool } from '@danielsimonjr/mathts-parallel';
import {
  parallelFFT,
  parallelIFFT,
  parallelFFTMagnitude,
  parallelFFTPower,
  parallelConv,
  parallelXCorr,
  parallelAutoCorr,
} from '../../../src/index.js';

// Other files that run in the same process (bun test) read the shared pool: restore its
// configuration (a later file calls initialize() to start it again).
const savedPoolConfig = computePool.getConfig();

// The typed-function calls return `unknown`; these are the documented result shapes.
interface Spectrum {
  real: Float64Array;
  imag: Float64Array;
}
interface FFTResult extends Spectrum {
  originalLength: number;
}

describe('Parallel Signal Processing Functions', () => {
  beforeAll(async () => {
    await computePool.initialize();
  });

  afterAll(async () => {
    computePool.updateConfig(savedPoolConfig);
    await computePool.terminate();
  });

  describe('FFT', () => {
    it('should compute FFT of number array', () => {
      const signal = [1, 0, -1, 0];
      const result = parallelFFT(signal) as FFTResult;
      expect(result.real).toBeInstanceOf(Float64Array);
      expect(result.imag).toBeInstanceOf(Float64Array);
      expect(result.originalLength).toBe(4);
      // DC component should be sum of signal
      expect(result.real[0]).toBeCloseTo(0, 10);
    });

    it('should compute FFT of Float64Array', async () => {
      const signal = new Float64Array([1, 2, 3, 4]);
      const result = (await parallelFFT(signal)) as FFTResult;
      expect(result.real).toBeInstanceOf(Float64Array);
      expect(result.imag).toBeInstanceOf(Float64Array);
      expect(result.originalLength).toBe(4);
      // DC component should be sum of signal = 10
      expect(result.real[0]).toBeCloseTo(10, 10);
    });

    it('should handle power-of-2 input', () => {
      const signal = [1, 1, 1, 1, 1, 1, 1, 1]; // 8 elements
      const result = parallelFFT(signal) as FFTResult;
      expect(result.real.length).toBe(8);
    });

    it('should zero-pad non-power-of-2 input', () => {
      const signal = [1, 2, 3]; // 3 elements -> pads to 4
      const result = parallelFFT(signal) as FFTResult;
      expect(result.real.length).toBe(4);
      expect(result.originalLength).toBe(3);
    });

    it('should handle empty input', () => {
      const signal: number[] = [];
      const result = parallelFFT(signal) as FFTResult;
      expect(result.real.length).toBe(0);
    });

    it('should produce correct DC component', () => {
      const signal = [1, 2, 3, 4];
      const result = parallelFFT(signal) as FFTResult;
      // DC = sum of all values = 10
      expect(result.real[0]).toBeCloseTo(10, 10);
    });
  });

  describe('IFFT', () => {
    it('should recover original signal', async () => {
      const signal = [1, 2, 3, 4];
      const fftResult = parallelFFT(signal) as FFTResult;
      const recovered = (await parallelIFFT(fftResult.real, fftResult.imag)) as Spectrum;

      for (let i = 0; i < signal.length; i++) {
        expect(recovered.real[i]).toBeCloseTo(signal[i], 10);
      }
    });

    it('should work with object input', async () => {
      const signal = [1, 2, 3, 4];
      const fftResult = parallelFFT(signal) as FFTResult;
      const recovered = (await parallelIFFT({
        real: fftResult.real,
        imag: fftResult.imag,
      })) as Spectrum;

      for (let i = 0; i < signal.length; i++) {
        expect(recovered.real[i]).toBeCloseTo(signal[i], 10);
      }
    });

    it('should round-trip a cosine wave', async () => {
      const n = 8;
      const signal = new Array(n);
      for (let i = 0; i < n; i++) {
        signal[i] = Math.cos((2 * Math.PI * i) / n);
      }

      const fftResult = parallelFFT(signal) as FFTResult;
      const recovered = (await parallelIFFT(fftResult.real, fftResult.imag)) as Spectrum;

      for (let i = 0; i < n; i++) {
        expect(recovered.real[i]).toBeCloseTo(signal[i], 10);
      }
    });
  });

  describe('FFT Magnitude', () => {
    it('should compute magnitude spectrum', async () => {
      const signal = [1, 0, 1, 0];
      const fftResult = parallelFFT(signal) as FFTResult;
      const magnitude = (await parallelFFTMagnitude(
        fftResult.real,
        fftResult.imag
      )) as Float64Array;

      expect(magnitude).toBeInstanceOf(Float64Array);
      expect(magnitude.length).toBe(fftResult.real.length);
      // DC magnitude should be |sum| = 2
      expect(magnitude[0]).toBeCloseTo(2, 10);
    });

    it('should work with object input', async () => {
      const signal = [1, 2, 3, 4];
      const fftResult = parallelFFT(signal) as FFTResult;
      const magnitude = (await parallelFFTMagnitude({
        real: fftResult.real,
        imag: fftResult.imag,
      })) as Float64Array;

      expect(magnitude).toBeInstanceOf(Float64Array);
    });
  });

  describe('FFT Power', () => {
    it('should compute power spectrum', async () => {
      const signal = [1, 0, 1, 0];
      const fftResult = parallelFFT(signal) as FFTResult;
      const power = (await parallelFFTPower(fftResult.real, fftResult.imag)) as Float64Array;

      expect(power).toBeInstanceOf(Float64Array);
      // DC power should be |sum|^2 = 4
      expect(power[0]).toBeCloseTo(4, 10);
    });
  });

  describe('Convolution', () => {
    it('should convolve two Float64Arrays', async () => {
      const x = new Float64Array([1, 2, 3]);
      const h = new Float64Array([1, 1]);
      const result = (await parallelConv(x, h)) as Float64Array;

      // conv([1,2,3], [1,1]) = [1, 3, 5, 3]
      expect(result.length).toBe(4);
      expect(result[0]).toBeCloseTo(1, 10);
      expect(result[1]).toBeCloseTo(3, 10);
      expect(result[2]).toBeCloseTo(5, 10);
      expect(result[3]).toBeCloseTo(3, 10);
    });

    it('should convolve two number arrays', async () => {
      const x = [1, 2, 3];
      const h = [1, 1];
      const result = (await parallelConv(x, h)) as Float64Array;

      expect(result.length).toBe(4);
      expect(result[0]).toBeCloseTo(1, 10);
      expect(result[1]).toBeCloseTo(3, 10);
    });

    it('should handle convolution with impulse', async () => {
      const x = new Float64Array([1, 2, 3, 4]);
      const impulse = new Float64Array([1]); // Delta function
      const result = (await parallelConv(x, impulse)) as Float64Array;

      // Convolution with impulse should return original signal
      for (let i = 0; i < x.length; i++) {
        expect(result[i]).toBeCloseTo(x[i], 10);
      }
    });

    it('should handle empty inputs', async () => {
      const x = new Float64Array([1, 2, 3]);
      const h = new Float64Array([]);
      const result = (await parallelConv(x, h)) as Float64Array;
      expect(result.length).toBe(0);
    });

    it('should produce correct output length', async () => {
      const x = new Float64Array([1, 2, 3, 4, 5]); // length 5
      const h = new Float64Array([1, 1, 1]); // length 3
      const result = (await parallelConv(x, h)) as Float64Array;

      // Full convolution length = 5 + 3 - 1 = 7
      expect(result.length).toBe(7);
    });
  });

  describe('Cross-correlation', () => {
    it('should compute cross-correlation', async () => {
      const x = new Float64Array([1, 2, 3]);
      const h = new Float64Array([1, 2]);
      const result = (await parallelXCorr(x, h)) as Float64Array;

      // xcorr(x, h) = conv(x, reverse(h))
      // reverse([1,2]) = [2,1]
      // conv([1,2,3], [2,1]) = [2, 5, 8, 3]
      expect(result.length).toBe(4);
      expect(result[0]).toBeCloseTo(2, 10);
      expect(result[1]).toBeCloseTo(5, 10);
      expect(result[2]).toBeCloseTo(8, 10);
      expect(result[3]).toBeCloseTo(3, 10);
    });

    it('should work with number arrays', async () => {
      const x = [1, 2, 3];
      const h = [1, 1];
      const result = (await parallelXCorr(x, h)) as Float64Array;
      expect(result).toBeInstanceOf(Float64Array);
    });
  });

  describe('Auto-correlation', () => {
    it('should compute auto-correlation', async () => {
      const x = new Float64Array([1, 2, 1]);
      const result = (await parallelAutoCorr(x)) as Float64Array;

      // Auto-correlation is symmetric
      expect(result.length).toBe(5);
      // Peak at center (index 2)
      const center = 2;
      // Auto-correlation at lag 0 = sum of x[i]^2 = 1 + 4 + 1 = 6
      expect(result[center]).toBeCloseTo(6, 10);
    });

    it('should have peak at zero lag', async () => {
      const x = new Float64Array([1, 2, 3, 2, 1]);
      const result = (await parallelAutoCorr(x)) as Float64Array;

      // Find maximum
      let maxVal = result[0];
      let maxIdx = 0;
      for (let i = 1; i < result.length; i++) {
        if (result[i] > maxVal) {
          maxVal = result[i];
          maxIdx = i;
        }
      }

      // Peak should be at center (zero lag)
      const center = x.length - 1;
      expect(maxIdx).toBe(center);
    });

    it('should work with number array', async () => {
      const x = [1, 2, 1];
      const result = (await parallelAutoCorr(x)) as Float64Array;
      expect(result).toBeInstanceOf(Float64Array);
    });
  });

  describe('Performance with larger arrays', () => {
    it('should handle medium-sized FFT', async () => {
      const size = 256;
      const signal = new Float64Array(size);
      for (let i = 0; i < size; i++) {
        signal[i] = Math.sin((2 * Math.PI * 10 * i) / size);
      }

      const result = (await parallelFFT(signal)) as FFTResult;
      expect(result.real.length).toBe(size);
    });

    it('should handle medium-sized convolution', async () => {
      const x = new Float64Array(128).fill(1);
      const h = new Float64Array(32).fill(0.5);
      const result = (await parallelConv(x, h)) as Float64Array;

      expect(result.length).toBe(128 + 32 - 1);
    });
  });

  describe('parallel element-wise spectrum', () => {
    beforeAll(() => {
      // Lower the threshold so magnitude/power offload to the worker pool.
      computePool.updateConfig({ thresholdElements: 64, chunkSize: 256 });
    });

    afterAll(() => {
      computePool.updateConfig({ thresholdElements: 50000, chunkSize: 10000 });
    });

    it('parallelFFTMagnitude matches the sequential formula', async () => {
      const n = 2048;
      const re = Float64Array.from({ length: n }, (_, i) => Math.sin(i * 0.1));
      const im = Float64Array.from({ length: n }, (_, i) => Math.cos(i * 0.07));
      const mag = (await parallelFFTMagnitude(re, im)) as Float64Array;
      expect(mag.length).toBe(n);
      for (let i = 0; i < n; i += 53) {
        expect(mag[i]).toBeCloseTo(Math.sqrt(re[i] * re[i] + im[i] * im[i]), 12);
      }
    });

    it('parallelFFTPower matches the sequential formula', async () => {
      const n = 2048;
      const re = Float64Array.from({ length: n }, (_, i) => Math.sin(i * 0.1));
      const im = Float64Array.from({ length: n }, (_, i) => Math.cos(i * 0.07));
      const pow = (await parallelFFTPower(re, im)) as Float64Array;
      expect(pow.length).toBe(n);
      for (let i = 0; i < n; i += 53) {
        expect(pow[i]).toBeCloseTo(re[i] * re[i] + im[i] * im[i], 12);
      }
    });
  });

  // ---------------------------------------------------------------------------
  // Parallel forward-FFT dispatch in parallelConv
  //
  // The two forward FFTs (FFT(x) and FFT(h)) are now dispatched together via
  // computePool.fftBatch when the pool is initialized and the signal is large
  // enough. These tests confirm:
  //   1. The parallel path produces the same result as the sequential fallback
  //      (within floating-point tolerance).
  //   2. parallelXCorr and parallelAutoCorr inherit the improvement correctly
  //      (they delegate to parallelConv).
  // ---------------------------------------------------------------------------
  describe('parallel forward-FFT dispatch in parallelConv', () => {
    // Use a deterministic test signal large enough that fftBatch is dispatched.
    const N = 512;
    const M = 128;
    const x = Float64Array.from(
      { length: N },
      (_, i) => Math.sin((2 * Math.PI * 7 * i) / N) + 0.4 * Math.cos((2 * Math.PI * 23 * i) / N)
    );
    const h = Float64Array.from(
      { length: M },
      (_, i) => Math.exp(-i / 32) * Math.cos((2 * Math.PI * 5 * i) / M)
    );

    it('parallelConv: parallel result matches sequential result within 1e-9', async () => {
      // Sequential reference: force threshold above total element count.
      computePool.updateConfig({ thresholdElements: 1_000_000 });
      const seq = (await parallelConv(x, h)) as Float64Array;

      // Parallel path: lower threshold so fftBatch fires for 2 * paddedLength frames.
      computePool.updateConfig({ thresholdElements: 4 });
      const par = (await parallelConv(x, h)) as Float64Array;
      computePool.updateConfig({ thresholdElements: 1_000_000 });

      expect(par.length).toBe(seq.length);
      for (let i = 0; i < seq.length; i++) {
        expect(Math.abs(par[i] - seq[i])).toBeLessThan(1e-9);
      }
    });

    it('parallelXCorr: parallel result matches sequential result within 1e-9', async () => {
      computePool.updateConfig({ thresholdElements: 1_000_000 });
      const seq = (await parallelXCorr(x, h)) as Float64Array;

      computePool.updateConfig({ thresholdElements: 4 });
      const par = (await parallelXCorr(x, h)) as Float64Array;
      computePool.updateConfig({ thresholdElements: 1_000_000 });

      expect(par.length).toBe(seq.length);
      for (let i = 0; i < seq.length; i++) {
        expect(Math.abs(par[i] - seq[i])).toBeLessThan(1e-9);
      }
    });

    it('parallelAutoCorr: parallel result matches sequential result within 1e-9', async () => {
      const sig = x.slice(0, 256);

      computePool.updateConfig({ thresholdElements: 1_000_000 });
      const seq = (await parallelAutoCorr(sig)) as Float64Array;

      computePool.updateConfig({ thresholdElements: 4 });
      const par = (await parallelAutoCorr(sig)) as Float64Array;
      computePool.updateConfig({ thresholdElements: 1_000_000 });

      expect(par.length).toBe(seq.length);
      for (let i = 0; i < seq.length; i++) {
        expect(Math.abs(par[i] - seq[i])).toBeLessThan(1e-9);
      }
    });
  });

  // ---------------------------------------------------------------------------
  // Four-step (Cooley-Tukey transpose) single-FFT parallelization
  //
  // parallelFFT / parallelIFFT on a Float64Array now decompose one large FFT
  // into two batches of independent smaller FFTs dispatched to the worker pool
  // via computePool.fftBatch. These tests force the four-step path by lowering
  // the parallel threshold and confirm:
  //   1. The parallel transform matches the sequential reference within 1e-9
  //      for every power-of-two size (including a non-square split, N = 2048).
  //   2. parallelIFFT(parallelFFT(x)) round-trips back to x.
  // ---------------------------------------------------------------------------
  describe('four-step parallel single FFT', () => {
    const sizes = [16, 64, 256, 1024, 2048, 4096];

    for (const N of sizes) {
      it(`parallelFFT N=${N}: four-step result matches sequential within 1e-9`, async () => {
        const signal = Float64Array.from(
          { length: N },
          (_, i) =>
            Math.sin((2 * Math.PI * 7 * i) / N) +
            0.3 * Math.cos((2 * Math.PI * 31 * i) / N) +
            0.1 * (i % 5)
        );

        // Sequential reference: threshold above N so fftCoreFloat64 runs.
        computePool.updateConfig({ thresholdElements: 1_000_000 });
        const seq = (await parallelFFT(signal)) as FFTResult;

        // Parallel path: threshold below N so fourStepFFT (fftBatch) runs.
        computePool.updateConfig({ thresholdElements: 4 });
        const par = (await parallelFFT(signal)) as FFTResult;
        computePool.updateConfig({ thresholdElements: 1_000_000 });

        expect(par.real.length).toBe(seq.real.length);
        let maxErr = 0;
        for (let i = 0; i < N; i++) {
          maxErr = Math.max(
            maxErr,
            Math.abs(par.real[i] - seq.real[i]),
            Math.abs(par.imag[i] - seq.imag[i])
          );
        }
        expect(maxErr).toBeLessThan(1e-9);
      });

      it(`parallelIFFT N=${N}: four-step result matches sequential within 1e-9`, async () => {
        const re = Float64Array.from(
          { length: N },
          (_, i) => Math.cos((2 * Math.PI * 11 * i) / N) + 0.2 * (i % 3)
        );
        const im = Float64Array.from({ length: N }, (_, i) => Math.sin((2 * Math.PI * 5 * i) / N));

        computePool.updateConfig({ thresholdElements: 1_000_000 });
        const seq = (await parallelIFFT(re, im)) as Spectrum;

        computePool.updateConfig({ thresholdElements: 4 });
        const par = (await parallelIFFT(re, im)) as Spectrum;
        computePool.updateConfig({ thresholdElements: 1_000_000 });

        let maxErr = 0;
        for (let i = 0; i < N; i++) {
          maxErr = Math.max(
            maxErr,
            Math.abs(par.real[i] - seq.real[i]),
            Math.abs(par.imag[i] - seq.imag[i])
          );
        }
        expect(maxErr).toBeLessThan(1e-9);
      });

      it(`round-trip N=${N}: parallelIFFT(parallelFFT(x)) recovers x`, async () => {
        const signal = Float64Array.from(
          { length: N },
          (_, i) =>
            Math.sin((2 * Math.PI * 13 * i) / N) + 0.5 * Math.cos((2 * Math.PI * 41 * i) / N)
        );

        // Force the four-step path for both transforms.
        computePool.updateConfig({ thresholdElements: 4 });
        const spectrum = (await parallelFFT(signal)) as FFTResult;
        const recovered = (await parallelIFFT(spectrum.real, spectrum.imag)) as Spectrum;
        computePool.updateConfig({ thresholdElements: 1_000_000 });

        let maxErr = 0;
        for (let i = 0; i < N; i++) {
          maxErr = Math.max(maxErr, Math.abs(recovered.real[i] - signal[i]));
        }
        expect(maxErr).toBeLessThan(1e-9);
      });
    }
  });
});
