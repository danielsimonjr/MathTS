/**
 * Regression tests for #2677 item 2: `BackendManager.selectBackend` returns JS until the
 * WASM module is loaded. Before the fix it returned the registered WASM backend even
 * when no module was loaded, and the call ran JS inside the WASM backend.
 *
 * This file runs in its own isolated process (`bun test --isolate`), so the global
 * WASM backend starts unloaded.
 */

import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createBackendManager } from '../../src/backends/BackendManager.js';
import { backendRegistry } from '../../src/backends/Backend.js';
import { wasmBackend } from '../../src/backends/wasm/WASMBackend.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const asAvailable = fs.existsSync(path.resolve(here, '../../../matrix/dist/wasm/mathts-as.wasm'));

describe('#2677 backend selection before initialize', () => {
  it('the AS wasm binary is present', () => {
    expect(asAvailable).toBe(true);
  });

  it('selects JS for a large multiply while the WASM module is not loaded', () => {
    const mgr = createBackendManager();
    expect(backendRegistry.has('wasm')).toBe(true);
    expect(wasmBackend.isReady()).toBe(false);
    expect(mgr.selectBackend(30 * 30 * 30, 'multiply').type).toBe('js');
    expect(mgr.selectBackend(10_000_000).type).toBe('js');
    expect(mgr.getActiveBackend(30 * 30 * 30, 'multiply')).toBe('js');
    mgr.destroy();
  });

  it('selects JS for a preferred WASM backend while the module is not loaded', () => {
    const mgr = createBackendManager();
    mgr.forceBackend('wasm');
    expect(wasmBackend.isReady()).toBe(false);
    expect(mgr.selectBackend(1).type).toBe('js');
    mgr.destroy();
  });

  it('reports readiness per backend', () => {
    expect(backendRegistry.get('js')!.isReady()).toBe(true);
    expect(wasmBackend.isReady()).toBe(false);
  });

  it.skipIf(!asAvailable)(
    'selects WASM for a large multiply once the module is loaded',
    async () => {
      const mgr = createBackendManager();
      await mgr.initialize();
      expect(wasmBackend.isReady()).toBe(true);
      expect(mgr.selectBackend(30 * 30 * 30, 'multiply').type).toBe('wasm');
      mgr.forceBackend('wasm');
      expect(mgr.selectBackend(1).type).toBe('wasm');
      mgr.destroy();
    }
  );
});
