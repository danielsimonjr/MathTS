/**
 * Routing and numerical-equivalence tests for Wave 4.1 (#1803):
 * `lu`, `cholesky`, and `qr` route trailing updates through the synchronous
 * WASM SIMD GEMM (`wasmBackend.multiply`) at leading dimension >= 256 when
 * WASM is initialized, enabled, and deterministic mode is off, and stay on
 * their unblocked JS factorisations otherwise.
 */

import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { setDeterministic } from '@danielsimonjr/mathts-core';
import { DenseMatrix } from '../../src/types/DenseMatrix.js';
import { lu, luSolve } from '../../src/operations/triangular/lu.js';
import { cholesky } from '../../src/operations/triangular/cholesky.js';
import { qr } from '../../src/operations/qr/qr.js';
import { BLOCKED_DECOMP_MIN_N } from '../../src/operations/blocked-gemm.js';
import { backendManager } from '../../src/backends/BackendManager.js';
import { wasmBackend } from '../../src/backends/wasm/WASMBackend.js';
import { resetConfig, setBackendEnabled } from '../../src/backends/config.js';

function makeDiagDominant(rows: number, cols: number, seed: number): DenseMatrix {
  let state = seed >>> 0;
  const data = new Float64Array(rows * cols);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      data[i * cols + j] = (state / 0xffffffff) * 2 - 1;
    }
    if (i < cols) {
      data[i * cols + i] += Math.min(rows, cols) * 0.5;
    }
  }
  return new DenseMatrix(rows, cols, data);
}

function makeSPD(n: number, seed: number): DenseMatrix {
  let state = seed >>> 0;
  const a = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      a[i * n + j] = (state / 0xffffffff) * 2 - 1;
    }
  }
  const m = new DenseMatrix(n, n, a);
  const gram = m.transpose().multiply(m).toFloat64Array();
  for (let i = 0; i < n; i++) {
    gram[i * n + i] += n;
  }
  return new DenseMatrix(n, n, gram);
}

function maxAbsDiff(a: Float64Array, b: Float64Array): number {
  let max = 0;
  for (let i = 0; i < a.length; i++) {
    const d = Math.abs(a[i]! - b[i]!);
    if (d > max) max = d;
  }
  return max;
}

afterEach(() => {
  vi.restoreAllMocks();
  setDeterministic(false);
  resetConfig();
});

describe('Wave 4.1 blocked decomposition routing before WASM initialization', () => {
  it('stays on unblocked JS with 0 calls to wasmBackend.multiply at n=256 when WASM is not loaded', () => {
    expect(wasmBackend.isReady()).toBe(false);
    expect(BLOCKED_DECOMP_MIN_N).toBe(256);

    const spy = vi.spyOn(wasmBackend, 'multiply');
    const A = makeDiagDominant(256, 256, 101);
    const S = makeSPD(256, 102);

    const luRes = lu(A);
    const cholRes = cholesky(S);
    const qrRes = qr(A);

    expect(spy).toHaveBeenCalledTimes(0);
    expect(luRes.P.length).toBe(256);
    expect(cholRes.L.rows).toBe(256);
    expect(qrRes.Q.rows).toBe(256);
  });
});

