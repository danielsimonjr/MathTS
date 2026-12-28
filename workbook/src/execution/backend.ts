/**
 * Computation backend selection & diagnostics (§15.2).
 *
 * Supports:
 * - `js`: deterministic f64 CPU execution (default).
 * - `wasm`: attempts to load MathTS AssemblyScript WASM (`mathts-as.wasm`),
 *   falling back cleanly to `js` if unavailable.
 * - `webgpu`: explicit opt-in to f32 WebGPU compute shaders via
 *   `@danielsimonjr/mathts-gpu` (re-exported by `@danielsimonjr/mathts-functions`)
 *   when a WebGPU adapter exists, falling back cleanly to `js` otherwise.
 *
 * Also honors `process.env.MATHTS_BACKEND` when set to a valid preference.
 */

import { getLoadedFunctions, loadFunctionsAsync } from './lazy-functions.js';
import type { BackendDiagnostics, WorkbookBackendPreference } from '../types.js';

export type { BackendDiagnostics, WorkbookBackendPreference };

const VALID_BACKENDS: readonly WorkbookBackendPreference[] = ['js', 'wasm', 'webgpu'];

/** Parse a raw string into a valid {@link WorkbookBackendPreference}, or `undefined`. */
export function parseWorkbookBackendPreference(
  raw: unknown
): WorkbookBackendPreference | undefined {
  if (typeof raw !== 'string') return undefined;
  const normalized = raw.trim().toLowerCase();
  if ((VALID_BACKENDS as readonly string[]).includes(normalized)) {
    return normalized as WorkbookBackendPreference;
  }
  return undefined;
}

function readRawEnvBackend(): string | undefined {
  if (typeof process === 'undefined' || !process.env) return undefined;
  const value = process.env.MATHTS_BACKEND;
  if (value === undefined || value.trim() === '') return undefined;
  return value.trim();
}

/** Return the validated `MATHTS_BACKEND` environment override, if set. */
export function getEnvBackendOverride(): WorkbookBackendPreference | undefined {
  return parseWorkbookBackendPreference(readRawEnvBackend());
}

async function probeWebGpuAdapter(): Promise<boolean> {
  try {
    const nav = (
      globalThis as { navigator?: { gpu?: { requestAdapter?: () => Promise<unknown> } } }
    ).navigator;
    if (!nav?.gpu || typeof nav.gpu.requestAdapter !== 'function') {
      return false;
    }
    const adapter = await nav.gpu.requestAdapter();
    return adapter !== null && adapter !== undefined;
  } catch {
    return false;
  }
}

interface BackendState {
  requested: WorkbookBackendPreference;
  active: WorkbookBackendPreference;
  wasmAvailable: boolean;
  webgpuAvailable: boolean;
  precision: 'f64' | 'f32';
  fallbackReason?: string;
  precisionNotice?: string;
  initialized: boolean;
}

const state: BackendState = {
  requested: 'js',
  active: 'js',
  wasmAvailable: false,
  webgpuAvailable: false,
  precision: 'f64',
  initialized: false,
};

function safeDisableGpu(): void {
  const fns = getLoadedFunctions();
  if (!fns) return;
  try {
    fns.disableGpu();
  } catch {
    // Never throw from backend cleanup.
  }
}

function safeIsWasmLoaded(): boolean {
  const fns = getLoadedFunctions();
  if (!fns) return false;
  try {
    return fns.isWasmLoaded();
  } catch {
    return false;
  }
}

function safeIsGpuEnabled(): boolean {
  const fns = getLoadedFunctions();
  if (!fns) return false;
  try {
    return fns.isGpuEnabled();
  } catch {
    return false;
  }
}

/**
 * Reset internal backend diagnostics state and return to deterministic `js` f64 mode.
 * Primarily useful in tests that toggle `MATHTS_BACKEND` or switch backends.
 */
export function resetBackendState(): void {
  safeDisableGpu();
  state.requested = 'js';
  state.active = 'js';
  state.wasmAvailable = safeIsWasmLoaded();
  state.webgpuAvailable = false;
  state.precision = 'f64';
  state.fallbackReason = undefined;
  state.precisionNotice = undefined;
  state.initialized = false;
}

