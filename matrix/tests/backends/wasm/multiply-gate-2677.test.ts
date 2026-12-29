/**
 * Regression tests for #2677 item 1: a direct `wasmBackend.multiply` uses the same
 * multiply gate as `BackendManager.multiply` — flops = rows(A)·cols(A)·cols(B) against
 * `backends.wasm.operationThresholds.multiply` (13,824 by default) — instead of its own
 * `minElements` (100) gate on rows(A)·cols(A) + rows(B)·cols(B).
 *
 * Each case counts calls to the AS kernel `matrix_multiply_simd_ptr`, so a silent JS
 * fallback cannot pass as WASM. The presence test fails when the AS binary is missing.
 */

import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DenseMatrix } from '../../../src/types/DenseMatrix.js';
import { jsBackend } from '../../../src/backends/JSBackend.js';
import { createWASMBackend, type WASMBackend } from '../../../src/backends/wasm/WASMBackend.js';
import { backendManager } from '../../../src/backends/BackendManager.js';
import { DEFAULT_CONFIG, getConfig, resetConfig, setConfig } from '../../../src/backends/config.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const asWasmPath = path.resolve(here, '../../../dist/wasm/mathts-as.wasm');
const asAvailable = fs.existsSync(asWasmPath);

function rand(rows: number, cols: number): DenseMatrix {
  const data = Float64Array.from({ length: rows * cols }, (_, i) => Math.sin(i * 0.7) * 3);
  return new DenseMatrix(rows, cols, data);
}

async function kernelCalls(backend: WASMBackend, body: () => void): Promise<number> {
  const real = backend['wasmModule'] as Record<string, unknown> | null;
  expect(real, 'AS module loaded (otherwise the count is vacuous)').not.toBeNull();
  let calls = 0;
  const clone: Record<string, unknown> = {};
  for (const key of Object.getOwnPropertyNames(real)) {
    const value = Reflect.get(real!, key);
    if (key === 'matrix_multiply_simd_ptr' && typeof value === 'function') {
      const fn = value as (...args: unknown[]) => unknown;
      clone[key] = (...args: unknown[]) => {
        calls++;
        return fn(...args);
      };
    } else {
      clone[key] = value;
    }
  }
  Object.assign(backend, { wasmModule: clone });
  try {
    body();
  } finally {
    Object.assign(backend, { wasmModule: real });
  }
  return calls;
}

describe('#2677 one WASM multiply gate', () => {
  let wasm: WASMBackend;

  beforeAll(async () => {
    wasm = createWASMBackend({ wasmPath: asAvailable ? asWasmPath : '' });
    if (asAvailable) await wasm.initialize();
    await backendManager.initialize();
  });

  afterEach(() => resetConfig());

  it('the AS wasm binary is present (a missing binary fails here, not as a silent skip)', () => {
    expect(asAvailable, `AS wasm binary not found at ${asWasmPath}`).toBe(true);
  });

  it('the default multiply threshold is 13,824 flops', () => {
    expect(DEFAULT_CONFIG.backends.wasm.operationThresholds?.multiply).toBe(13_824);
  });

  it.skipIf(!asAvailable)(
    'direct multiply of 8x8 (512 flops, 128 elements) stays on JS',
    async () => {
      const a = rand(8, 8);
      const b = rand(8, 8);
      let result!: DenseMatrix;
      expect(await kernelCalls(wasm, () => (result = wasm.multiply(a, b)))).toBe(0);
      expect(result.toArray()).toEqual(jsBackend.multiply(a, b).toArray());
    }
  );

  it.skipIf(!asAvailable)('direct multiply of 23x23 (12,167 flops) stays on JS', async () => {
    const a = rand(23, 23);
    const b = rand(23, 23);
    expect(await kernelCalls(wasm, () => wasm.multiply(a, b))).toBe(0);
  });

  it.skipIf(!asAvailable)('falls back before a packed product exceeds one AS object', () => {
    // Small operands, but the result alone would require 1 GiB. Intercept JS
    // dispatch so this check never has to materialize the result.
    const a = rand(8192, 1);
    const b = rand(1, 16384);
    const marker = rand(1, 1);
    const fallback = vi.spyOn(jsBackend, 'multiply').mockReturnValue(marker);
    try {
      expect(wasm.multiply(a, b)).toBe(marker);
    } finally {
      fallback.mockRestore();
    }
  });

  it.skipIf(!asAvailable)(
    'direct multiply of 24x24 (13,824 flops) uses the WASM kernel',
    async () => {
      const a = rand(24, 24);
      const b = rand(24, 24);
      let result!: DenseMatrix;
      expect(await kernelCalls(wasm, () => (result = wasm.multiply(a, b)))).toBe(1);
      const js = jsBackend.multiply(a, b).toArray();
      result
        .toArray()
        .forEach((row, i) => row.forEach((v, j) => expect(v).toBeCloseTo(js[i]![j]!, 9)));
    }
  );

  it.skipIf(!asAvailable)(
    'direct multiply counts flops, not elements, for rectangular inputs',
    async () => {
      // 64x4 · 4x64 = 16,384 flops (544 elements): WASM. 4x64 · 64x4 = 1,024 flops (544 elements): JS.
      expect(await kernelCalls(wasm, () => wasm.multiply(rand(64, 4), rand(4, 64)))).toBe(1);
      expect(await kernelCalls(wasm, () => wasm.multiply(rand(4, 64), rand(64, 4)))).toBe(0);
    }
  );

  it.skipIf(!asAvailable)('minElements no longer moves the direct multiply gate', async () => {
    const forced = createWASMBackend({ wasmPath: asWasmPath, minElements: 0 });
    await forced.initialize();
    expect(await kernelCalls(forced, () => forced.multiply(rand(8, 8), rand(8, 8)))).toBe(0);
  });

  it.skipIf(!asAvailable)('direct multiply follows a configured multiply threshold', async () => {
    setConfig({
      backends: {
        ...getConfig().backends,
        wasm: {
          ...getConfig().backends.wasm,
          operationThresholds: { ...getConfig().backends.wasm.operationThresholds, multiply: 512 },
        },
      },
    });
    expect(await kernelCalls(wasm, () => wasm.multiply(rand(8, 8), rand(8, 8)))).toBe(1);
  });
});
