/**
 * WebGL2 backend — real-browser suite.
 *
 * Runs the GLSL ES 3.00 kernels on a real WebGL2 context (SwiftShader/llvmpipe in CI)
 * and compares them with independent CPU references in f32. Tolerances are the same
 * f32 bounds the WebGPU browser suites use (1e-3 relative); nothing here is widened.
 *
 * Gate: when WebGL2 float rendering is missing the suite skips locally, but FAILS in
 * CI so a runner without WebGL2 cannot pass silently.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as W from '../src/webgl/index.js';

declare const __MATHTS_CI__: boolean;
const IS_CI = typeof __MATHTS_CI__ !== 'undefined' && __MATHTS_CI__;

const HAS_WEBGL2 = W.hasWebGL2();
const F32_REL_TOL = 1e-3;
/** Software-adapter FFT bound (peak-relative), copied from the WebGPU FFT browser suite. */
const FFT_PEAK_REL_TOL = 2e-3;

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seeded(n: number, seed: number, scale = 5): Float32Array {
  const next = mulberry32(seed);
  return Float32Array.from({ length: n }, () => Math.fround(next() * 2 * scale - scale));
}

/** Max relative error, scaled by max(1, |ref|). NaN/Inf must match exactly. */
function maxRelErr(got: ArrayLike<number>, ref: ArrayLike<number>): number {
  expect(got.length).toBe(ref.length);
  let worst = 0;
  for (let i = 0; i < ref.length; i++) {
    const g = got[i];
    const r = ref[i];
    if (!Number.isFinite(r) || !Number.isFinite(g)) {
      if (!(Number.isNaN(r) && Number.isNaN(g)) && g !== r) return Infinity;
      continue;
    }
    worst = Math.max(worst, Math.abs(g - r) / Math.max(1, Math.abs(r)));
  }
  return worst;
}

