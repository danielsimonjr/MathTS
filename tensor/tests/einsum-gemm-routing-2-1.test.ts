/**
 * Routing and numerical-equivalence tests for Wave 2.1 (#1803):
 * `Tensor.einsum` / `einsum` lowers eligible 2-operand float64 contractions
 * (both subscript strings, pairwise multi-operand steps, and structured
 * `EinsumSpec`) to `backendManager.multiply` (AssemblyScript WASM SIMD GEMM)
 * at per-GEMM flops M * K * N >= 13,824 when WASM is ready and deterministic
 * mode is off, while keeping sub-threshold, non-GEMM, non-float64, and
 * deterministic calls on the pure TypeScript einsum path.
 */

import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { setDeterministic } from '@danielsimonjr/mathts-core';
import { DEFAULT_EXTENDED_HINTS, backendManager, wasmBackend } from '@danielsimonjr/mathts-matrix';
import { Tensor, einsum, float32, idx, int32, slice, type EinsumSpec } from '../src/index';

function seededTensor(shape: ReadonlyArray<number>, seed: number): Tensor {
  let state = seed >>> 0;
  const size = Tensor.sizeOf(shape);
  const data = new Float64Array(size);
  for (let i = 0; i < size; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    data[i] = (state / 0xffffffff) * 10 - 5;
  }
  return new Tensor(shape, data);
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
 * Compute the pure-TS reference result by temporarily enabling deterministic mode,
 * which forces `Tensor.einsum` onto the TypeScript reference kernel.
 */
function runTsReference(fn: () => Tensor): Tensor {
  setDeterministic(true);
  try {
    return fn();
  } finally {
    setDeterministic(false);
  }
}

/**
 * Compare two float64 tensors element-by-element with both relative tolerance
 * (`<= 1e-11`) and tight ULP distance (0–1 ULP when accumulation order matches).
 */
function expectTensorsClose(
  actual: Tensor,
  expected: Tensor,
  maxAllowedUlp: bigint | null = 1n,
  relTol = 1e-11
): void {
  expect(actual.dtype).toBe(expected.dtype);
  expect(actual.shape).toEqual(expected.shape);
  const got = actual.data;
  const ref = expected.data;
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
      const relErr = Math.abs(g - r) / Math.max(Math.abs(r), 1e-12);
      expect(relErr).toBeLessThanOrEqual(relTol);
      if (maxAllowedUlp !== null) {
        expect(ulpDistance(g, r)).toBeLessThanOrEqual(maxAllowedUlp);
      }
    }
  }
}

const MATMUL_SPEC: EinsumSpec = {
  contractions: [
    {
      pair: [
        [0, 1],
        [1, 0],
      ],
    },
  ],
  free: [
    { operand: 0, axis: 0 },
    { operand: 1, axis: 1 },
  ],
};

afterEach(() => {
  vi.restoreAllMocks();
  setDeterministic(false);
  backendManager.setHints({ ...DEFAULT_EXTENDED_HINTS });
});

describe('Tensor.einsum GEMM routing before WASM initialization', () => {
  it('stays on pure TS with 0 calls to wasmBackend.multiply at 24^3 and 64^3 before initialize()', () => {
    expect(wasmBackend.isReady()).toBe(false);
    const spy = vi.spyOn(wasmBackend, 'multiply');

    const a24 = seededTensor([24, 24], 1);
    const b24 = seededTensor([24, 24], 2);
    expectTensorsClose(Tensor.einsum('ij,jk->ik', a24, b24), a24.matMul(b24), 0n);
    expectTensorsClose(Tensor.einsum(MATMUL_SPEC, a24, b24), a24.matMul(b24), 0n);

    const a64 = seededTensor([64, 64], 3);
    const b64 = seededTensor([64, 64], 4);
    expectTensorsClose(einsum('ij,jk->ik', a64, b64), a64.matMul(b64), 0n);

    expect(spy).toHaveBeenCalledTimes(0);
  });
});

