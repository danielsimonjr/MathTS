/**
 * Matrix GPUBackend on the WebGL2 tier — real-browser suite.
 *
 * On a browser without a WebGPU adapter, GPUBackend must initialize on WebGL2 and its
 * add / matmul / transpose / scale must match CPU references in f32. When a WebGPU
 * adapter exists, WebGPU stays the first choice. Explicit preferences are honoured.
 */

import { describe, it, expect, afterEach } from 'vitest';
import { GPUBackend, destroyGlobalGPUBackend } from '../../../src/backends/gpu/GPUBackend.js';
import { GPUMatrixBackend as MatrixAdapter } from '../../../src/backends/gpu/GPUMatrixBackend.js';
import { DenseMatrix } from '../../../src/types/DenseMatrix.js';
import {
  setGpuBackendPreference,
  getGpuBackendPreference,
  hasWebGL2,
  resolveGpuBackend,
} from '@danielsimonjr/mathts-gpu/webgl';

declare const __MATHTS_CI__: boolean;
const IS_CI = typeof __MATHTS_CI__ !== 'undefined' && __MATHTS_CI__;

const adapter =
  typeof navigator !== 'undefined' && 'gpu' in navigator
    ? await navigator.gpu.requestAdapter().catch(() => null)
    : null;
const HAS_WEBGPU = adapter !== null;
const HAS_WEBGL2 = hasWebGL2();
const F32_REL_TOL = 1e-3;

function seeded(n: number, seed: number): Float32Array {
  let s = seed >>> 0;
  return Float32Array.from({ length: n }, () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return Math.fround((s / 4294967296) * 10 - 5);
  });
}

function maxRelErr(got: ArrayLike<number>, ref: ArrayLike<number>): number {
  let worst = 0;
  for (let i = 0; i < ref.length; i++) {
    worst = Math.max(worst, Math.abs(got[i] - ref[i]) / Math.max(1, Math.abs(ref[i])));
  }
  return worst;
}

