/**
 * Hooks the WebGL2 tier exposes to matrix and functions GPU dispatch through the global
 * registry (globalThis.wgl2). Keeping the routing code here, in the lazily
 * loaded subpath, keeps the consumer bundles (functions/evaluate) within their budgets.
 */

import { hasWebGL2 } from './detect.js';
import { getWebGL2Backend, type WebGL2Backend } from './backend.js';
import { getGpuBackendPreference, type GpuBackendPreference } from './select.js';

/** Per-call tier preference accepted by the functions GPU dispatchers. */
export interface GpuBackendChoice {
  backend?: GpuBackendPreference;
}

/** The subset of matrix's GPUBackend the WebGL2 tier drives. */
interface MatrixHost {
  _status: string;
  /** matrix's WebGPU-only initialization (runtime-accessible private method). */
  _initializeOnce(options: { backend?: GpuBackendPreference }): Promise<boolean>;
  _lastError: Error | null;
  add(a: Float32Array, b: Float32Array, rows: number, cols: number): Promise<Float32Array>;
  matmul(a: Float32Array, b: Float32Array, M: number, K: number, N: number): Promise<Float32Array>;
  transpose(a: Float32Array, rows: number, cols: number): Promise<Float32Array>;
  scale(a: Float32Array, scalar: number): Promise<Float32Array>;
}

function readyBackend(): WebGL2Backend | null {
  if (!hasWebGL2()) return null;
  const backend = getWebGL2Backend();
  return backend && backend.isReady ? backend : null;
}

/**
 * Bind a ready WebGL2 backend to a matrix GPUBackend: its four ops route to WebGL2, it
 * reports kind 'webgl2', and isReady follows the WebGL2 context (context loss included).
 * Returns false when WebGL2 with float render targets is unavailable.
 */
export function attachMatrix(host: MatrixHost): boolean {
  const backend = readyBackend();
  if (!backend) return false;
  host.add = async (a, b, rows, cols) => backend.add(a, b, rows, cols);
  host.matmul = async (a, b, M, K, N) => backend.matmul(a, b, M, K, N);
  host.transpose = async (a, rows, cols) => backend.transpose(a, rows, cols);
  host.scale = async (a, scalar) => backend.scale(a, scalar);
  Object.defineProperty(host, 'isReady', {
    configurable: true,
    get: () => host._status === 'ready' && backend.isReady,
  });
  // Shadow the prototype `kind` (which reports 'webgpu') while this host runs on WebGL2.
  Object.defineProperty(host, 'kind', {
    configurable: true,
    get: () => (host._status === 'ready' && backend.isReady ? 'webgl2' : null),
  });
  host._status = 'ready';
  host._lastError = null;
  return true;
}

function functionsBackend(choice?: GpuBackendChoice): WebGL2Backend | null {
  const prefer = choice?.backend ?? getGpuBackendPreference();
  if (prefer === 'webgpu' || prefer === 'cpu') return null;
  return readyBackend();
}

/**
 * Wrap a functions GPU dispatcher: WebGPU first unless the preference names another tier,
 * then WebGL2, then null (the caller's CPU fallback). Never throws.
 */
export function withWebGL2Fallback<A extends unknown[], R>(
  webgpu: (...args: A) => Promise<R | null>,
  webgl2: (backend: WebGL2Backend, ...args: A) => R | null
): (...args: A) => Promise<R | null> {
  return async (...args: A) => {
    // Every functions dispatcher takes its options object last.
    const choice = args[args.length - 1] as GpuBackendChoice | undefined;
    const prefer = choice?.backend ?? getGpuBackendPreference();
    if (prefer !== 'webgl2' && prefer !== 'cpu') {
      const out = await webgpu(...args);
      if (out !== null) return out;
    }
    try {
      const backend = functionsBackend(choice);
      return backend ? webgl2(backend, ...args) : null;
    } catch {
      return null;
    }
  };
}

/** Fused element-wise chain on the WebGL2 backend, or null when declined. */
export function chainOnWebGL2(
  backend: WebGL2Backend,
  ops: readonly string[],
  xs: Float64Array | Float32Array
): Float32Array | null {
  return backend.elementwiseChain(ops, xs);
}

/** Fused element-wise chain plus reduction on the WebGL2 backend, or null when declined. */
export function chainReduceOnWebGL2(
  backend: WebGL2Backend,
  ops: readonly string[],
  xs: Float64Array | Float32Array,
  reduce: 'sum' | 'max' | 'min'
): number | null {
  return backend.elementwiseChainReduce(ops, xs, reduce);
}

/** Stockham FFT on the WebGL2 backend, widened to f64 like the WebGPU result, or null when declined. */
export function fftOnWebGL2(
  backend: WebGL2Backend,
  real: Float64Array,
  imag: Float64Array,
  inverse: boolean
): { real: Float64Array; imag: Float64Array } | null {
  if (real.length > backend.context.maxTextureSize ** 2) return null;
  const out = backend.fft(real, imag, inverse);
  return out ? { real: new Float64Array(out.real), imag: new Float64Array(out.imag) } : null;
}

function decline(host: MatrixHost): false {
  host._status = 'unsupported';
  host._lastError = null;
  return false;
}

/**
 * Initialize a matrix GPUBackend through the tier chain. A named tier never switches to
 * another GPU tier and 'cpu' declines every GPU tier; 'auto' tries WebGPU, then WebGL2.
 * WebGL2 is tried only where WebGPU is unsupported, never after a WebGPU error.
 */
export async function initializeMatrix(
  host: MatrixHost,
  options: { backend?: GpuBackendPreference }
): Promise<boolean> {
  // Start from the prototype isReady and no tier, undoing an earlier WebGL2 attach.
  if (Object.hasOwn(host, 'isReady')) delete (host as { isReady?: () => boolean }).isReady;
  // Drop WebGL2 op overrides from an earlier attach so the prototype (WebGPU) ops return.
  for (const op of ['add', 'matmul', 'transpose', 'scale'] as const) {
    if (Object.hasOwn(host, op)) delete (host as Partial<Record<typeof op, unknown>>)[op];
  }
  if (Object.hasOwn(host, 'kind')) delete (host as { kind?: unknown }).kind;
  const prefer = options.backend ?? getGpuBackendPreference();
  if (prefer === 'cpu') return decline(host);
  if (prefer === 'webgl2') return attachMatrix(host) || decline(host);
  if (await host._initializeOnce(options)) return true;
  if (prefer === 'auto' && host._status === 'unsupported' && attachMatrix(host)) return true;
  return false;
}