describe('Tensor.einsum GEMM routing after WASM initialization', () => {
  beforeAll(async () => {
    await backendManager.initialize();
  });

  it('has WASM ready and matches BackendManager multiply threshold (13,824)', () => {
    expect(wasmBackend.isReady()).toBe(true);
    expect(DEFAULT_EXTENDED_HINTS.operationThresholds.multiply?.wasm).toBe(13_824);
  });

  describe('flop threshold gate (13,824 multiply-adds per GEMM)', () => {
    it('makes 0 calls to wasmBackend.multiply at 12^3 (1,728 flops)', () => {
      const a = seededTensor([12, 12], 11);
      const b = seededTensor([12, 12], 12);
      const ref = runTsReference(() => Tensor.einsum('ij,jk->ik', a, b));
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const strRes = Tensor.einsum('ij,jk->ik', a, b);
      const specRes = Tensor.einsum(MATMUL_SPEC, a, b);

      expect(spy).toHaveBeenCalledTimes(0);
      expectTensorsClose(strRes, ref, 0n);
      expectTensorsClose(specRes, ref, 0n);

      // Batched [4, 12, 12] @ [4, 12, 12]: total flops across batch = 6,912 and
      // sqrt(sizeA*sizeB*outSize) = 13,824, yet per-GEMM flops = 1,728 < 13,824 -> TS!
      const bSmallA = seededTensor([4, 12, 12], 13);
      const bSmallB = seededTensor([4, 12, 12], 14);
      const bSmallRef = runTsReference(() => Tensor.einsum('bij,bjk->bik', bSmallA, bSmallB));
      const bSmallRes = Tensor.einsum('bij,bjk->bik', bSmallA, bSmallB);
      expect(spy).toHaveBeenCalledTimes(0);
      expectTensorsClose(bSmallRes, bSmallRef, 0n);
    });

    it('makes 0 calls to wasmBackend.multiply at 23x24x24 (13,248 flops)', () => {
      const a = seededTensor([23, 24], 21);
      const b = seededTensor([24, 24], 22);
      const ref = runTsReference(() => Tensor.einsum('ij,jk->ik', a, b));
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const strRes = Tensor.einsum('ij,jk->ik', a, b);
      const specRes = Tensor.einsum(MATMUL_SPEC, a, b);

      expect(spy).toHaveBeenCalledTimes(0);
      expectTensorsClose(strRes, ref, 0n);
      expectTensorsClose(specRes, ref, 0n);
    });

    it('makes 1 call to wasmBackend.multiply at 24^3 (13,824 flops) for string, implicit, and EinsumSpec', () => {
      const a = seededTensor([24, 24], 31);
      const b = seededTensor([24, 24], 32);
      const ref = runTsReference(() => Tensor.einsum('ij,jk->ik', a, b));
      const matmulRef = a.matMul(b);
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const explicitRes = Tensor.einsum('ij,jk->ik', a, b);
      expect(spy).toHaveBeenCalledTimes(1);
      expectTensorsClose(explicitRes, ref);
      expectTensorsClose(explicitRes, matmulRef);

      spy.mockClear();
      const implicitRes = einsum('ij,jk', a, b);
      expect(spy).toHaveBeenCalledTimes(1);
      expectTensorsClose(implicitRes, ref);

      spy.mockClear();
      const specRes = Tensor.einsum(MATMUL_SPEC, a, b);
      expect(spy).toHaveBeenCalledTimes(1);
      expectTensorsClose(specRes, ref);

      // Reversed contraction pair order [[1, 0], [0, 1]] also routes cleanly.
      spy.mockClear();
      const reversedSpec: EinsumSpec = {
        contractions: [
          {
            pair: [
              [1, 0],
              [0, 1],
            ],
          },
        ],
        free: [
          { operand: 0, axis: 0 },
          { operand: 1, axis: 1 },
        ],
      };
      const reversedRes = Tensor.einsum(reversedSpec, a, b);
      expect(spy).toHaveBeenCalledTimes(1);
      expectTensorsClose(reversedRes, ref);
    });

    it('makes 1 call to wasmBackend.multiply at 64^3 (262,144 flops)', () => {
      const a = seededTensor([64, 64], 41);
      const b = seededTensor([64, 64], 42);
      const ref = runTsReference(() => Tensor.einsum('ij,jk->ik', a, b));
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const res = Tensor.einsum('ij,jk->ik', a, b);
      expect(spy).toHaveBeenCalledTimes(1);
      expectTensorsClose(res, ref);
      expectTensorsClose(res, a.matMul(b));
    });

    it('gates rectangular, odd-column, and matrix-vector shapes by M * K * N flops', () => {
      const spy = vi.spyOn(wasmBackend, 'multiply');

      // 4x64 @ 64x4 = 1,024 flops -> TS
      const shortA = seededTensor([4, 64], 51);
      const shortB = seededTensor([64, 4], 52);
      const shortRef = runTsReference(() => Tensor.einsum('ij,jk->ik', shortA, shortB));
      expectTensorsClose(Tensor.einsum('ij,jk->ik', shortA, shortB), shortRef, 0n);
      expect(spy).toHaveBeenCalledTimes(0);

      // 64x4 @ 4x64 = 16,384 flops -> WASM
      const wideA = seededTensor([64, 4], 53);
      const wideB = seededTensor([4, 64], 54);
      const wideRef = runTsReference(() => Tensor.einsum('ij,jk->ik', wideA, wideB));
      expectTensorsClose(Tensor.einsum('ij,jk->ik', wideA, wideB), wideRef);
      expect(spy).toHaveBeenCalledTimes(1);

      // 29x31 @ 31x27 = 24,273 flops (odd column SIMD tail lane) -> WASM
      spy.mockClear();
      const oddA = seededTensor([29, 31], 55);
      const oddB = seededTensor([31, 27], 56);
      const oddRef = runTsReference(() => Tensor.einsum('ij,jk->ik', oddA, oddB));
      expectTensorsClose(Tensor.einsum('ij,jk->ik', oddA, oddB), oddRef);
      expect(spy).toHaveBeenCalledTimes(1);

      // Matrix-vector (M=128, K=128, N=1 -> 16,384 flops) and vector-matrix -> WASM
      spy.mockClear();
      const mvA = seededTensor([128, 128], 57);
      const mvX = seededTensor([128], 58);
      const mvRef = runTsReference(() => Tensor.einsum('ij,j->i', mvA, mvX));
      expectTensorsClose(Tensor.einsum('ij,j->i', mvA, mvX), mvRef);
      expect(spy).toHaveBeenCalledTimes(1);

      spy.mockClear();
      const vmRef = runTsReference(() => Tensor.einsum('i,ij->j', mvX, mvA));
      expectTensorsClose(Tensor.einsum('i,ij->j', mvX, mvA), vmRef);
      expect(spy).toHaveBeenCalledTimes(1);
    });
  });

  describe('transposed, batched, ellipsis, higher-rank, strided, and multi-operand contractions', () => {
    it('routes transposed contractions (ij,kj->ik, ji,jk->ik, ji,kj->ki) through WASM SIMD GEMM', () => {
      const a = seededTensor([24, 30], 61);
      const bT = seededTensor([28, 30], 62);
      const refB = runTsReference(() => Tensor.einsum('ij,kj->ik', a, bT));

      const spy = vi.spyOn(wasmBackend, 'multiply');
      const resB = Tensor.einsum('ij,kj->ik', a, bT);
      expect(spy).toHaveBeenCalledTimes(1);
      expectTensorsClose(resB, refB);

      spy.mockClear();
      const aT = seededTensor([30, 24], 63);
      const b = seededTensor([30, 28], 64);
      const refA = runTsReference(() => Tensor.einsum('ji,jk->ik', aT, b));
      const resA = Tensor.einsum('ji,jk->ik', aT, b);
      expect(spy).toHaveBeenCalledTimes(1);
      expectTensorsClose(resA, refA);

      spy.mockClear();
      const aSq = seededTensor([24, 24], 65);
      const bSq = seededTensor([24, 24], 66);
      const refOutT = runTsReference(() => Tensor.einsum('ji,kj->ki', aSq, bSq));
      const resOutT = Tensor.einsum('ji,kj->ki', aSq, bSq);
      expect(spy).toHaveBeenCalledTimes(1);
      expectTensorsClose(resOutT, refOutT);
    });

    it('routes batched GEMM (bij,bjk->bik, singleton batch, non-leading batch, ellipsis broadcast)', () => {
      const spy = vi.spyOn(wasmBackend, 'multiply');

      // Standard batched GEMM: B=4, 24x24x24 -> 4 WASM calls
      const bA = seededTensor([4, 24, 24], 71);
      const bB = seededTensor([4, 24, 24], 72);
      const bRef = runTsReference(() => Tensor.einsum('bij,bjk->bik', bA, bB));
      const bRes = Tensor.einsum('bij,bjk->bik', bA, bB);
      expect(spy).toHaveBeenCalledTimes(4);
      expectTensorsClose(bRes, bRef);
      expectTensorsClose(bRes, bA.matMul(bB));

      // Singleton batch (B=1): single WASM call
      spy.mockClear();
      const sA = seededTensor([1, 24, 24], 73);
      const sB = seededTensor([1, 24, 24], 74);
      const sRef = runTsReference(() => Tensor.einsum('bij,bjk->bik', sA, sB));
      const sRes = Tensor.einsum('bij,bjk->bik', sA, sB);
      expect(spy).toHaveBeenCalledTimes(1);
      expectTensorsClose(sRes, sRef);

      // Non-leading batch axis + permuted output: ibj,jbk->kbi (B=3 -> 3 WASM calls)
      spy.mockClear();
      const mA = seededTensor([24, 3, 24], 75);
      const mB = seededTensor([24, 3, 24], 76);
      const mRef = runTsReference(() => Tensor.einsum('ibj,jbk->kbi', mA, mB));
      const mRes = Tensor.einsum('ibj,jbk->kbi', mA, mB);
      expect(spy).toHaveBeenCalledTimes(3);
      expectTensorsClose(mRes, mRef);

      // Ellipsis broadcasting: [2, 1, 24, 24] x [1, 3, 24, 24] -> [2, 3, 24, 24] (6 WASM calls)
      spy.mockClear();
      const eA = seededTensor([2, 1, 24, 24], 77);
      const eB = seededTensor([1, 3, 24, 24], 78);
      const eRef = runTsReference(() => Tensor.einsum('...ij,...jk->...ik', eA, eB));
      const eRes = Tensor.einsum('...ij,...jk->...ik', eA, eB);
      expect(spy).toHaveBeenCalledTimes(6);
      expectTensorsClose(eRes, eRef);
      expectTensorsClose(eRes, eA.matMul(eB));

      // Asymmetric ellipsis rank: [24, 24] x [3, 24, 24] -> 1 fused GEMM call (24x24 @ 24x72)
      spy.mockClear();
      const a2d = seededTensor([24, 24], 79);
      const b3d = seededTensor([3, 24, 24], 80);
      const asymRef = runTsReference(() => Tensor.einsum('...ij,...jk->...ik', a2d, b3d));
      const asymRes = Tensor.einsum('...ij,...jk->...ik', a2d, b3d);
      expect(spy).toHaveBeenCalledTimes(1);
      expectTensorsClose(asymRes, asymRef);
      expectTensorsClose(asymRes, a2d.matMul(b3d));
    });

    it('routes higher-rank tensor contractions, tensordot, and named-Index contract via GEMM', () => {
      const spy = vi.spyOn(wasmBackend, 'multiply');

      // Contiguous 4-D contraction: M=32, K=30, N=21 (20,160 flops) -> 1 call
      const tA = seededTensor([4, 8, 6, 5], 81);
      const tB = seededTensor([6, 5, 7, 3], 82);
      const ref1 = runTsReference(() => Tensor.einsum('abcd,cdef->abef', tA, tB));
      const res1 = Tensor.einsum('abcd,cdef->abef', tA, tB);
      expect(spy).toHaveBeenCalledTimes(1);
      expectTensorsClose(res1, ref1);

      // Permuted 4-D inputs and interleaved output: acbd,edfc->faeb -> 1 call
      spy.mockClear();
      const pA = seededTensor([4, 6, 8, 5], 83);
      const pB = seededTensor([7, 5, 3, 6], 84);
      const ref2 = runTsReference(() => Tensor.einsum('acbd,edfc->faeb', pA, pB));
      const res2 = Tensor.einsum('acbd,edfc->faeb', pA, pB);
      expect(spy).toHaveBeenCalledTimes(1);
      expectTensorsClose(res2, ref2);

      // Tensor.tensordot delegates to EinsumSpec -> 1 call
      spy.mockClear();
      const tdRef = runTsReference(() =>
        tA.tensordot(tB, [
          [2, 0],
          [3, 1],
        ])
      );
      const tdRes = tA.tensordot(tB, [
        [2, 0],
        [3, 1],
      ]);
      expect(spy).toHaveBeenCalledTimes(1);
      expectTensorsClose(tdRes, tdRef);

      // Tensor.contract delegates to EinsumSpec -> 1 call
      spy.mockClear();
      const iA = idx(4, 'a');
      const iB = idx(8, 'b');
      const iC = idx(6, 'c');
      const iD = idx(5, 'd');
      const iE = idx(7, 'e');
      const iF = idx(3, 'f');
      const labeledA = new Tensor(tA.shape, tA.data, [iA, iB, iC, iD]);
      const labeledB = new Tensor(tB.shape, tB.data, [iC, iD, iE, iF]);
      const cRef = runTsReference(() => labeledA.contract(labeledB));
      const cRes = labeledA.contract(labeledB);
      expect(spy).toHaveBeenCalledTimes(1);
      expectTensorsClose(cRes, cRef);
    });

    it('routes 3-operand chained contractions (ij,jk,kl->il) pairwise to WASM and honors optimize: false', () => {
      const a = seededTensor([24, 24], 91);
      const b = seededTensor([24, 24], 92);
      const c = seededTensor([24, 24], 93);
      const ref = runTsReference(() => Tensor.einsum('ij,jk,kl->il', a, b, c));
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const res = Tensor.einsum('ij,jk,kl->il', a, b, c);
      expect(spy).toHaveBeenCalledTimes(2);
      expectTensorsClose(res, ref, null, 1e-11);
      expectTensorsClose(res, a.matMul(b).matMul(c), null, 1e-11);

      // Explicit optimize: false uses single 3-way direct loop (0 GEMM calls)
      spy.mockClear();
      const unopt = einsum('ij,jk,kl->il', [a, b, c], { optimize: false });
      expect(spy).toHaveBeenCalledTimes(0);
      expectTensorsClose(unopt, ref, null, 1e-11);
    });

    it('handles non-contiguous strided views (transposed, offset-sliced, and negative-stride)', () => {
      const parentA = seededTensor([40, 24], 101);
      const offsetView = slice(parentA, [{ start: 8, stop: 32 }, null]); // 24x24 contiguous slice with offset > 0
      const transposedView = seededTensor([24, 24], 102).T; // strided transpose view
      const reversedView = slice(seededTensor([24, 24], 103), [{ step: -1 }, null]); // negative stride
      const b = seededTensor([24, 24], 104);

      const spy = vi.spyOn(wasmBackend, 'multiply');

      const refOffset = runTsReference(() => Tensor.einsum('ij,jk->ik', offsetView, b));
      expectTensorsClose(Tensor.einsum('ij,jk->ik', offsetView, b), refOffset);
      expect(spy).toHaveBeenCalledTimes(1);

      spy.mockClear();
      const refTrans = runTsReference(() => Tensor.einsum('ij,jk->ik', transposedView, b));
      expectTensorsClose(Tensor.einsum('ij,jk->ik', transposedView, b), refTrans);
      expect(spy).toHaveBeenCalledTimes(1);

      // Transposed view + transpose subscript cancels into zero-copy contiguous layout!
      spy.mockClear();
      const refCancel = runTsReference(() => Tensor.einsum('ji,jk->ik', transposedView, b));
      expectTensorsClose(Tensor.einsum('ji,jk->ik', transposedView, b), refCancel);
      expect(spy).toHaveBeenCalledTimes(1);

      spy.mockClear();
      const refRev = runTsReference(() => Tensor.einsum('ij,jk->ik', reversedView, b));
      expectTensorsClose(Tensor.einsum('ij,jk->ik', reversedView, b), refRev);
      expect(spy).toHaveBeenCalledTimes(1);
    });
  });

  describe('fallback gates (deterministic, unavailable, threshold hint, non-float64 dtypes)', () => {
    it('makes 0 calls at 64^3 when isDeterministic() is true, and resumes when turned off', () => {
      const a = seededTensor([64, 64], 111);
      const b = seededTensor([64, 64], 112);
      const ref = runTsReference(() => Tensor.einsum('ij,jk->ik', a, b));
      const spy = vi.spyOn(wasmBackend, 'multiply');

      setDeterministic(true);
      expectTensorsClose(Tensor.einsum('ij,jk->ik', a, b), ref, 0n);
      expectTensorsClose(Tensor.einsum(MATMUL_SPEC, a, b), ref, 0n);
      expect(spy).toHaveBeenCalledTimes(0);

      setDeterministic(false);
      expectTensorsClose(Tensor.einsum('ij,jk->ik', a, b), ref);
      expect(spy).toHaveBeenCalledTimes(1);
    });

    it('makes 0 calls when wasmBackend reports not ready or threshold hint exceeds flops', () => {
      const a = seededTensor([64, 64], 113);
      const b = seededTensor([64, 64], 114);
      const ref = runTsReference(() => Tensor.einsum('ij,jk->ik', a, b));
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const readySpy = vi.spyOn(wasmBackend, 'isReady').mockReturnValue(false);
      expectTensorsClose(Tensor.einsum('ij,jk->ik', a, b), ref, 0n);
      expectTensorsClose(Tensor.einsum(MATMUL_SPEC, a, b), ref, 0n);
      expect(spy).toHaveBeenCalledTimes(0);
      readySpy.mockRestore();

      backendManager.setHints({
        operationThresholds: {
          ...DEFAULT_EXTENDED_HINTS.operationThresholds,
          multiply: { wasm: 500_000 },
        },
      });
      expectTensorsClose(Tensor.einsum('ij,jk->ik', a, b), ref, 0n);
      expect(spy).toHaveBeenCalledTimes(0);
    });

    it('stays on TS with 0 calls for non-float64 dtypes (float32, int32)', () => {
      const a32 = float32(seededTensor([24, 24], 121));
      const b32 = float32(seededTensor([24, 24], 122));
      const aInt = int32(new Int32Array(24 * 24).fill(2)).reshape([24, 24]);
      const bInt = int32(new Int32Array(24 * 24).fill(3)).reshape([24, 24]);
      const spy = vi.spyOn(wasmBackend, 'multiply');

      const res32 = Tensor.einsum('ij,jk->ik', a32, b32);
      const resInt = Tensor.einsum('ij,jk->ik', aInt, bInt);
      const resSpec32 = Tensor.einsum(MATMUL_SPEC, a32, b32);

      expect(spy).toHaveBeenCalledTimes(0);
      expect(res32.dtype).toBe('float32');
      expect(resInt.dtype).toBe('int32');
      expect(resInt.data[0]).toBe(24 * 6);
      expect(resSpec32.shape).toEqual([24, 24]);
    });
  });

  describe('non-GEMM patterns and edge cases stay on pure TS with 0 WASM calls', () => {
    it('keeps diagonals, traces, Hadamard, outer, dot, solo-axis reductions, hyperedges, and broadcasts on TS', () => {
      const m64a = seededTensor([64, 64], 131);
      const m64b = seededTensor([64, 64], 132);
      const v128a = seededTensor([128], 133);
      const v128b = seededTensor([128], 134);
      const v20kA = seededTensor([20_000], 135);
      const v20kB = seededTensor([20_000], 136);
      const v20kC = seededTensor([20_000], 137);
      const t3 = seededTensor([24, 24, 24], 138);
      const m24 = seededTensor([24, 24], 139);
      const kBroadA = seededTensor([24, 1], 140);

      const cases: Array<() => Tensor> = [
        () => Tensor.einsum('ii->i', m64a),
        () => Tensor.einsum('ii->', m64a),
        () => Tensor.einsum('ij,ij->ij', m64a, m64b),
        () => Tensor.einsum('i,j->ij', v128a, v128b),
        () => Tensor.einsum('ij,ij->', m64a, m64b),
        () => Tensor.einsum('i,i->', v20kA, v20kB),
        () => Tensor.einsum('iij,jk->ik', t3, m24),
        () => Tensor.einsum('ij,jkk->ik', m24, t3),
        () => Tensor.einsum('ij,jk->k', m64a, m64b),
        () => Tensor.einsum('ij,jk->i', m64a, m64b),
        () => Tensor.einsum('i,i,i->', v20kA, v20kB, v20kC),
        () => Tensor.einsum('ij,jk->ik', kBroadA, m24),
        () =>
          Tensor.einsum(
            {
              contractions: [
                {
                  pair: [
                    [0, 0],
                    [0, 1],
                  ],
                },
              ],
              free: [
                { operand: 1, axis: 0 },
                { operand: 1, axis: 1 },
              ],
            },
            m24,
            m24
          ),
      ];

      const refs = cases.map((fn) => runTsReference(fn));
      const spy = vi.spyOn(wasmBackend, 'multiply');

      cases.forEach((fn, idxCase) => {
        expectTensorsClose(fn(), refs[idxCase]!, 0n);
      });
      expect(spy).toHaveBeenCalledTimes(0);
    });

    it('handles empty / zero-size dimensions with 0 WASM calls', () => {
      const spy = vi.spyOn(wasmBackend, 'multiply');
      const zCon = Tensor.einsum('ij,jk->ik', Tensor.zeros([24, 0]), Tensor.zeros([0, 24]));
      expect(zCon.shape).toEqual([24, 24]);
      expect(zCon.data.every((v) => v === 0)).toBe(true);

      const zFree = Tensor.einsum('ij,jk->ik', Tensor.zeros([0, 24]), Tensor.zeros([24, 24]));
      expect(zFree.shape).toEqual([0, 24]);

      expect(spy).toHaveBeenCalledTimes(0);
    });

    it('propagates NaN, Infinity, 0*Infinity, and -0 identically to TS einsum at 24x24', () => {
      const n = 24;
      const aData = new Float64Array(n * n).fill(1);
      const bData = new Float64Array(n * n).fill(1);
      aData[0] = 0;
      bData[0] = Infinity; // 0 * Infinity -> NaN
      aData[2 * n + 3] = NaN;
      bData[1] = Infinity;
      bData[n + 1] = -Infinity; // Infinity + (-Infinity) -> NaN
      aData[4 * n] = -0;
      bData[0] = Infinity;
      const a = new Tensor([n, n], aData);
      const b = new Tensor([n, n], bData);

      const ref = runTsReference(() => Tensor.einsum('ij,jk->ik', a, b));
      const spy = vi.spyOn(wasmBackend, 'multiply');
      const res = Tensor.einsum('ij,jk->ik', a, b);

      expect(spy).toHaveBeenCalledTimes(1);
      expectTensorsClose(res, ref, 0n);
      expect(Number.isNaN(res.data[0]!)).toBe(true);
      expect(Number.isNaN(res.data[2 * n]!)).toBe(true);
      expect(Number.isNaN(res.data[1]!)).toBe(true);
    });
  });
});