/**
 * Configure the active MathTS computation backend. Never throws: if `wasm` or
 * `webgpu` is unavailable in the current runtime, cleanly falls back to `'js'`
 * and records a diagnostic `fallbackReason`.
 */
export async function configureBackend(
  preference?: WorkbookBackendPreference
): Promise<BackendDiagnostics> {
  const rawEnv = readRawEnvBackend();
  const envOverride = parseWorkbookBackendPreference(rawEnv);

  let requested: WorkbookBackendPreference;
  let invalidEnvReason: string | undefined;

  if (preference !== undefined) {
    const parsed = parseWorkbookBackendPreference(preference);
    if (parsed) {
      requested = parsed;
    } else {
      requested = 'js';
      invalidEnvReason = `Invalid backend preference "${String(preference)}"; falling back to js (f64)`;
    }
  } else if (envOverride !== undefined) {
    requested = envOverride;
  } else {
    requested = 'js';
    if (rawEnv !== undefined) {
      invalidEnvReason = `Invalid MATHTS_BACKEND="${rawEnv}"; falling back to js (f64)`;
    }
  }

  state.requested = requested;
  state.initialized = true;
  state.precisionNotice = undefined;

  if (requested === 'js') {
    safeDisableGpu();
    state.active = 'js';
    state.wasmAvailable = safeIsWasmLoaded();
    state.precision = 'f64';
    state.fallbackReason = invalidEnvReason;
    return getBackendDiagnostics();
  }

  if (requested === 'wasm') {
    safeDisableGpu();
    const fns = await loadFunctionsAsync();
    let loaded = safeIsWasmLoaded();
    let loadError: string | undefined;
    if (!loaded) {
      try {
        loaded = (await fns.loadWasm()) && safeIsWasmLoaded();
      } catch (error) {
        loaded = false;
        loadError = error instanceof Error ? error.message : String(error);
      }
    }
    state.wasmAvailable = loaded;
    state.precision = 'f64';
    if (loaded) {
      state.active = 'wasm';
      state.fallbackReason = undefined;
    } else {
      state.active = 'js';
      state.fallbackReason = loadError
        ? `AssemblyScript WASM backend unavailable (${loadError}); falling back to js (f64)`
        : 'AssemblyScript WASM backend unavailable; falling back to js (f64)';
    }
    return getBackendDiagnostics();
  }

  // requested === 'webgpu'
  const hasAdapter = await probeWebGpuAdapter();
  state.webgpuAvailable = hasAdapter;
  state.wasmAvailable = safeIsWasmLoaded();

  if (hasAdapter) {
    try {
      const fns = await loadFunctionsAsync();
      fns.enableGpu();
      if (safeIsGpuEnabled()) {
        state.active = 'webgpu';
        state.precision = 'f32';
        state.fallbackReason = undefined;
        state.precisionNotice =
          'WebGPU backend active: opted into f32 compute shader precision above per-kernel thresholds.';
        return getBackendDiagnostics();
      }
    } catch (error) {
      safeDisableGpu();
      state.active = 'js';
      state.precision = 'f64';
      state.fallbackReason = `WebGPU initialization failed (${error instanceof Error ? error.message : String(error)}); falling back to js (f64)`;
      return getBackendDiagnostics();
    }
  }

  safeDisableGpu();
  state.active = 'js';
  state.precision = 'f64';
  state.fallbackReason = 'WebGPU adapter unavailable in this runtime; falling back to js (f64)';
  return getBackendDiagnostics();
}

/**
 * Return a snapshot of the current backend configuration and capabilities.
 */
export function getBackendDiagnostics(): BackendDiagnostics {
  const envOverride = getEnvBackendOverride();
  const requested = state.initialized ? state.requested : (envOverride ?? 'js');
  const diagnostics: BackendDiagnostics = {
    requested,
    active: state.active,
    wasmAvailable: state.wasmAvailable || safeIsWasmLoaded(),
    webgpuAvailable: state.webgpuAvailable,
    precision: state.precision,
  };
  if (envOverride !== undefined) diagnostics.envOverride = envOverride;
  if (state.fallbackReason !== undefined) diagnostics.fallbackReason = state.fallbackReason;
  if (state.precisionNotice !== undefined) diagnostics.precisionNotice = state.precisionNotice;
  return diagnostics;
}
