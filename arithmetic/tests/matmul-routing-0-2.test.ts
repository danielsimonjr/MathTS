/**
 * Routing and numerical-equivalence tests for Wave 0.2 (#1803):
 * flat synchronous `matmul(a, aRows, aCols, b, bCols)` dispatches to `wasmBackend.multiply`
 * (SIMD GEMM) at flops = aRows * aCols * bCols >= 13_824 when WASM is ready and deterministic
 * mode is off, stays synchronous (`Float64Array`, never a `Promise`) at every size, and falls
 * back to `matmulSequential` otherwise. `computePool.matmul` remains the explicit async
 * worker-pool path where `forceSequential` still wins.
 */

import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { setDeterministic } from '@danielsimonjr/mathts-core';
import { DEFAULT_EXTENDED_HINTS, backendManager, wasmBackend } from '@danielsimonjr/mathts-matrix';
import {
  ComputePool,
  DEFAULT_THRESHOLD_BY_OP,
  matmulSequential,
} from '@danielsimonjr/mathts-parallel';
import { matmul } from '@danielsimonjr/mathts-arithmetic/internal';

function seededFlat(rows: number, cols: number, seed: number): Float64Array {
  let state = seed >>> 0;
  const data = new Float64Array(rows * cols);
  for (let i = 0; i < data.length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    data[i] = (state / 0xffffffff) * 10 - 5;
  }
  return data;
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

function expectMatchesSequential(
  actual: Float64Array,
  a: Float64Array,
  aRows: number,
  aCols: number,
  b: Float64Array,
  bCols: number,
  maxAllowedUlp = 1n
): void {
  expect(actual).not.toBeInstanceOf(Promise);
  expect(actual).toBeInstanceOf(Float64Array);
  const ref = matmulSequential(a, aRows, aCols, b, bCols);
  expect(actual.length).toBe(aRows * bCols);
  expect(actual.length).toBe(ref.length);
  for (let i = 0; i < actual.length; i++) {
    const g = actual[i]!;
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
  backendManager.setHints({
    ...DEFAULT_EXTENDED_HINTS,
    operationThresholds: {
      ...DEFAULT_EXTENDED_HINTS.operationThresholds,
      multiply: { ...DEFAULT_EXTENDED_HINTS.operationThresholds.multiply },
    },
  });
});

describe('flat matmul routing before WASM initialization', () => {
  it('stays synchronous on matmulSequential with 0 calls to wasmBackend.multiply at 24^3 and 64^3', () => {
    expect(wasmBackend.isReady()).toBe(false);
    const spy = vi.spyOn(wasmBackend, 'multiply');

    const a24 = seededFlat(24, 24, 1);
    const b24 = seededFlat(24, 24, 2);
    expectMatchesSequential(matmul(a24, 24, 24, b24, 24), a24, 24, 24, b24, 24, 0n);

    const a64 = seededFlat(64, 64, 3);
    const b64 = seededFlat(64, 64, 4);
    expectMatchesSequential(matmul(a64, 64, 64, b64, 64), a64, 64, 64, b64, 64, 0n);

    expect(spy).toHaveBeenCalledTimes(0);
  });
});

describe('flat matmul routing after WASM initialization', () => {
  beforeAll(async () => {
    await backendManager.initialize();
  });

  it('has WASM ready and aligns with the 13,824 flop WASM cut and 7,077,888 pool cut', () => {
    expect(wasmBackend.isReady()).toBe(true);
    expect(DEFAULT_EXTENDED_HINTS.operationThresholds.multiply?.wasm).toBe(13_824);
    expect(DEFAULT_THRESHOLD_BY_OP.matmul).toBe(7_077_888);
  });

  describe('flop threshold gate', () => {
    it('makes 0 calls to wasmBackend.multiply at 12x12x12 (1,728 flops)', () => {
      const a = seededFlat(12, 12, 11);
      const b = seededFlat(12, 12, 12);
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const out = matmul(a, 12, 12, b, 12);

      expect(spy).toHaveBeenCalledTimes(0);
      expectMatchesSequential(out, a, 12, 12, b, 12, 0n);
    });

    it('makes 0 calls to wasmBackend.multiply at 23x24x24 (13,248 flops)', () => {
      const a = seededFlat(23, 24, 21);
      const b = seededFlat(24, 24, 22);
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const out = matmul(a, 23, 24, b, 24);

      expect(spy).toHaveBeenCalledTimes(0);
      expectMatchesSequential(out, a, 23, 24, b, 24, 0n);
    });

    it('makes 1 call to wasmBackend.multiply at 24x24x24 (13,824 flops) and returns a sync Float64Array', () => {
      const a = seededFlat(24, 24, 31);
      const b = seededFlat(24, 24, 32);
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const out = matmul(a, 24, 24, b, 24);

      expect(spy).toHaveBeenCalledTimes(1);
      expectMatchesSequential(out, a, 24, 24, b, 24);
    });

    it('makes 1 call to wasmBackend.multiply at 64x64x64 (262,144 flops) and returns a sync Float64Array', () => {
      const a = seededFlat(64, 64, 41);
      const b = seededFlat(64, 64, 42);
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const out = matmul(a, 64, 64, b, 64);

      expect(spy).toHaveBeenCalledTimes(1);
      expectMatchesSequential(out, a, 64, 64, b, 64);
    });

    it('gates rectangular matrices by flops (aRows * aCols * bCols), not element count', () => {
      const spy = vi.spyOn(wasmBackend, 'multiply');

      // 4x64 * 64x4 = 1,024 flops -> JS
      const shortA = seededFlat(4, 64, 51);
      const shortB = seededFlat(64, 4, 52);
      const shortRes = matmul(shortA, 4, 64, shortB, 4);
      expect(spy).toHaveBeenCalledTimes(0);
      expectMatchesSequential(shortRes, shortA, 4, 64, shortB, 4, 0n);

      // 64x4 * 4x64 = 16,384 flops -> WASM
      const wideA = seededFlat(64, 4, 53);
      const wideB = seededFlat(4, 64, 54);
      const wideRes = matmul(wideA, 64, 4, wideB, 64);
      expect(spy).toHaveBeenCalledTimes(1);
      expectMatchesSequential(wideRes, wideA, 64, 4, wideB, 64);

      // 29x31 * 31x27 = 24,273 flops (odd columns exercise SIMD tail lane) -> WASM
      spy.mockClear();
      const oddA = seededFlat(29, 31, 55);
      const oddB = seededFlat(31, 27, 56);
      const oddRes = matmul(oddA, 29, 31, oddB, 27);
      expect(spy).toHaveBeenCalledTimes(1);
      expectMatchesSequential(oddRes, oddA, 29, 31, oddB, 27);
    });

    it('handles subarray Float64Array inputs with non-zero byteOffset without mutating inputs', () => {
      const bigA = seededFlat(30, 24, 61);
      const bigB = seededFlat(30, 24, 62);
      const a = bigA.subarray(24 * 3, 24 * 27); // 24x24 view
      const b = bigB.subarray(24 * 2, 24 * 26); // 24x24 view
      const aCopy = new Float64Array(a);
      const bCopy = new Float64Array(b);
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const out = matmul(a, 24, 24, b, 24);

      expect(spy).toHaveBeenCalledTimes(1);
      expect(out).not.toBe(a);
      expect(out).not.toBe(b);
      expectMatchesSequential(out, a, 24, 24, b, 24);
      expect(a).toEqual(aCopy);
      expect(b).toEqual(bCopy);
    });
  });

  describe('fallback gates (deterministic, not ready, disabled via hints)', () => {
    it('makes 0 calls at 64x64x64 when deterministic mode is enabled, and restores routing when off', () => {
      const a = seededFlat(64, 64, 71);
      const b = seededFlat(64, 64, 72);
      const spy = vi.spyOn(wasmBackend, 'multiply');

      setDeterministic(true);
      const detRes = matmul(a, 64, 64, b, 64);
      expect(spy).toHaveBeenCalledTimes(0);
      expectMatchesSequential(detRes, a, 64, 64, b, 64, 0n);

      setDeterministic(false);
      const wasmRes = matmul(a, 64, 64, b, 64);
      expect(spy).toHaveBeenCalledTimes(1);
      expectMatchesSequential(wasmRes, a, 64, 64, b, 64);
    });

    it('makes 0 calls at 64x64x64 when wasmBackend reports not ready', () => {
      const a = seededFlat(64, 64, 81);
      const b = seededFlat(64, 64, 82);
      vi.spyOn(wasmBackend, 'isReady').mockReturnValue(false);
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const out = matmul(a, 64, 64, b, 64);

      expect(spy).toHaveBeenCalledTimes(0);
      expectMatchesSequential(out, a, 64, 64, b, 64, 0n);
    });

    it('makes 0 calls at 64x64x64 when the multiply WASM threshold hint disables WASM for that size', () => {
      const a = seededFlat(64, 64, 83);
      const b = seededFlat(64, 64, 84);
      backendManager.setHints({
        operationThresholds: {
          ...DEFAULT_EXTENDED_HINTS.operationThresholds,
          multiply: { wasm: 500_000 },
        },
      });
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const out = matmul(a, 64, 64, b, 64);

      expect(spy).toHaveBeenCalledTimes(0);
      expectMatchesSequential(out, a, 64, 64, b, 64, 0n);
    });
  });

  describe('edge cases (NaN, Infinity, -0, empty / 0-dim, invalid lengths)', () => {
    it('propagates NaN identically to matmulSequential at both 12x12 and 24x24', () => {
      for (const n of [12, 24]) {
        const a = new Float64Array(n * n).fill(1);
        const b = new Float64Array(n * n).fill(1);
        a[0] = 0;
        b[0] = NaN;
        a[5 * n + 3] = NaN;

        const out = matmul(a, n, n, b, n);
        expectMatchesSequential(out, a, n, n, b, n);
        expect(Number.isNaN(out[0])).toBe(true);
        expect(Number.isNaN(out[5 * n])).toBe(true);
      }
    });

    it('propagates Infinity and 0*Infinity=NaN identically to matmulSequential at 12x12 and 24x24', () => {
      for (const n of [12, 24]) {
        const a = new Float64Array(n * n).fill(1);
        const b = new Float64Array(n * n).fill(1);
        a[0] = 0;
        b[0] = Infinity;
        b[1] = Infinity;
        b[n + 1] = -Infinity;

        const out = matmul(a, n, n, b, n);
        expectMatchesSequential(out, a, n, n, b, n);
        expect(Number.isNaN(out[0])).toBe(true);
        expect(out[n]).toBe(Infinity);
        expect(Number.isNaN(out[2 * n + 1])).toBe(true);
      }
    });

    it('matches matmulSequential on signed zero (-0) inputs at 12x12 and 24x24', () => {
      for (const n of [12, 24]) {
        const a = new Float64Array(n * n).fill(-0);
        const b = new Float64Array(n * n).fill(0);
        b[0] = -1;

        const out = matmul(a, n, n, b, n);
        expectMatchesSequential(out, a, n, n, b, n);
      }
    });

    it('handles empty / 0-dim matrices with 0 calls to wasmBackend.multiply', () => {
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const cases: Array<[Float64Array, number, number, Float64Array, number]> = [
        [new Float64Array(0), 0, 0, new Float64Array(0), 0],
        [new Float64Array(0), 0, 24, seededFlat(24, 24, 91), 24],
        [seededFlat(24, 24, 92), 24, 24, new Float64Array(0), 0],
        [new Float64Array(0), 24, 0, new Float64Array(0), 24],
      ];

      for (const [a, aRows, aCols, b, bCols] of cases) {
        const out = matmul(a, aRows, aCols, b, bCols);
        expectMatchesSequential(out, a, aRows, aCols, b, bCols, 0n);
      }
      expect(spy).toHaveBeenCalledTimes(0);
    });

    it('preserves exact matmulSequential error messages on invalid buffer lengths without calling WASM', () => {
      const spy = vi.spyOn(wasmBackend, 'multiply');
      const aValid = seededFlat(24, 24, 93);
      const bValid = seededFlat(24, 24, 94);

      expect(() => matmul(new Float64Array(10), 24, 24, bValid, 24)).toThrow(
        'matmul: a has 10 elements, expected 24x24'
      );
      expect(() => matmul(aValid, 24, 24, new Float64Array(10), 24)).toThrow(
        'matmul: inner dimensions must match (b has 10 elements, expected aCols*bCols = 24*24)'
      );
      expect(() => matmul(new Float64Array(3), 2, 3, new Float64Array(12), 4)).toThrow(
        'matmul: a has 3 elements, expected 2x3'
      );
      expect(() => matmul(new Float64Array(6), 2, 3, new Float64Array(5), 4)).toThrow(
        'matmul: inner dimensions must match (b has 5 elements, expected aCols*bCols = 3*4)'
      );

      expect(spy).toHaveBeenCalledTimes(0);
    });
  });

  describe('worker-pool path (computePool.matmul)', () => {
    let pool: ComputePool;

    beforeAll(async () => {
      pool = new ComputePool({ thresholdByOp: { matmul: 1 } });
      await pool.initialize();
    });

    afterAll(async () => {
      await pool.terminate();
    });

    it('forceSequential still wins on computePool.matmul even above the pool matmul threshold', async () => {
      const a = seededFlat(64, 64, 101);
      const b = seededFlat(64, 64, 102);

      const par = await pool.matmul(a, 64, 64, b, 64);
      expect(par.parallelized).toBe(true);
      expectMatchesSequential(par.result, a, 64, 64, b, 64, 0n);

      const forcedSeq = await pool.matmul(a, 64, 64, b, 64, { forceSequential: true });
      expect(forcedSeq.parallelized).toBe(false);
      expect(forcedSeq.chunks).toBe(1);
      expectMatchesSequential(forcedSeq.result, a, 64, 64, b, 64, 0n);
    });
  });
});
