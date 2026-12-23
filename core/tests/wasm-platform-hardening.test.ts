import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { tmpdir } from 'node:os';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import {
  allocAsHeader,
  ensureWasmScratch,
  kmeansAssignWasm,
  loadWasmManifest,
  overrideWasmPolicy,
  pairwiseSqDistSelfWasm,
  pairwiseSqDistWasm,
  registerWasmModuleProvider,
  resetElementwiseScratch,
  sha384OfBuffer,
  verifyWasmIntegrity,
} from '../src/internal.js';

describe('WASM integrity manifest path normalization', () => {
  let dir = '';
  const original = new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0xde, 0xad]);
  const tampered = new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0xbe, 0xef]);
  let expectedHash = '';

  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'mathts-wasm-url-'));
    expectedHash = await sha384OfBuffer(original);
    writeFileSync(join(dir, 'mathts-as.wasm'), original);
    writeFileSync(
      join(dir, 'wasm-manifest.json'),
      JSON.stringify({ 'mathts-as.wasm': expectedHash }, null, 2)
    );
  });

  afterAll(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('rejects a tampered buffer even when the WASM URL carries query or fragment parameters', async () => {
    const manifest = { 'mathts-as.wasm': expectedHash };
    await expect(
      verifyWasmIntegrity(tampered, 'https://cdn.example.com/wasm/mathts-as.wasm?v=1.2.3', {
        manifest,
      })
    ).rejects.toThrow(/WASM integrity check failed/);

    await expect(
      verifyWasmIntegrity(tampered, 'https://cdn.example.com/wasm/mathts-as.wasm#cache', {
        manifest,
      })
    ).rejects.toThrow(/WASM integrity check failed/);

    await expect(
      verifyWasmIntegrity(original, 'https://cdn.example.com/wasm/mathts-as.wasm?v=1.2.3#top', {
        manifest,
      })
    ).resolves.toBeUndefined();
  });

  it('loads the sibling manifest when the path contains a query string with slashes', async () => {
    const p = `${join(dir, 'mathts-as.wasm')}?cb=a/b`;
    const manifest = await loadWasmManifest(p);
    expect(manifest).not.toBeNull();
    expect(manifest!['mathts-as.wasm']).toBe(expectedHash);
  });

  it('ignores inherited Object.prototype keys in the manifest lookup', async () => {
    await expect(
      verifyWasmIntegrity(original, '/tmp/toString', {
        manifest: { 'mathts-as.wasm': expectedHash },
        required: true,
      })
    ).rejects.toThrow(/no entry for "toString"/);
  });
});

describe('WASM scratch and header allocation guards', () => {
  it('allocAsHeader rejects negative, non-integer, and overflowing byte lengths', () => {
    const mem = new WebAssembly.Memory({ initial: 1 });
    const mockMod = {
      memory: mem,
      __new: () => 64,
      __pin: (p: number) => p,
    };
    for (const bad of [-8, 1.5, NaN, Infinity, 0x80000000, Number.MAX_SAFE_INTEGER]) {
      expect(() => allocAsHeader(mockMod, bad, 5)).toThrow(RangeError);
    }
  });

  it('ensureWasmScratch rejects negative, non-integer, and overflowing byte requests', () => {
    resetElementwiseScratch();
    const mem = new WebAssembly.Memory({ initial: 1 });
    for (const bad of [-1, 1.5, NaN, Infinity, 0x80000000]) {
      expect(() => ensureWasmScratch(mem, bad)).toThrow(RangeError);
    }
  });
});

describe('WASM distance bridge input validation', () => {
  it('returns null when input buffers are shorter or longer than declared dimensions', () => {
    const mem = new WebAssembly.Memory({ initial: 2 });
    let kernelCalls = 0;
    const unreg = registerWasmModuleProvider(() => ({
      memory: mem,
      pairwise_sq_dist_ptr: () => {
        kernelCalls++;
      },
      pairwise_sq_dist_self_ptr: () => {
        kernelCalls++;
      },
      kmeans_assign_ptr: () => {
        kernelCalls++;
        return 0;
      },
    }));
    const restore = overrideWasmPolicy({
      pairwise_sq_dist_ptr: { min: 1 },
      kmeans_assign_ptr: { min: 1 },
    });
    try {
      expect(pairwiseSqDistWasm(new Float64Array(0), new Float64Array(16), 1, 1, 16)).toBeNull();
      expect(pairwiseSqDistWasm(new Float64Array(16), new Float64Array(8), 1, 1, 16)).toBeNull();
      expect(pairwiseSqDistSelfWasm(new Float64Array(8), 1, 16)).toBeNull();
      expect(kmeansAssignWasm(new Float64Array(0), new Float64Array(4), 1, 1, 4)).toBeNull();
      expect(kmeansAssignWasm(new Float64Array(4), new Float64Array(2), 1, 1, 4)).toBeNull();
      expect(kernelCalls).toBe(0);
    } finally {
      restore();
      unreg();
    }
  });
});
