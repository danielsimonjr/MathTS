/**
 * GPU backend selection: WebGPU -> WebGL2 -> CPU, with explicit preference.
 */

import { hasWebGL2 } from './detect.js';

/** A GPU tier, or the CPU fallback. */
export type GpuBackendKind = 'webgpu' | 'webgl2' | 'cpu';

/** 'auto' walks the fallback chain; a named tier is used only if it is available. */
export type GpuBackendPreference = 'auto' | GpuBackendKind;

let preference: GpuBackendPreference = 'auto';

/**
 * Set the process-wide GPU tier preference consulted by MathTS GPU dispatchers
 * (matrix GPUBackend, functions element-wise/FFT dispatch) when a call does not
 * pass its own preference. 'auto' walks WebGPU -> WebGL2 -> CPU.
 */
export function setGpuBackendPreference(prefer: GpuBackendPreference): void {
  if (prefer !== 'auto' && prefer !== 'webgpu' && prefer !== 'webgl2' && prefer !== 'cpu') {
    throw new TypeError("setGpuBackendPreference: expected 'auto', 'webgpu', 'webgl2' or 'cpu'");
  }
  preference = prefer;
}

/** The process-wide GPU tier preference (default 'auto'). */
export function getGpuBackendPreference(): GpuBackendPreference {
  return preference;
}

/** Options for {@link resolveGpuBackend}. */
export interface ResolveGpuBackendOptions {
  /** Which tier to use. Default 'auto'. */
  prefer?: GpuBackendPreference;
  /**
   * Probe for a real WebGPU adapter (async) instead of trusting the API surface.
   * Default true. When false, 'webgpu' is reported if navigator.gpu exists and no
   * earlier probe found it missing.
   */
  probeAdapter?: boolean;
}

// WebGPU probing is repeated here rather than imported from '../detect.js': a shared module
// would make tsdown split the WebGPU entry into an extra chunk and change its published layout.
function hasWebGPUSurfaceLocal(): boolean {
  return typeof navigator !== 'undefined' && 'gpu' in navigator;
}

/** Whether a usable WebGPU adapter exists. Never throws. */
export async function hasWebGPUAdapter(): Promise<boolean> {
  if (!hasWebGPUSurfaceLocal()) return false;
  try {
    return (await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })) !== null;
  } catch {
    return false;
  }
}

/**
 * Choose the GPU tier.
 *
 * - 'auto': WebGPU when an adapter exists, else WebGL2 with float render targets, else CPU.
 * - 'webgpu' / 'webgl2': that tier if available, else CPU (never a different GPU tier).
 * - 'cpu': always CPU.
 */
export async function resolveGpuBackend(
  options: ResolveGpuBackendOptions = {}
): Promise<GpuBackendKind> {
  const prefer = options.prefer ?? preference;
  if (prefer === 'cpu') return 'cpu';
  const probe = options.probeAdapter ?? true;
  if (prefer === 'webgl2') return hasWebGL2() ? 'webgl2' : 'cpu';
  // Without an adapter probe, the API surface is the best synchronous signal.
  const webgpu = probe ? await hasWebGPUAdapter() : hasWebGPUSurfaceLocal();
  if (webgpu) return 'webgpu';
  if (prefer === 'webgpu') return 'cpu';
  return hasWebGL2() ? 'webgl2' : 'cpu';
}

/** Tiers available in this environment, in fallback order. */
export async function availableGpuBackends(): Promise<GpuBackendKind[]> {
  const out: GpuBackendKind[] = [];
  if (await hasWebGPUAdapter()) out.push('webgpu');
  if (hasWebGL2()) out.push('webgl2');
  out.push('cpu');
  return out;
}
