/**
 * Default backend registrations.
 *
 * This module is imported for side effects from both `./index.ts` and
 * `./BackendManager.ts`. Putting the registrations here ensures they run
 * regardless of which module the consumer imports first, and avoids a
 * back-edge from BackendManager → index → BackendManager.
 *
 * Backends declared here are *registered* but not *initialized*: the WASM
 * artifacts only load when `BackendManager.initialize()` (or a direct
 * `.initialize()` call on the backend) runs. Importing this module is
 * therefore cheap and safe in environments without WebAssembly (the
 * `isAvailable()` check on each backend is the gate).
 *
 * @packageDocumentation
 */

import { isDeterministic } from '@danielsimonjr/mathts-core';
import { denseContiguousData, isDenseMatrix } from '../types/DenseMatrix.js';
import {
  registerDenseMultiplyHook,
  registerDenseMultiplyReadyHook,
} from '../types/dense/multiply-hook.js';
import { backendRegistry } from './Backend.js';
import { getConfig } from './config.js';
import { jsBackend } from './JSBackend.js';
import { wasmBackend } from './wasm/WASMBackend.js';

backendRegistry.register(jsBackend);
// WASMBackend loads the AssemblyScript binary directly.
backendRegistry.register(wasmBackend);

registerDenseMultiplyReadyHook(() => {
  const { wasm } = getConfig().backends;
  if (!wasm.enabled || wasm.preference === 'disable' || isDeterministic()) return false;
  const backend = backendRegistry.get('wasm');
  return Boolean(backend?.isReady());
});

registerDenseMultiplyHook((a, b, flops) => {
  if (flops <= 0) return null;
  const { wasm } = getConfig().backends;
  const threshold = wasm.operationThresholds?.multiply ?? wasm.threshold;
  if (flops < threshold) return null;
  if (!wasm.enabled || wasm.preference === 'disable' || isDeterministic()) return null;
  const backend = backendRegistry.get('wasm');
  if (!backend?.isReady()) return null;
  if (!isDenseMatrix(a) || !isDenseMatrix(b)) return null;
  return denseContiguousData(backend.multiply(a, b));
});
