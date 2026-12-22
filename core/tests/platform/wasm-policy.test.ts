import { describe, it, expect, afterEach } from 'vitest';
import { isDeterministic, setDeterministic } from '@danielsimonjr/mathts-core';
import {
  DETERMINISTIC_WASM,
  overrideWasmPolicy,
  wasmDispatchPolicy,
  wasmPolicyAllows,
  type WasmBand,
} from '../../src/platform/wasm-policy.js';

afterEach(() => {
  setDeterministic(false);
});

describe('wasm-policy in core/platform', () => {
  it('exposes the measured policy bands unchanged', () => {
    const policy = wasmDispatchPolicy();
    expect(Object.keys(policy).sort()).toEqual([
      'array_abs_ptr',
      'array_atanh_ptr',
      'array_cos_ptr',
      'array_log10_ptr',
      'array_log1p_ptr',
      'array_log_ptr',
      'array_sec_ptr',
      'array_sin_ptr',
      'cheb_fit_f64',
      'chebyshev_t_ptr',
      'csr_eigenvector_centrality_ptr',
      'csr_matvec_ptr',
      'csr_pagerank_ptr',
      'fused_chain',
      'interpn_linear_ptr',
      'kmeans_assign_ptr',
      'legendre_fit_f64',
      'legendre_p_ptr',
      'lgamma_f64',
      'pairwise_sq_dist_ptr',
      'poly_fit_f64',
      'sort_f64',
    ]);
    expect(policy.chebyshev_t_ptr).toEqual({ min: 1024 });
    expect(policy.legendre_p_ptr).toEqual({ min: 1024 });
    expect(policy.array_sin_ptr).toEqual({ min: 16384, max: 65536 });
    expect(policy.array_log1p_ptr).toEqual({ min: 1024, max: 16384 });
    expect(policy.array_sec_ptr).toEqual({ min: 16384, max: 1048576 });
    expect(policy.lgamma_f64).toEqual({ min: 131072 });
    expect(policy.sort_f64).toEqual({ min: 1048576 });
    expect(policy.kmeans_assign_ptr).toEqual({ min: 262144 });
    expect(policy.pairwise_sq_dist_ptr).toEqual({ min: 4194304 });
    expect(policy.csr_matvec_ptr).toEqual({ min: 10000 });
    expect(policy.csr_pagerank_ptr).toEqual({ min: 32768 });
    expect(policy.csr_eigenvector_centrality_ptr).toEqual({ min: 32768 });
    expect(policy.interpn_linear_ptr).toEqual({ min: 131072 });
  });

  it('enforces half-open [min, max) bounds and rejects unlisted kernels', () => {
    expect(wasmPolicyAllows('array_sin_ptr', 16383)).toBe(false);
    expect(wasmPolicyAllows('array_sin_ptr', 16384)).toBe(true);
    expect(wasmPolicyAllows('array_sin_ptr', 65535)).toBe(true);
    expect(wasmPolicyAllows('array_sin_ptr', 65536)).toBe(false);

    expect(wasmPolicyAllows('array_abs_ptr', 1023)).toBe(false);
    expect(wasmPolicyAllows('array_abs_ptr', 1024)).toBe(true);
    expect(wasmPolicyAllows('array_abs_ptr', 1e7)).toBe(true);

    expect(wasmPolicyAllows('array_exp_ptr', 1e6)).toBe(false);
    expect(wasmPolicyAllows('welch_psd_f64', 1e6)).toBe(false);
    expect(wasmPolicyAllows('unknown_kernel', 1e6)).toBe(false);
  });

  it('supports nested overrides, null disables, and wildcard fallback with LIFO restore', () => {
    const band: WasmBand = { min: 10, max: 100 };
    const restoreOuter = overrideWasmPolicy({
      array_exp_ptr: band,
      array_abs_ptr: null,
    });
    try {
      expect(wasmPolicyAllows('array_exp_ptr', 9)).toBe(false);
      expect(wasmPolicyAllows('array_exp_ptr', 10)).toBe(true);
      expect(wasmPolicyAllows('array_exp_ptr', 100)).toBe(false);
      expect(wasmPolicyAllows('array_abs_ptr', 1e6)).toBe(false);

      const restoreInner = overrideWasmPolicy({ '*': { min: 0 } });
      try {
        expect(wasmPolicyAllows('poly_mul_f64', 1)).toBe(true);
        // Own entry wins over wildcard '*'.
        expect(wasmPolicyAllows('array_abs_ptr', 1e6)).toBe(false);
        expect(wasmPolicyAllows('array_exp_ptr', 100)).toBe(false);
      } finally {
        restoreInner();
      }

      expect(wasmPolicyAllows('poly_mul_f64', 1)).toBe(false);
      expect(wasmPolicyAllows('array_exp_ptr', 10)).toBe(true);
    } finally {
      restoreOuter();
    }

    expect(wasmPolicyAllows('array_exp_ptr', 10)).toBe(false);
    expect(wasmPolicyAllows('array_abs_ptr', 1e6)).toBe(true);
  });

  it('respects core deterministic mode even when overrides allow all kernels', () => {
    expect([...DETERMINISTIC_WASM]).toEqual(['array_abs_ptr']);
    expect(isDeterministic()).toBe(false);

    setDeterministic(true);
    const restore = overrideWasmPolicy({ '*': { min: 0 } });
    try {
      expect(isDeterministic()).toBe(true);
      for (const kernel of Object.keys(wasmDispatchPolicy())) {
        expect(wasmPolicyAllows(kernel, 1 << 20), kernel).toBe(DETERMINISTIC_WASM.has(kernel));
      }
      expect(wasmPolicyAllows('array_abs_ptr', 1024)).toBe(true);
      expect(wasmPolicyAllows('array_abs_ptr', 1023)).toBe(true); // overridden min: 0 still applies to abs
      expect(wasmPolicyAllows('fused_chain', 1 << 20)).toBe(false);
      expect(wasmPolicyAllows('array_sin_ptr', 32768)).toBe(false);
    } finally {
      restore();
      setDeterministic(false);
    }

    expect(wasmPolicyAllows('array_sin_ptr', 32768)).toBe(true);
  });
});
