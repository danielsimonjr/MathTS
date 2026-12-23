import { describe, it, expect } from 'vitest';
import { interpnLinearWasm } from '../../../src/wasm/interpolation/interpn-wasm.js';
import {
  chirpZTransformDispatch,
  chirpZTransformJS,
  welchPSDDispatch,
  welchPSDJS,
} from '../../../src/wasm/signal/wasm-bridge.js';
import { WASMBackend } from '@danielsimonjr/mathts-matrix';
import {
  overrideWasmPolicy,
  registerWasmModuleProvider,
} from '@danielsimonjr/mathts-core/internal';

describe('interpnLinearWasm stride and grid validation', () => {
  it('returns null when strides or grid lengths would read outside flat values', async () => {
    const wb = new WASMBackend();
    await wb.initialize();
    const unreg = registerWasmModuleProvider(
      () => Reflect.get(wb, 'wasmModule') as Record<string, unknown> | null
    );
    const restore = overrideWasmPolicy({ interpn_linear_ptr: { min: 1 } });
    try {
      // Negative stride would index before valsPtr into gridsPtr
      expect(
        interpnLinearWasm([[1337, 2000]], [-2], new Float64Array([10, 20]), [[2000]])
      ).toBeNull();

      // Stride exceeding flat.length
      expect(interpnLinearWasm([[0, 1]], [100], new Float64Array([10, 20]), [[0.5]])).toBeNull();

      // Degenerate 1-element grid axis
      expect(interpnLinearWasm([[0]], [1], new Float64Array([10]), [[0]])).toBeNull();

      // Strides length mismatch
      expect(
        interpnLinearWasm(
          [
            [0, 1],
            [0, 1],
          ],
          [1],
          new Float64Array([1, 2, 3, 4]),
          [[0.5, 0.5]]
        )
      ).toBeNull();
    } finally {
      restore();
      unreg();
    }
  });
});

describe('signal WASM bridge input bounds', () => {
  it('chirpZTransformJS and chirpZTransformDispatch reject invalid or oversized output sizes promptly', () => {
    const t0 = performance.now();
    expect(() => chirpZTransformJS(new Float64Array([1]), 1073741825, 1, 0, 1, 0)).toThrow(
      RangeError
    );
    expect(() => chirpZTransformDispatch(new Float64Array([1]), 1073741825, 1, 0, 1, 0)).toThrow(
      RangeError
    );
    expect(() => chirpZTransformJS(new Float64Array([1]), -1, 1, 0, 1, 0)).toThrow(RangeError);
    expect(() => chirpZTransformJS(new Float64Array([1]), 1.5, 1, 0, 1, 0)).toThrow(RangeError);
    expect(performance.now() - t0).toBeLessThan(2000);
  });

  it('welchPSDJS and welchPSDDispatch reject negative or non-integer overlap safely', () => {
    const sig = new Float64Array(64).fill(1);
    expect(welchPSDJS(sig, 8, -1, 0).length).toBe(0);
    expect(welchPSDJS(sig, 8, -2147483646, 0).length).toBe(0);
    expect(welchPSDDispatch(sig, 8, -1, 'hann').length).toBe(0);
    expect(welchPSDJS(sig, 8.5, 0, 0).length).toBe(0);
  });
});
