/**
 * Functions GPU dispatchers on the WebGL2 tier — real-browser suite.
 *
 * With the GPU opted in, element-wise chains, chain reductions and the FFT must run on
 * WebGL2 when WebGPU has no adapter, keep their never-throw contract, and match CPU
 * references within the f32 bounds the WebGPU browser suites use.
 */

import { describe, it, expect, afterEach } from 'vitest';
import {
  elementwiseChainGpuDispatch,
  elementwiseChainReduceGpuDispatch,
  GPU_ELEMENTWISE_OPS,
  type GpuElementwiseOp,
} from '../../src/gpu-kernels/elementwise-gpu.js';
import { fftGpuDispatch } from '../../src/gpu-kernels/fft-gpu.js';
import { enableGpu, disableGpu, GPU_MIN_ELEMENTS } from '@danielsimonjr/mathts-gpu';
import { hasWebGL2, setGpuBackendPreference } from '@danielsimonjr/mathts-gpu/webgl';

declare const __MATHTS_CI__: boolean;
const IS_CI = typeof __MATHTS_CI__ !== 'undefined' && __MATHTS_CI__;

const adapter =
  typeof navigator !== 'undefined' && 'gpu' in navigator
    ? await navigator.gpu.requestAdapter().catch(() => null)
    : null;
const HAS_WEBGPU = adapter !== null;
const HAS_WEBGL2 = hasWebGL2();
const F32_REL_TOL = 1e-3;
const FFT_PEAK_REL_TOL = 2e-3;

const ORACLE: Record<GpuElementwiseOp, (x: number) => number> = {
  abs: Math.abs,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  exp: Math.exp,
  atan: Math.atan,
  sinh: Math.sinh,
  tanh: Math.tanh,
  log: Math.log,
  log2: Math.log2,
  log10: Math.log10,
  atanh: Math.atanh,
  sec: (x) => 1 / Math.cos(x),
  csc: (x) => 1 / Math.sin(x),
  cot: (x) => 1 / Math.tan(x),
};

function samples(n: number, scale: number): Float64Array {
  return Float64Array.from({ length: n }, (_, i) => Math.sin(i * 0.37) * scale + 0.05);
}

describe('functions GPU dispatch via WebGL2 (browser)', () => {
  afterEach(() => {
    disableGpu();
    setGpuBackendPreference('auto');
  });

  it('WebGL2 is available in CI', () => {
    if (IS_CI) expect(HAS_WEBGL2).toBe(true);
  });

  it('every element-wise op matches the CPU oracle when forced onto WebGL2', async () => {
    if (!HAS_WEBGL2) return;
    // Inputs in (0.05, 0.95): inside every op's domain and away from tan/sec/csc/cot poles.
    const xs = Float64Array.from(
      { length: GPU_MIN_ELEMENTS },
      (_, i) => 0.05 + (0.9 * (i % 977)) / 977
    );
    for (const op of GPU_ELEMENTWISE_OPS) {
      const got = await elementwiseChainGpuDispatch([op], xs, { gpu: true, backend: 'webgl2' });
      expect(got, op).not.toBeNull();
      let worst = 0;
      for (let i = 0; i < xs.length; i++) {
        const ref = ORACLE[op](xs[i]);
        if (Number.isNaN(ref)) {
          if (!Number.isNaN(got![i])) worst = Infinity;
          continue;
        }
        worst = Math.max(worst, Math.abs(got![i] - ref) / Math.max(1, Math.abs(ref)));
      }
      expect(worst, op).toBeLessThanOrEqual(F32_REL_TOL);
    }
  });

  it('auto falls back to WebGL2 when WebGPU is missing', async () => {
    if (HAS_WEBGPU || !HAS_WEBGL2) return;
    enableGpu();
    const xs = samples(GPU_MIN_ELEMENTS, 1);
    const got = await elementwiseChainGpuDispatch(['tanh'], xs);
    expect(got).not.toBeNull();
    expect(Math.abs(got![10] - Math.tanh(xs[10]))).toBeLessThanOrEqual(F32_REL_TOL);
  });

  it('chain + reduce on WebGL2 matches CPU', async () => {
    if (!HAS_WEBGL2) return;
    const xs = samples(GPU_MIN_ELEMENTS * 2, 2);
    let sum = 0;
    let mx = -Infinity;
    for (const x of xs) {
      sum += Math.abs(x);
      mx = Math.max(mx, Math.abs(x));
    }
    const gotSum = await elementwiseChainReduceGpuDispatch(['abs'], xs, 'sum', {
      gpu: true,
      backend: 'webgl2',
    });
    expect(gotSum).not.toBeNull();
    expect(Math.abs(gotSum! - sum) / sum).toBeLessThanOrEqual(F32_REL_TOL);
    const gotMax = await elementwiseChainReduceGpuDispatch(['abs'], xs, 'max', {
      gpu: true,
      backend: 'webgl2',
    });
    expect(Math.abs(gotMax! - mx)).toBeLessThanOrEqual(1e-6);
  });

  it('FFT on WebGL2 matches a direct DFT peak-relatively, forward and inverse', async () => {
    if (!HAS_WEBGL2) return;
    const n = 262144;
    const re = Float64Array.from(
      { length: n },
      (_, i) => Math.sin(i * 0.01) + 0.5 * Math.cos(i * 0.033)
    );
    const im = new Float64Array(n);
    const got = await fftGpuDispatch(re, im, false, { gpu: true, backend: 'webgl2' });
    expect(got).not.toBeNull();
    let peak = 0;
    for (let k = 0; k < n; k++) peak = Math.max(peak, Math.hypot(got!.real[k], got!.imag[k]));
    let err = 0;
    for (const k of [0, 1, 3, 100, 12345, n - 1]) {
      let sr = 0;
      let si = 0;
      for (let t = 0; t < n; t++) {
        const a = (-2 * Math.PI * k * t) / n;
        sr += re[t] * Math.cos(a);
        si += re[t] * Math.sin(a);
      }
      err = Math.max(err, Math.abs(got!.real[k] - sr), Math.abs(got!.imag[k] - si));
    }
    expect(err / peak).toBeLessThanOrEqual(FFT_PEAK_REL_TOL);
    const back = await fftGpuDispatch(got!.real, got!.imag, true, { gpu: true, backend: 'webgl2' });
    // Peak-relative, the same metric as the forward check (input peak is ~1.5, not 1).
    let rt = 0;
    let inPeak = 0;
    for (let i = 0; i < n; i++) {
      rt = Math.max(rt, Math.abs(back!.real[i] - re[i]));
      inPeak = Math.max(inPeak, Math.abs(re[i]));
    }
    expect(rt / inPeak).toBeLessThanOrEqual(FFT_PEAK_REL_TOL);
  });

  it('respects the opt-in flag and backend preferences', async () => {
    const xs = samples(GPU_MIN_ELEMENTS, 1);
    expect(await elementwiseChainGpuDispatch(['sin'], xs, { backend: 'webgl2' })).toBeNull(); // not opted in
    expect(
      await elementwiseChainGpuDispatch(['sin'], xs, { gpu: true, backend: 'cpu' })
    ).toBeNull();
    if (!HAS_WEBGPU) {
      expect(
        await elementwiseChainGpuDispatch(['sin'], xs, { gpu: true, backend: 'webgpu' })
      ).toBeNull();
    }
    setGpuBackendPreference('cpu');
    expect(await elementwiseChainGpuDispatch(['sin'], xs, { gpu: true })).toBeNull();
    expect(
      await fftGpuDispatch(new Float64Array(262144), new Float64Array(262144), false, { gpu: true })
    ).toBeNull();
  });
});
