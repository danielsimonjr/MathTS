import { hasWebGL2 as hasWebGL2Impl } from './detect.js';
import { getWebGL2Backend as getWebGL2BackendImpl } from './backend.js';
import { getGpuBackendPreference as getGpuBackendPreferenceImpl } from './select.js';
import {
  attachMatrix,
  initializeMatrix,
  withWebGL2Fallback,
  chainOnWebGL2,
  chainReduceOnWebGL2,
  fftOnWebGL2,
} from './attach.js';

/**
 * @danielsimonjr/mathts-gpu/webgl — WebGL2 GPGPU backend for MathTS.
 *
 * The GPU tier for browsers without WebGPU. Selection order is WebGPU -> WebGL2 -> CPU
 * (see resolveGpuBackend). All kernels compute in f32.
 *
 * @packageDocumentation
 */

export {
  hasWebGL2,
  detectWebGL2Capabilities,
  resetWebGL2AvailabilityCache,
  type WebGL2Capabilities,
  type WebGL2Canvas,
} from './detect.js';

export {
  WebGL2Context,
  WebGL2ContextLostError,
  WebGL2UnsupportedError,
  type WebGL2ContextOptions,
  type WebGL2ContextStatus,
  type FloatTarget,
  type FloatTextureFormat,
} from './context.js';

export {
  WebGL2Backend,
  getWebGL2Backend,
  disposeWebGL2Backend,
  type WebGL2FftResult,
} from './backend.js';

export {
  WEBGL2_ELEMENTWISE_OPS,
  isWebGL2ElementwiseOp,
  type WebGL2ElementwiseOp,
  type WebGL2ReduceOp,
  type WebGL2BinaryOp,
} from './shaders.js';

export {
  resolveGpuBackend,
  setGpuBackendPreference,
  getGpuBackendPreference,
  availableGpuBackends,
  hasWebGPUAdapter,
  type GpuBackendKind,
  type GpuBackendPreference,
  type ResolveGpuBackendOptions,
} from './select.js';

// Register this module for the matrix/functions GPU dispatchers, which reach the WebGL2 tier
// through this registry instead of a bundler-visible import (that would inline it into their
// bundles and break the functions/evaluate bundle budget).
(globalThis as Record<string, unknown>)['wgl2'] = {
  hasWebGL2: hasWebGL2Impl,
  getWebGL2Backend: getWebGL2BackendImpl,
  getGpuBackendPreference: getGpuBackendPreferenceImpl,
  attachMatrix,
  initializeMatrix,
  withWebGL2Fallback,
  c: chainOnWebGL2,
  r: chainReduceOnWebGL2,
  f: fftOnWebGL2,
};
