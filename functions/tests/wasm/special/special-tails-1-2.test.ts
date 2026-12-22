/**
 * Routing and TS-vs-WASM equivalence tests for Wave 1.2 (#1803):
 * `chebyshevT` (`chebyshev_t_ptr`) and `legendreP` (`legendre_p_ptr`)
 * pointer-ABI array drivers dispatch to WASM at n >= 1024 after `loadWasm()`,
 * stay JS below 1024, when WASM is unloaded, in deterministic mode, and for
 * degree < 2, and agree with the JS path including NaN / ±Inf / -0 / overflow.
 */

import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import { setDeterministic } from '@danielsimonjr/mathts-core';
import { chebyshevT, legendreP } from '../../../src/typed/special/orthogonal-polynomials.js';
import { wasmLoader } from '../../../src/wasm/WasmLoader.js';
import { overrideWasmPolicy, wasmDispatchPolicy } from '../../../src/wasm/policy.js';

function makeInputs(n: number): Float64Array {
  const xs = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    xs[i] = -0.99 + (1.98 * i) / Math.max(1, n - 1);
  }
  if (n >= 8) {
    xs[0] = NaN;
    xs[1] = Infinity;
    xs[2] = -Infinity;
    xs[3] = -0;
    xs[4] = 0;
    xs[5] = 1.5;
    xs[6] = -1.5;
    xs[7] = 1e100;
  }
  return xs;
}

function expectEquivalent(actual: Float64Array, expected: Float64Array): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < actual.length; i++) {
    const a = actual[i]!;
    const e = expected[i]!;
    if (Number.isNaN(e)) {
      expect(Number.isNaN(a)).toBe(true);
    } else if (!Number.isFinite(e)) {
      expect(a).toBe(e);
    } else {
      const tol = 1e-12 * Math.max(1, Math.abs(e));
      expect(Math.abs(a - e)).toBeLessThanOrEqual(tol);
    }
  }
}

function expectF64(val: unknown): Float64Array {
  expect(val).toBeInstanceOf(Float64Array);
  if (!(val instanceof Float64Array)) {
    throw new Error('Expected Float64Array result');
  }
  return val;
}

afterEach(() => {
  vi.restoreAllMocks();
  setDeterministic(false);
});

describe('Wave 1.2 orthogonal polynomial WASM policy and routing', () => {
  it('registers policy bands only for measured winners (chebyshevT, legendreP)', () => {
    const policy = wasmDispatchPolicy();
    expect(policy['chebyshev_t_ptr']).toEqual({ min: 1024 });
    expect(policy['legendre_p_ptr']).toEqual({ min: 1024 });
    // Non-winning candidates stay absent from the default policy.
    expect(policy['hermite_h_ptr']).toBeUndefined();
    expect(policy['laguerre_l_ptr']).toBeUndefined();
    expect(policy['erfi_ptr']).toBeUndefined();
    expect(policy['exp_integral_ei_ptr']).toBeUndefined();
    expect(policy['log_integral_ptr']).toBeUndefined();
  });

  it('stays on JS when WASM is not loaded', () => {
    wasmLoader.reset();
    const xs = makeInputs(1024);
    const tRes = expectF64(chebyshevT(10, xs));
    const pRes = expectF64(legendreP(10, xs));
    expect(tRes.length).toBe(1024);
    expect(pRes.length).toBe(1024);
    expect(Number.isNaN(tRes[0])).toBe(true);
    expect(Number.isNaN(pRes[0])).toBe(true);
  });

  describe('with WASM loaded', () => {
    beforeAll(async () => {
      await wasmLoader.load();
    });

    it('calls chebyshev_t_ptr and legendre_p_ptr at n=1024 and matches JS across degrees and edge cases', () => {
      const wasm = wasmLoader.getModule();
      if (!wasm) throw new Error('WASM module not loaded');
      expect(typeof wasm.chebyshev_t_ptr).toBe('function');
      expect(typeof wasm.legendre_p_ptr).toBe('function');

      const chebSpy = vi.spyOn(wasm, 'chebyshev_t_ptr');
      const legSpy = vi.spyOn(wasm, 'legendre_p_ptr');

      const xsSmall = makeInputs(1023);
      chebyshevT(10, xsSmall);
      legendreP(10, xsSmall);
      expect(chebSpy).toHaveBeenCalledTimes(0);
      expect(legSpy).toHaveBeenCalledTimes(0);

      const xs = makeInputs(1024);
      for (const deg of [2, 5, 10, 25]) {
        const restore = overrideWasmPolicy({
          chebyshev_t_ptr: null,
          legendre_p_ptr: null,
        });
        const tJs = expectF64(chebyshevT(deg, xs));
        const pJs = expectF64(legendreP(deg, xs));
        restore();

        chebSpy.mockClear();
        legSpy.mockClear();
        const tWasm = expectF64(chebyshevT(deg, xs));
        const pWasm = expectF64(legendreP(deg, xs));

        expect(chebSpy).toHaveBeenCalledTimes(1);
        expect(legSpy).toHaveBeenCalledTimes(1);
        expectEquivalent(tWasm, tJs);
        expectEquivalent(pWasm, pJs);
      }
    });

    it('keeps degree < 2, negative/non-finite degrees, and deterministic mode on JS', () => {
      const wasm = wasmLoader.getModule();
      if (!wasm) throw new Error('WASM module not loaded');
      const chebSpy = vi.spyOn(wasm, 'chebyshev_t_ptr');
      const legSpy = vi.spyOn(wasm, 'legendre_p_ptr');
      const xs = makeInputs(1024);

      for (const deg of [-1, 0, 1, NaN, Infinity]) {
        chebyshevT(deg, xs);
        legendreP(deg, xs);
      }
      expect(chebSpy).toHaveBeenCalledTimes(0);
      expect(legSpy).toHaveBeenCalledTimes(0);

      setDeterministic(true);
      chebyshevT(10, xs);
      legendreP(10, xs);
      expect(chebSpy).toHaveBeenCalledTimes(0);
      expect(legSpy).toHaveBeenCalledTimes(0);
    });
  });
});