describe('matrix GPUBackend WebGL2 fallback (browser)', () => {
  afterEach(() => {
    destroyGlobalGPUBackend();
    setGpuBackendPreference('auto');
  });

  it('GPU tiers are detected as expected in CI', () => {
    if (IS_CI) expect(HAS_WEBGL2).toBe(true);
  });

  it('auto initializes on WebGL2 when WebGPU has no adapter, and keeps WebGPU when it does', async () => {
    const b = new GPUBackend({ useGlobalContext: false });
    const ok = await b.initialize();
    if (HAS_WEBGPU) {
      expect(ok).toBe(true);
      expect(b.kind).toBe('webgpu');
    } else if (HAS_WEBGL2) {
      expect(ok).toBe(true);
      expect(b.kind).toBe('webgl2');
      expect(b.isReady).toBe(true);
    } else {
      expect(ok).toBe(false);
    }
    b.destroy();
  });

  it('explicit webgl2 preference selects WebGL2; cpu preference disables the GPU tier', async () => {
    if (!HAS_WEBGL2) return;
    const b = new GPUBackend({ useGlobalContext: false });
    expect(await b.initialize({ backend: 'webgl2' })).toBe(true);
    expect(b.kind).toBe('webgl2');
    b.destroy();

    const c = new GPUBackend({ useGlobalContext: false });
    expect(await c.initialize({ backend: 'cpu' })).toBe(false);
    expect(c.status).toBe('unsupported');
    c.destroy();

    setGpuBackendPreference('webgl2');
    expect(getGpuBackendPreference()).toBe('webgl2');
    const d = new GPUBackend({ useGlobalContext: false });
    expect(await d.initialize()).toBe(true);
    expect(d.kind).toBe('webgl2');
    d.destroy();
    expect(await resolveGpuBackend()).toBe('webgl2');
  });

  it('add / scale / transpose / matmul on WebGL2 match CPU references', async () => {
    if (!HAS_WEBGL2) return;
    const b = new GPUBackend({ useGlobalContext: false });
    expect(await b.initialize({ backend: 'webgl2' })).toBe(true);
    expect(b.kind).toBe('webgl2');

    const rows = 40;
    const cols = 24;
    const a = seeded(rows * cols, 1);
    const x = seeded(rows * cols, 2);
    const added = await b.add(a, x, rows, cols);
    expect(
      maxRelErr(
        added,
        Float32Array.from(a, (v, i) => v + x[i])
      )
    ).toBeLessThanOrEqual(1e-6);

    const scaled = await b.scale(a, 0.5);
    expect(
      maxRelErr(
        scaled,
        Float32Array.from(a, (v) => v * 0.5)
      )
    ).toBeLessThanOrEqual(1e-6);

    const t = await b.transpose(a, rows, cols);
    const tref = new Float32Array(rows * cols);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) tref[c * rows + r] = a[r * cols + c];
    expect(Array.from(t)).toEqual(Array.from(tref));

    const M = 48;
    const K = 40;
    const N = 36;
    const A = seeded(M * K, 3);
    const B = seeded(K * N, 4);
    const C = await b.matmul(A, B, M, K, N);
    const ref = new Float64Array(M * N);
    for (let i = 0; i < M; i++)
      for (let j = 0; j < N; j++) {
        let s = 0;
        for (let k = 0; k < K; k++) s += A[i * K + k] * B[k * N + j];
        ref[i * N + j] = s;
      }
    expect(maxRelErr(C, ref)).toBeLessThanOrEqual(F32_REL_TOL);
    b.destroy();
  });

  it('GPUMatrixBackend.initialize succeeds without WebGPU when WebGL2 exists, and multiplyAsync matches JS', async () => {
    if (!HAS_WEBGL2) return;
    const gpu = new MatrixAdapter({
      minElements: 1,
      useGlobalBackend: false,
      gpuOptions: { backend: 'webgl2' },
    });
    await gpu.initialize();
    expect(gpu.isReady()).toBe(true);
    expect(gpu.kind).toBe('webgl2');
    const n = 64;
    const av = seeded(n * n, 5);
    const bv = seeded(n * n, 6);
    const a = DenseMatrix.fromFlat(n, n, Array.from(av));
    const b = DenseMatrix.fromFlat(n, n, Array.from(bv));
    const got = await gpu.multiplyAsync(a, b);
    const ref = new Float64Array(n * n);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        let s = 0;
        for (let k = 0; k < n; k++) s += Math.fround(a.get(i, k)) * Math.fround(b.get(k, j));
        ref[i * n + j] = s;
      }
    expect(maxRelErr(got.toFloat64Array(), ref)).toBeLessThanOrEqual(F32_REL_TOL);
    gpu.destroy();
  });
});

describe('matrix GPUBackend tier switching', () => {
  afterEach(() => {
    destroyGlobalGPUBackend();
    setGpuBackendPreference('auto');
  });

  it('re-initializing after destroy leaves no WebGL2 op overrides behind', async () => {
    if (!HAS_WEBGL2) return;
    const b = new GPUBackend({ useGlobalContext: false });
    expect(await b.initialize({ backend: 'webgl2' })).toBe(true);
    expect(b.kind).toBe('webgl2');
    b.destroy();
    // 'cpu' declines every GPU tier, so nothing may be attached afterwards.
    expect(await b.initialize({ backend: 'cpu' })).toBe(false);
    for (const op of ['add', 'matmul', 'transpose', 'scale', 'isReady']) {
      expect(Object.hasOwn(b, op), op).toBe(false);
    }
    expect(b.kind).toBeNull();
    expect(b.isReady).toBe(false);
    b.destroy();
    const ok = await b.initialize({ backend: 'auto' });
    if (ok) {
      expect(b.kind).toBe(HAS_WEBGPU ? 'webgpu' : 'webgl2');
      const out = await b.add(new Float32Array([1, 2]), new Float32Array([3, 4]), 1, 2);
      expect(Array.from(out)).toEqual([4, 6]);
    }
    b.destroy();
  });
});