describe('WebGL2 backend (browser)', () => {
  let be: W.WebGL2Backend | null = null;

  beforeAll(() => {
    if (!HAS_WEBGL2) return;
    be = W.WebGL2Backend.create();
  });

  afterAll(() => {
    be?.dispose();
  });

  it('WebGL2 with float render targets is available in CI', () => {
    if (IS_CI) expect(HAS_WEBGL2).toBe(true);
    expect(typeof HAS_WEBGL2).toBe('boolean');
  });

  it('reports capabilities from the live context', () => {
    if (!HAS_WEBGL2) return;
    const caps = W.detectWebGL2Capabilities();
    expect(caps.supported).toBe(true);
    expect(caps.colorBufferFloat).toBe(true);
    expect(caps.maxTextureSize).toBeGreaterThanOrEqual(2048);
    expect(be!.isReady).toBe(true);
    expect(be!.context.status).toBe('ready');
  });

  describe('matrix ops', () => {
    it('add / subtract / multiply / divide match f32 CPU results', () => {
      if (!be) return;
      const rows = 37;
      const cols = 53;
      const a = seeded(rows * cols, 1);
      const b = seeded(rows * cols, 2);
      const ref = (f: (x: number, y: number) => number) =>
        Float32Array.from(a, (x, i) => Math.fround(f(x, b[i])));
      expect(
        maxRelErr(
          be.add(a, b, rows, cols),
          ref((x, y) => x + y)
        )
      ).toBeLessThanOrEqual(1e-6);
      expect(
        maxRelErr(
          be.subtract(a, b, rows, cols),
          ref((x, y) => x - y)
        )
      ).toBeLessThanOrEqual(1e-6);
      expect(
        maxRelErr(
          be.multiplyElementwise(a, b, rows, cols),
          ref((x, y) => x * y)
        )
      ).toBeLessThanOrEqual(1e-6);
      expect(
        maxRelErr(
          be.divideElementwise(a, b, rows, cols),
          ref((x, y) => x / y)
        )
      ).toBeLessThanOrEqual(1e-6);
    });

    it('scale matches f32 CPU result, including flat arrays wider than one texture row', () => {
      if (!be) return;
      const a = seeded(20000, 3);
      const ref = Float32Array.from(a, (x) => Math.fround(x * -1.75));
      expect(maxRelErr(be.scale(a, -1.75), ref)).toBeLessThanOrEqual(1e-6);
    });

    it('transpose matches the CPU transpose for rectangular shapes', () => {
      if (!be) return;
      for (const [rows, cols] of [
        [1, 7],
        [7, 1],
        [13, 29],
        [64, 64],
      ]) {
        const a = seeded(rows * cols, rows * 100 + cols);
        const ref = new Float32Array(rows * cols);
        for (let r = 0; r < rows; r++)
          for (let c = 0; c < cols; c++) ref[c * rows + r] = a[r * cols + c];
        expect(Array.from(be.transpose(a, rows, cols))).toEqual(Array.from(ref));
      }
    });

    it('matmul matches an f64 CPU reference within f32 tolerance', () => {
      if (!be) return;
      for (const [M, K, N] of [
        [1, 1, 1],
        [3, 5, 2],
        [32, 64, 16],
        [65, 129, 33],
      ]) {
        const a = seeded(M * K, M + K);
        const b = seeded(K * N, K + N);
        const ref = new Float64Array(M * N);
        for (let i = 0; i < M; i++)
          for (let j = 0; j < N; j++) {
            let s = 0;
            for (let k = 0; k < K; k++) s += a[i * K + k] * b[k * N + j];
            ref[i * N + j] = s;
          }
        expect(maxRelErr(be.matmul(a, b, M, K, N), ref)).toBeLessThanOrEqual(F32_REL_TOL);
      }
    });

    it('rejects mismatched shapes', () => {
      if (!be) return;
      expect(() => be!.add(new Float32Array(3), new Float32Array(4), 1, 3)).toThrow(RangeError);
      expect(() => be!.matmul(new Float32Array(6), new Float32Array(6), 2, 3, 3)).toThrow(
        RangeError
      );
    });

    it('handles empty inputs', () => {
      if (!be) return;
      expect(be.add(new Float32Array(0), new Float32Array(0), 0, 5).length).toBe(0);
      expect(be.scale(new Float32Array(0), 2).length).toBe(0);
      expect(be.transpose(new Float32Array(0), 0, 3).length).toBe(0);
    });
  });

  describe('element-wise chains', () => {
    const ORACLE: Record<W.WebGL2ElementwiseOp, (x: number) => number> = {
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

    it('every op matches its CPU oracle within f32 tolerance', () => {
      if (!be) return;
      const xs = seeded(4096, 11, 0.9);
      for (const op of W.WEBGL2_ELEMENTWISE_OPS) {
        const got = be.elementwiseChain([op], xs);
        expect(got).not.toBeNull();
        const ref = Float64Array.from(xs, ORACLE[op]);
        expect(maxRelErr(got!, ref), op).toBeLessThanOrEqual(F32_REL_TOL);
      }
    });

    it('a fused chain equals the composed scalar chain', () => {
      if (!be) return;
      const xs = seeded(3000, 12, 0.8);
      const ops = ['sin', 'exp', 'abs', 'log', 'tanh'] as const;
      const got = be.elementwiseChain(ops, xs)!;
      const ref = Float64Array.from(xs, (x) =>
        Math.tanh(Math.log(Math.abs(Math.exp(Math.sin(x)))))
      );
      expect(maxRelErr(got, ref)).toBeLessThanOrEqual(F32_REL_TOL);
    });

    it('pins IEEE domain semantics like the WebGPU kernels', () => {
      if (!be) return;
      const lg = be.elementwiseChain(['log'], new Float32Array([0, -0, -1, 1]))!;
      expect(lg[0]).toBe(-Infinity);
      expect(lg[1]).toBe(-Infinity);
      expect(lg[2]).toBeNaN();
      expect(lg[3]).toBe(0);
      const at = be.elementwiseChain(['atanh'], new Float32Array([1, -1, 2, -3, 0]))!;
      expect(at[0]).toBe(Infinity);
      expect(at[1]).toBe(-Infinity);
      expect(at[2]).toBeNaN();
      expect(at[3]).toBeNaN();
      expect(at[4]).toBe(0);
    });

    it('declines unsupported ops and empty chains', () => {
      if (!be) return;
      expect(be.elementwiseChain(['expm1'], new Float32Array([1]))).toBeNull();
      expect(be.elementwiseChain([], new Float32Array([1]))).toBeNull();
    });
  });

  describe('reductions', () => {
    it('sum / max / min match CPU over sizes that exercise padding and odd shapes', () => {
      if (!be) return;
      for (const n of [1, 2, 3, 5, 17, 1000, 4096, 20000]) {
        const xs = seeded(n, n, 3);
        let sum = 0;
        for (const x of xs) sum += x;
        expect(
          Math.abs(be.reduce(xs, 'sum') - sum) / Math.max(1, Math.abs(sum)),
          'sum ' + n
        ).toBeLessThanOrEqual(F32_REL_TOL);
        expect(be.reduce(xs, 'max')).toBe(Math.fround(Math.max(...xs)));
        expect(be.reduce(xs, 'min')).toBe(Math.fround(Math.min(...xs)));
      }
    });

    it('max / min of all-negative / all-positive inputs ignore padding identities', () => {
      if (!be) return;
      const neg = Float32Array.from({ length: 1001 }, (_, i) => -1 - (i % 13));
      expect(be.reduce(neg, 'max')).toBe(-1);
      const pos = Float32Array.from({ length: 1001 }, (_, i) => 1 + (i % 13));
      expect(be.reduce(pos, 'min')).toBe(1);
    });

    it('chain + reduce applies the chain first', () => {
      if (!be) return;
      const xs = seeded(5000, 21, 2);
      let sum = 0;
      for (const x of xs) sum += Math.abs(Math.sin(x));
      const got = be.elementwiseChainReduce(['sin', 'abs'], xs, 'sum')!;
      expect(Math.abs(got - sum) / sum).toBeLessThanOrEqual(F32_REL_TOL);
    });
  });

  describe('FFT', () => {
    function dft(re: ArrayLike<number>, im: ArrayLike<number>, inverse: boolean) {
      const n = re.length;
      const R = new Float64Array(n);
      const I = new Float64Array(n);
      for (let k = 0; k < n; k++) {
        let sr = 0;
        let si = 0;
        for (let t = 0; t < n; t++) {
          const ang = ((inverse ? 1 : -1) * 2 * Math.PI * k * t) / n;
          sr += re[t] * Math.cos(ang) - im[t] * Math.sin(ang);
          si += re[t] * Math.sin(ang) + im[t] * Math.cos(ang);
        }
        R[k] = inverse ? sr / n : sr;
        I[k] = inverse ? si / n : si;
      }
      return { R, I };
    }

    it('forward FFT matches a direct DFT relative to the spectrum peak', () => {
      if (!be) return;
      for (const n of [1, 2, 8, 64, 1024]) {
        const re = seeded(n, n + 5, 2);
        const im = seeded(n, n + 6, 2);
        const got = be.fft(re, im)!;
        const { R, I } = dft(re, im, false);
        let peak = 0;
        for (let k = 0; k < n; k++) peak = Math.max(peak, Math.abs(R[k]), Math.abs(I[k]));
        let err = 0;
        for (let k = 0; k < n; k++)
          err = Math.max(err, Math.abs(got.real[k] - R[k]), Math.abs(got.imag[k] - I[k]));
        // Same software-adapter peak-relative bound as functions/tests/signal/transforms/gpu-fft.browser.test.ts.
        expect(err / Math.max(1, peak), 'n=' + n).toBeLessThanOrEqual(FFT_PEAK_REL_TOL);
      }
    });

    it('inverse FFT round-trips and is scaled by 1/n', () => {
      if (!be) return;
      const n = 4096;
      const re = seeded(n, 77, 2);
      const im = seeded(n, 78, 2);
      const f = be.fft(re, im)!;
      const back = be.fft(f.real, f.imag, true)!;
      // Round trip = forward + inverse, compared peak-relative like the forward check.
      const peakRel = (got: Float32Array, ref: Float32Array) => {
        let peak = 0;
        let err = 0;
        for (let i = 0; i < ref.length; i++) {
          peak = Math.max(peak, Math.abs(ref[i]));
          err = Math.max(err, Math.abs(got[i] - ref[i]));
        }
        return err / Math.max(1, peak);
      };
      expect(peakRel(back.real, re)).toBeLessThanOrEqual(FFT_PEAK_REL_TOL);
      expect(peakRel(back.imag, im)).toBeLessThanOrEqual(FFT_PEAK_REL_TOL);
    });

    it('declines non power-of-two and mismatched lengths', () => {
      if (!be) return;
      expect(be.fft(new Float32Array(3), new Float32Array(3))).toBeNull();
      expect(be.fft(new Float32Array(4), new Float32Array(2))).toBeNull();
    });
  });

  describe('lifecycle, disposal and context loss', () => {
    it('reuses pooled targets across dispatches (no unbounded growth)', () => {
      if (!be) return;
      const a = seeded(1024, 9);
      for (let i = 0; i < 20; i++) be.scale(a, 2);
      const before = be.getStats();
      expect(before.inUse).toBe(0);
      for (let i = 0; i < 20; i++) be.scale(a, 2);
      const after = be.getStats();
      expect(after.inUse).toBe(0);
      // Same shapes: the pool hands back the same targets instead of allocating new ones.
      expect(after.pooled).toBe(before.pooled);
    });

    it('dispose releases the context and later calls fail instead of returning stale data', () => {
      if (!HAS_WEBGL2) return;
      const local = W.WebGL2Backend.create()!;
      const canvas = local.context.getCanvas();
      expect(local.scale(new Float32Array([1, 2]), 3)[1]).toBe(6);
      local.dispose();
      expect(local.context.status).toBe('disposed');
      expect(local.isReady).toBe(false);
      expect(() => local.scale(new Float32Array([1]), 2)).toThrow(W.WebGL2ContextLostError);
      const gl = canvas && (canvas.getContext('webgl2') as WebGL2RenderingContext | null);
      if (gl) expect(gl.isContextLost()).toBe(true);
    });

    it('context loss marks the backend not ready; ops throw and best-effort ops return null', async () => {
      if (!HAS_WEBGL2) return;
      const canvas = document.createElement('canvas');
      document.body.appendChild(canvas);
      const local = W.WebGL2Backend.create({ canvas })!;
      const gl = local.context.getGL();
      const lose = gl.getExtension('WEBGL_lose_context');
      expect(lose).not.toBeNull();
      let notified = false;
      local.context.onContextLost(() => {
        notified = true;
      });
      lose!.loseContext();
      await new Promise((r) => setTimeout(r, 100));
      expect(notified).toBe(true);
      expect(local.context.status).toBe('lost');
      expect(local.isReady).toBe(false);
      expect(() => local.add(new Float32Array(1), new Float32Array(1), 1, 1)).toThrow(
        W.WebGL2ContextLostError
      );
      expect(local.elementwiseChain(['sin'], new Float32Array([1]))).toBeNull();
      expect(local.fft(new Float32Array(2), new Float32Array(2))).toBeNull();
      lose!.restoreContext();
      await new Promise((r) => setTimeout(r, 300));
      expect(local.context.status).toBe('ready');
      expect(local.isReady).toBe(true);
      expect(Array.from(local.scale(new Float32Array([1, 2]), 3))).toEqual([3, 6]);
      local.dispose();
      canvas.remove();
    });
  });

  describe('backend selection', () => {
    it('auto picks WebGPU when an adapter exists, else WebGL2', async () => {
      const adapter =
        typeof navigator !== 'undefined' && 'gpu' in navigator
          ? await navigator.gpu.requestAdapter().catch(() => null)
          : null;
      const kind = await W.resolveGpuBackend();
      expect(kind).toBe(adapter ? 'webgpu' : HAS_WEBGL2 ? 'webgl2' : 'cpu');
      expect(await W.resolveGpuBackend({ prefer: 'webgl2' })).toBe(HAS_WEBGL2 ? 'webgl2' : 'cpu');
      expect(await W.resolveGpuBackend({ prefer: 'cpu' })).toBe('cpu');
      const all = await W.availableGpuBackends();
      expect(all[all.length - 1]).toBe('cpu');
      if (HAS_WEBGL2) expect(all).toContain('webgl2');
    });
  });
});
