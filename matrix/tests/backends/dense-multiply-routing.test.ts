/**
 * Routing and numerical-equivalence tests for Wave 0.1 (#1803):
 * public `DenseMatrix.multiply` and `matrix.multiply` dispatch to `wasmBackend.multiply`
 * (SIMD GEMM) at flops = rows(A) * cols(A) * cols(B) >= 13_824 when WASM is ready and
 * deterministic mode is off, and stay on `gemmF64` otherwise.
 */

import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { setDeterministic } from '@danielsimonjr/mathts-core';
import { DenseMatrix, isDenseMatrix } from '../../src/types/DenseMatrix.js';
import { SparseMatrix } from '../../src/types/SparseMatrix.js';
import { gemmF64 } from '../../src/types/dense/gemm-f64.js';
import { multiply } from '../../src/typed-operations.js';
import { backendManager } from '../../src/backends/BackendManager.js';
import { wasmBackend } from '../../src/backends/wasm/WASMBackend.js';
import {
  DEFAULT_CONFIG,
  getConfig,
  resetConfig,
  setBackendEnabled,
  setConfig,
} from '../../src/backends/config.js';

function seededMatrix(rows: number, cols: number, seed: number): DenseMatrix {
  let state = seed >>> 0;
  const data = new Float64Array(rows * cols);
  for (let i = 0; i < data.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    data[i] = (state / 0xffffffff) * 10 - 5;
  }
  return new DenseMatrix(rows, cols, data);
}

function multiplyDense(a: DenseMatrix, b: DenseMatrix): DenseMatrix {
  const res: unknown = multiply(a, b);
  if (!isDenseMatrix(res)) {
    throw new Error('Expected matrix.multiply(DenseMatrix, DenseMatrix) to return a DenseMatrix');
  }
  return res;
}

function ulpDistance(a: number, b: number): bigint {
  if (Object.is(a, b)) return 0n;
  if (Number.isNaN(a) && Number.isNaN(b)) return 0n;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return -1n;
  const buf = new ArrayBuffer(16);
  const f64 = new Float64Array(buf);
  const i64 = new BigInt64Array(buf);
  f64[0] = a;
  f64[1] = b;
  let ia = i64[0]!;
  let ib = i64[1]!;
  if (ia < 0n) ia = 0x8000000000000000n - ia;
  if (ib < 0n) ib = 0x8000000000000000n - ib;
  return ia >= ib ? ia - ib : ib - ia;
}

/**
 * Compare a DenseMatrix result against `gemmF64`.
 *
 * Measured across 24^3..256^3 and odd-column rectangular sizes on Node 22:
 * `matrix_multiply_simd_ptr` and `gemmF64` accumulate IEEE-754 f64 products in
 * identical ascending `k` order without FMA, yielding 0 ULP difference; we allow
 * up to 1 ULP here to guard against minor non-zero rounding variance without
 * weakening accuracy.
 */
function expectMatchesGemmF64(
  actual: DenseMatrix,
  a: DenseMatrix,
  b: DenseMatrix,
  maxAllowedUlp = 1n
): void {
  const ref = gemmF64(a.toFloat64Array(), b.toFloat64Array(), a.rows, a.cols, b.cols);
  const got = actual.toFloat64Array();
  expect(actual.rows).toBe(a.rows);
  expect(actual.cols).toBe(b.cols);
  expect(got.length).toBe(ref.length);
  for (let i = 0; i < got.length; i++) {
    const g = got[i]!;
    const r = ref[i]!;
    if (Number.isNaN(r)) {
      expect(Number.isNaN(g)).toBe(true);
    } else if (!Number.isFinite(r)) {
      expect(g).toBe(r);
    } else if (r === 0) {
      expect(Object.is(g, r)).toBe(true);
    } else {
      expect(ulpDistance(g, r)).toBeLessThanOrEqual(maxAllowedUlp);
      expect(g).toBeCloseTo(r, 9);
    }
  }
}

afterEach(() => {
  vi.restoreAllMocks();
  setDeterministic(false);
  resetConfig();
});

describe('DenseMatrix.multiply / matrix.multiply routing before WASM initialization', () => {
  it('stays on gemmF64 with 0 calls to wasmBackend.multiply at 24^3 and 64^3 when WASM is not initialized', () => {
    expect(wasmBackend.isReady()).toBe(false);
    const spy = vi.spyOn(wasmBackend, 'multiply');

    const a24 = seededMatrix(24, 24, 1);
    const b24 = seededMatrix(24, 24, 2);
    expectMatchesGemmF64(a24.multiply(b24), a24, b24, 0n);
    expectMatchesGemmF64(multiplyDense(a24, b24), a24, b24, 0n);

    const a64 = seededMatrix(64, 64, 3);
    const b64 = seededMatrix(64, 64, 4);
    expectMatchesGemmF64(a64.multiply(b64), a64, b64, 0n);
    expectMatchesGemmF64(multiplyDense(a64, b64), a64, b64, 0n);

    expect(spy).not.toHaveBeenCalled();
  });
});