describe('Wave 4.1 blocked decomposition routing after WASM initialization', () => {
  beforeAll(async () => {
    await backendManager.initialize();
  });

  it('keeps n=192 below the 256 threshold on unblocked JS (0 WASM multiply calls)', () => {
    const spy = vi.spyOn(wasmBackend, 'multiply');
    const A = makeDiagDominant(192, 192, 201);
    const S = makeSPD(192, 202);
    spy.mockClear();

    lu(A);
    cholesky(S);
    qr(A);

    expect(spy).toHaveBeenCalledTimes(0);
  });

  it('routes lu(256) and lu(275) through wasmBackend.multiply with unchanged permutation and residual', () => {
    for (const n of [256, 275]) {
      // Non-diagonally-dominant seed to force partial pivoting swaps across blocks
      let state = (300 + n) >>> 0;
      const raw = new Float64Array(n * n);
      for (let i = 0; i < raw.length; i++) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        raw[i] = (state / 0xffffffff) * 2 - 1;
      }
      const A = new DenseMatrix(n, n, raw);

      setDeterministic(true);
      const ref = lu(A);
      setDeterministic(false);

      const spy = vi.spyOn(wasmBackend, 'multiply');
      const blocked = lu(A);
      expect(spy.mock.calls.length).toBeGreaterThan(0);
      spy.mockRestore();

      expect(blocked.P).toEqual(ref.P);
      expect(maxAbsDiff(blocked.L.toFloat64Array(), ref.L.toFloat64Array())).toBeLessThan(1e-10);
      expect(maxAbsDiff(blocked.U.toFloat64Array(), ref.U.toFloat64Array())).toBeLessThan(1e-10);

      // Verify ||P·A - L·U||_inf and luSolve accuracy
      const prod = blocked.L.multiply(blocked.U).toFloat64Array();
      const orig = A.toFloat64Array();
      let paLuErr = 0;
      for (let i = 0; i < n; i++) {
        const srcRow = blocked.P[i]!;
        for (let j = 0; j < n; j++) {
          const d = Math.abs(orig[srcRow * n + j]! - prod[i * n + j]!);
          if (d > paLuErr) paLuErr = d;
        }
      }
      expect(paLuErr).toBeLessThan(1e-10);

      const b = new Float64Array(n);
      for (let i = 0; i < n; i++) b[i] = (i % 7) - 3;
      const x = luSolve(blocked, b);
      let solveErr = 0;
      for (let i = 0; i < n; i++) {
        let sum = 0;
        for (let j = 0; j < n; j++) sum += orig[i * n + j]! * x[j]!;
        solveErr = Math.max(solveErr, Math.abs(sum - b[i]!));
      }
      expect(solveErr).toBeLessThan(1e-9);
    }
  });

  it('throws the same singular NumericError on blocked lu(256)', () => {
    const data = makeDiagDominant(256, 256, 401).toFloat64Array();
    for (let j = 0; j < 256; j++) data[150 * 256 + j] = 0;
    const singular = new DenseMatrix(256, 256, data);
    expect(() => lu(singular)).toThrow('lu: matrix is singular (zero pivot encountered)');
  });

  it('routes cholesky(256) and cholesky(275) through wasmBackend.multiply with tight residual', () => {
    for (const n of [256, 275]) {
      const S = makeSPD(n, 500 + n);

      setDeterministic(true);
      const ref = cholesky(S);
      setDeterministic(false);

      const spy = vi.spyOn(wasmBackend, 'multiply');
      const blocked = cholesky(S);
      expect(spy.mock.calls.length).toBeGreaterThan(0);
      spy.mockRestore();

      expect(maxAbsDiff(blocked.L.toFloat64Array(), ref.L.toFloat64Array())).toBeLessThan(1e-11);

      const recon = blocked.L.multiply(blocked.L.transpose()).toFloat64Array();
      expect(maxAbsDiff(recon, S.toFloat64Array())).toBeLessThan(1e-10);
    }
  });

  it('throws the same non-SPD error on blocked cholesky(256)', () => {
    const data = makeSPD(256, 601).toFloat64Array();
    data[200 * 256 + 200] = -1;
    const nonSpd = new DenseMatrix(256, 256, data);
    expect(() => cholesky(nonSpd)).toThrow('cholesky: matrix is not positive definite');
  });

  it('routes qr() through wasmBackend.multiply for square, tall, wide, full-mode, and rank-deficient >= 256 matrices', () => {
    const shapes: Array<[number, number, 'reduced' | 'full']> = [
      [256, 256, 'reduced'],
      [270, 260, 'reduced'],
      [270, 260, 'full'],
      [256, 280, 'reduced'],
    ];

    for (const [m, n, mode] of shapes) {
      const A = makeDiagDominant(m, n, 700 + m + n);
      const spy = vi.spyOn(wasmBackend, 'multiply');
      const { Q, R } = qr(A, { mode });
      expect(spy.mock.calls.length).toBeGreaterThan(0);
      spy.mockRestore();

      const k = mode === 'full' ? m : Math.min(m, n);
      expect(Q.rows).toBe(m);
      expect(Q.cols).toBe(k);
      expect(R.rows).toBe(k);
      expect(R.cols).toBe(n);

      // ||A - Q·R||_inf
      const recon = Q.multiply(R).toFloat64Array();
      expect(maxAbsDiff(recon, A.toFloat64Array())).toBeLessThan(1e-10);

      // ||Qᵀ·Q - I||_inf
      const qtq = Q.transpose().multiply(Q).toFloat64Array();
      let orthErr = 0;
      for (let i = 0; i < k; i++) {
        for (let j = 0; j < k; j++) {
          const target = i === j ? 1 : 0;
          const d = Math.abs(qtq[i * k + j]! - target);
          if (d > orthErr) orthErr = d;
        }
      }
      expect(orthErr).toBeLessThan(1e-10);
    }

    // Rank-deficient 256x256 (col 130 duplicates col 10)
    const raw = makeDiagDominant(256, 256, 799).toFloat64Array();
    for (let i = 0; i < 256; i++) raw[i * 256 + 130] = raw[i * 256 + 10]!;
    const rankDef = new DenseMatrix(256, 256, raw);
    const { Q, R } = qr(rankDef);
    expect(Math.abs(R.get(130, 130))).toBeLessThan(1e-12);
    expect(maxAbsDiff(Q.multiply(R).toFloat64Array(), raw)).toBeLessThan(1e-10);
  });

  it('makes 0 WASM multiply calls at n=256 when deterministic mode is on or WASM is disabled', () => {
    const A = makeDiagDominant(256, 256, 801);
    const S = makeSPD(256, 802);

    setDeterministic(true);
    const spyDet = vi.spyOn(wasmBackend, 'multiply');
    lu(A);
    cholesky(S);
    qr(A);
    expect(spyDet).toHaveBeenCalledTimes(0);
    spyDet.mockRestore();
    setDeterministic(false);

    setBackendEnabled('wasm', false);
    const spyOff = vi.spyOn(wasmBackend, 'multiply');
    lu(A);
    cholesky(S);
    qr(A);
    expect(spyOff).toHaveBeenCalledTimes(0);
  });
});
