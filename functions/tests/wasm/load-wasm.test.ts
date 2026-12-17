/**
 * The public opt-in to the AssemblyScript tier: `loadWasm()` / `isWasmLoaded()`.
 *
 * Nothing loads the AS binary on its own, so until `loadWasm()` resolves `true`
 * every function runs its JavaScript path. These tests pin the contract:
 * a missing binary resolves `false`, a binary that fails its SHA-384 manifest
 * check rejects, a failed attempt (before or after compilation) does not stop a
 * later one from succeeding,
 * and once loaded, public functions execute AS kernels where the measured dispatch
 * policy (src/wasm/policy.ts) allows it, and keep their JS path where it does not.
 */

import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadWasm, isWasmLoaded, bitAnd, abs } from '../../src/index.js';
import { wasmLoader } from '../../src/wasm/WasmLoader.js';
import { WASM_BITWISE_THRESHOLD } from '../../src/wasm/bitwise/wasm-bridge.js';
import { AS_WASM_PATH, AS_WASM_MISSING_MESSAGE, countExportCalls } from '../helpers/wasm-spy.js';

/**
 * A valid module that imports `m.f`, which the loader does not provide: it compiles, and
 * instantiate() then throws. Magic and version 1, a type section holding `() -> ()`, and an
 * import section holding `(import "m" "f" (func (type 0)))`.
 */
const UNLINKABLE_WASM = new Uint8Array([
  0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0x01, 0x04, 0x01, 0x60, 0x00, 0x00, 0x02, 0x07,
  0x01, 0x01, 0x6d, 0x01, 0x66, 0x00, 0x00,
]);

it('the AS wasm binary is present (a missing binary fails here, not as a silent skip)', () => {
  expect(AS_WASM_PATH, AS_WASM_MISSING_MESSAGE).not.toBeNull();
});

describe('loadWasm() — opt-in to the AssemblyScript tier', () => {
  beforeEach(() => {
    wasmLoader.reset();
  });

  afterAll(() => {
    wasmLoader.reset();
  });

  it('nothing is loaded until the caller opts in', () => {
    expect(isWasmLoaded()).toBe(false);
  });

  it('resolves false (and loads nothing) when the binary is missing', async () => {
    const missing = join(tmpdir(), 'mathts-no-such-dir', 'mathts-as.wasm');
    await expect(loadWasm(missing)).resolves.toBe(false);
    expect(isWasmLoaded()).toBe(false);
  });

  it('a failed attempt does not stop a later attempt from loading', async () => {
    const missing = join(tmpdir(), 'mathts-no-such-dir', 'mathts-as.wasm');
    await expect(loadWasm(missing)).resolves.toBe(false);
    await expect(loadWasm(AS_WASM_PATH!)).resolves.toBe(true);
    expect(isWasmLoaded()).toBe(true);
  });

  it('a binary that compiles but fails to instantiate does not stop a later attempt', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'mathts-unlinkable-'));
    try {
      const wasm = join(dir, 'mathts-as.wasm');
      writeFileSync(wasm, UNLINKABLE_WASM);
      await expect(loadWasm(wasm)).resolves.toBe(false);
      // The loader used to keep the compiled module, so this instantiated it again
      // instead of reading the binary it was given, and failed the same way forever.
      await expect(loadWasm(AS_WASM_PATH!)).resolves.toBe(true);
      expect(isWasmLoaded()).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('loads the packaged binary by default and is idempotent', async () => {
    await expect(loadWasm()).resolves.toBe(true);
    const first = wasmLoader.getModule();
    await expect(loadWasm()).resolves.toBe(true);
    expect(wasmLoader.getModule()).toBe(first);
  });

  it('rejects a binary whose SHA-384 does not match its manifest', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'mathts-tampered-'));
    try {
      const wasm = join(dir, 'mathts-as.wasm');
      copyFileSync(AS_WASM_PATH!, wasm);
      writeFileSync(
        join(dir, 'wasm-manifest.json'),
        JSON.stringify({ 'mathts-as.wasm': 'sha384-' + 'A'.repeat(64) })
      );
      await expect(loadWasm(wasm)).rejects.toThrow(/integrity check failed/);
      expect(isWasmLoaded()).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('after loading, a public function executes its AS kernel (one the policy allows)', async () => {
    await expect(loadWasm()).resolves.toBe(true);
    const n = 4096;
    const xs = Float64Array.from({ length: n }, (_, i) => (i % 2 ? -1 : 1) * i * 0.25);
    const { result, counts } = countExportCalls(['array_abs_ptr'], () => abs(xs));
    const out = (await result) as Float64Array;
    expect(counts.array_abs_ptr).toBeGreaterThan(0);
    for (let i = 0; i < n; i += 97) expect(out[i]).toBe(Math.abs(xs[i]));
  });

  it('after loading, a kernel the policy keeps off is not called', async () => {
    await expect(loadWasm()).resolves.toBe(true);
    const n = WASM_BITWISE_THRESHOLD + 1;
    const a = new Int32Array(n).map((_, i) => i * 7);
    const b = new Int32Array(n).map((_, i) => i * 3);
    const { result, counts } = countExportCalls(['bitAnd_i32_array'], () => bitAnd(a, b));
    const out = (await result) as Int32Array;
    expect(counts.bitAnd_i32_array).toBe(0); // measured 3.0-3.3x slower on WASM
    for (let i = 0; i < n; i += 997) expect(out[i]).toBe(a[i] & b[i]);
  });
});