describe('DenseMatrix.multiply / matrix.multiply routing after WASM initialization', () => {
  beforeAll(async () => {
    await backendManager.initialize();
  });

  it('has WASM ready and preserves the 13,824 flop threshold', () => {
    expect(wasmBackend.isReady()).toBe(true);
    expect(DEFAULT_CONFIG.backends.wasm.operationThresholds?.multiply).toBe(13_824);
  });

  describe('flop threshold gate', () => {
    it('makes 0 calls to wasmBackend.multiply at 12x12x12 (1,728 flops)', () => {
      const a = seededMatrix(12, 12, 11);
      const b = seededMatrix(12, 12, 12);
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const denseRes = a.multiply(b);
      const fnRes = multiplyDense(a, b);

      expect(spy).toHaveBeenCalledTimes(0);
      expectMatchesGemmF64(denseRes, a, b, 0n);
      expectMatchesGemmF64(fnRes, a, b, 0n);
    });

    it('makes 0 calls to wasmBackend.multiply at 23x24x24 (13,248 flops)', () => {
      const a = seededMatrix(23, 24, 21);
      const b = seededMatrix(24, 24, 22);
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const denseRes = a.multiply(b);
      const fnRes = multiplyDense(a, b);

      expect(spy).toHaveBeenCalledTimes(0);
      expectMatchesGemmF64(denseRes, a, b, 0n);
      expectMatchesGemmF64(fnRes, a, b, 0n);
    });

    it('makes 1 call to wasmBackend.multiply at 24x24x24 (13,824 flops)', () => {
      const a = seededMatrix(24, 24, 31);
      const b = seededMatrix(24, 24, 32);
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const denseRes = a.multiply(b);
      expect(spy).toHaveBeenCalledTimes(1);
      expectMatchesGemmF64(denseRes, a, b);

      spy.mockClear();
      const fnRes = multiplyDense(a, b);
      expect(spy).toHaveBeenCalledTimes(1);
      expectMatchesGemmF64(fnRes, a, b);
    });

    it('makes 1 call to wasmBackend.multiply at 64x64x64 (262,144 flops)', () => {
      const a = seededMatrix(64, 64, 41);
      const b = seededMatrix(64, 64, 42);
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const denseRes = a.multiply(b);
      expect(spy).toHaveBeenCalledTimes(1);
      expectMatchesGemmF64(denseRes, a, b);

      spy.mockClear();
      const fnRes = multiplyDense(a, b);
      expect(spy).toHaveBeenCalledTimes(1);
      expectMatchesGemmF64(fnRes, a, b);
    });

    it('gates rectangular matrices by flops (rows(A)*cols(A)*cols(B)), not element count', () => {
      const spy = vi.spyOn(wasmBackend, 'multiply');

      // 4x64 · 64x4 = 1,024 flops -> JS
      const shortA = seededMatrix(4, 64, 51);
      const shortB = seededMatrix(64, 4, 52);
      const shortRes = shortA.multiply(shortB);
      expect(spy).toHaveBeenCalledTimes(0);
      expectMatchesGemmF64(shortRes, shortA, shortB, 0n);

      // 64x4 · 4x64 = 16,384 flops -> WASM
      const wideA = seededMatrix(64, 4, 53);
      const wideB = seededMatrix(4, 64, 54);
      const wideRes = wideA.multiply(wideB);
      expect(spy).toHaveBeenCalledTimes(1);
      expectMatchesGemmF64(wideRes, wideA, wideB);

      // 29x31 · 31x27 = 24,273 flops (odd column count exercises SIMD tail lane) -> WASM
      spy.mockClear();
      const oddA = seededMatrix(29, 31, 55);
      const oddB = seededMatrix(31, 27, 56);
      const oddRes = oddA.multiply(oddB);
      expect(spy).toHaveBeenCalledTimes(1);
      expectMatchesGemmF64(oddRes, oddA, oddB);
    });

    it('routes sliced view DenseMatrix operands above threshold correctly', () => {
      const parent = seededMatrix(40, 24, 61);
      const view = parent.slice({ rowStart: 8, rowEnd: 32 }); // 24x24 view
      const b = seededMatrix(24, 24, 62);
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const res = view.multiply(b);
      expect(spy).toHaveBeenCalledTimes(1);
      expectMatchesGemmF64(res, view, b);
    });
  });

  describe('fallback gates (deterministic, unavailable, disabled, sparse)', () => {
    it('makes 0 calls at 64x64x64 when deterministic mode is enabled', () => {
      const a = seededMatrix(64, 64, 71);
      const b = seededMatrix(64, 64, 72);
      const spy = vi.spyOn(wasmBackend, 'multiply');

      setDeterministic(true);
      const denseRes = a.multiply(b);
      const fnRes = multiplyDense(a, b);

      expect(spy).toHaveBeenCalledTimes(0);
      expectMatchesGemmF64(denseRes, a, b, 0n);
      expectMatchesGemmF64(fnRes, a, b, 0n);

      // Turning deterministic mode off restores WASM routing
      setDeterministic(false);
      a.multiply(b);
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('makes 0 calls at 64x64x64 when wasmBackend reports unavailable / not ready', () => {
      const a = seededMatrix(64, 64, 81);
      const b = seededMatrix(64, 64, 82);
      vi.spyOn(wasmBackend, 'isReady').mockReturnValue(false);
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const denseRes = a.multiply(b);
      const fnRes = multiplyDense(a, b);

      expect(spy).toHaveBeenCalledTimes(0);
      expectMatchesGemmF64(denseRes, a, b, 0n);
      expectMatchesGemmF64(fnRes, a, b, 0n);
    });

    it('makes 0 calls at 64x64x64 when WASM backend is disabled in config', () => {
      const a = seededMatrix(64, 64, 83);
      const b = seededMatrix(64, 64, 84);
      setBackendEnabled('wasm', false);
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const res = a.multiply(b);
      expect(spy).toHaveBeenCalledTimes(0);
      expectMatchesGemmF64(res, a, b, 0n);
    });

    it('honors a configured multiply threshold override', () => {
      const spy = vi.spyOn(wasmBackend, 'multiply');
      setConfig({
        backends: {
          ...getConfig().backends,
          wasm: {
            ...getConfig().backends.wasm,
            operationThresholds: {
              ...getConfig().backends.wasm.operationThresholds,
              multiply: 500_000,
            },
          },
        },
      });
      const a = seededMatrix(64, 64, 85);
      const b = seededMatrix(64, 64, 86);
      a.multiply(b);
      expect(spy).toHaveBeenCalledTimes(0);
    });

    it('falls back to gemmF64 without calling wasmBackend for DenseMatrix * SparseMatrix', () => {
      const a = seededMatrix(32, 32, 87);
      const bDense = DenseMatrix.identity(32);
      const bSparse = SparseMatrix.identity(32);
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const res = a.multiply(bSparse);
      expect(spy).toHaveBeenCalledTimes(0);
      expectMatchesGemmF64(res, a, bDense, 0n);
    });
  });

  describe('edge cases (NaN, Infinity, -0, empty / 0-dim)', () => {
    it('propagates NaN identically to gemmF64 at both sub-threshold (12x12) and WASM (24x24) sizes', () => {
      for (const n of [12, 24]) {
        const aData = new Float64Array(n * n).fill(1);
        const bData = new Float64Array(n * n).fill(1);
        aData[0] = 0;
        bData[0] = NaN;
        aData[5 * n + 3] = NaN;
        const a = new DenseMatrix(n, n, aData);
        const b = new DenseMatrix(n, n, bData);

        const res = a.multiply(b);
        expectMatchesGemmF64(res, a, b);
        expect(Number.isNaN(res.get(0, 0))).toBe(true);
        expect(Number.isNaN(res.get(5, 0))).toBe(true);
      }
    });

    it('propagates Infinity and 0*Infinity=NaN identically to gemmF64 at 12x12 and 24x24', () => {
      for (const n of [12, 24]) {
        const aData = new Float64Array(n * n).fill(1);
        const bData = new Float64Array(n * n).fill(1);
        // Row 0 has 0 * Infinity -> NaN
        aData[0] = 0;
        bData[0] = Infinity;
        // Row 1 has positive finite * Infinity -> Infinity (col 0)
        // Row 2 has Infinity + (-Infinity) -> NaN (col 1)
        bData[1] = Infinity;
        bData[n + 1] = -Infinity;
        const a = new DenseMatrix(n, n, aData);
        const b = new DenseMatrix(n, n, bData);

        const res = a.multiply(b);
        expectMatchesGemmF64(res, a, b);
        expect(Number.isNaN(res.get(0, 0))).toBe(true);
        expect(res.get(1, 0)).toBe(Infinity);
        expect(Number.isNaN(res.get(2, 1))).toBe(true);
      }
    });

    it('matches gemmF64 on signed zero (-0) inputs at 12x12 and 24x24', () => {
      for (const n of [12, 24]) {
        const aData = new Float64Array(n * n).fill(-0);
        const bData = new Float64Array(n * n).fill(0);
        bData[0] = -1;
        const a = new DenseMatrix(n, n, aData);
        const b = new DenseMatrix(n, n, bData);

        const res = a.multiply(b);
        expectMatchesGemmF64(res, a, b);
      }
    });

    it('handles empty / 0-dim matrices with 0 calls to wasmBackend.multiply', () => {
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const cases: Array<[DenseMatrix, DenseMatrix, number, number]> = [
        [DenseMatrix.zeros(0, 0), DenseMatrix.zeros(0, 0), 0, 0],
        [DenseMatrix.zeros(0, 24), seededMatrix(24, 24, 91), 0, 24],
        [seededMatrix(24, 24, 92), DenseMatrix.zeros(24, 0), 24, 0],
        [DenseMatrix.zeros(24, 0), DenseMatrix.zeros(0, 24), 24, 24],
      ];

      for (const [a, b, rows, cols] of cases) {
        const res = a.multiply(b);
        expect(res.rows).toBe(rows);
        expect(res.cols).toBe(cols);
        expectMatchesGemmF64(res, a, b, 0n);
      }
      expect(spy).toHaveBeenCalledTimes(0);
    });
  });
});
