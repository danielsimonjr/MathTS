/**
 * GPU Backend for Matrix Operations
 *
 * WebGPU-accelerated matrix operations for large matrices.
 */

import {
  GPUContext,
  type GPUContextOptions,
  getGlobalGPUContext,
  BufferPool,
  ShaderManager,
  hasWebGPU,
  getRecommendedWorkgroupSize,
  type GPUCapabilities,
} from '@danielsimonjr/mathts-gpu';
import { registerBuiltinShaders } from './builtin-shaders.js';
import {
  planRunShaderFromAdd,
  planRunShaderFromMatmul,
  planRunShaderFromTranspose,
  runShader,
} from './run-shader.js';

/**
 * GPU Backend status
 */
export type GPUBackendStatus = 'uninitialized' | 'initializing' | 'ready' | 'error' | 'unsupported';

/** The GPU tier a ready backend runs on. */
export type GPUBackendKind = 'webgpu' | 'webgl2';

/**
 * The WebGL2 tier registers itself on globalThis when @danielsimonjr/mathts-gpu/webgl is
 * evaluated. `initializeMatrix` picks the tier for a GPUBackend: it binds a ready WebGL2
 * backend (routing its ops and reporting context loss through isReady) or runs WebGPU.
 */
interface WebGL2Registry {
  initializeMatrix(host: GPUBackend, options: GPUBackendOptions): Promise<boolean>;
}

/**
 * Options for GPU backend
 */
export interface GPUBackendOptions extends GPUContextOptions {
  /** Use global GPU context instead of creating a new one */
  useGlobalContext?: boolean;
  /** Buffer pool options */
  bufferPoolOptions?: {
    maxCacheSize?: number;
    evictionTimeout?: number;
  };
  /** Threshold for using GPU (matrix size) */
  threshold?: number;
  /**
   * GPU tier preference. Default: the process-wide preference from
   * setGpuBackendPreference() ('auto' = WebGPU, then WebGL2, then unsupported).
   * A GPU tier, or the CPU fallback; 'auto' walks WebGPU -> WebGL2 -> CPU.
   */
  backend?: 'auto' | 'webgpu' | 'webgl2' | 'cpu';
}

const DEFAULT_THRESHOLD = 256; // 256x256 = 65536 elements

/**
 * GPU Backend for accelerated matrix operations
 */
export class GPUBackend {
  private context: GPUContext | null = null;
  private bufferPool: BufferPool | null = null;
  private shaderManager: ShaderManager | null = null;
  private _status: GPUBackendStatus = 'uninitialized';
  private _capabilities: GPUCapabilities | null = null;
  private _lastError: Error | null = null;
  private threshold: number;
  private workgroupSize: [number, number, number] = [16, 16, 1];
  private useGlobalContext: boolean;
  private _initPromise: Promise<boolean> | null = null;
  /** Set by the WebGL2 tier's attachMatrix while this backend runs on WebGL2. */
  _kind?: GPUBackendKind | null;

  constructor(options: GPUBackendOptions = {}) {
    this.threshold = options.threshold ?? DEFAULT_THRESHOLD;
    this.useGlobalContext = options.useGlobalContext ?? true;
  }

  /**
   * Get the current status
   */
  get status(): GPUBackendStatus {
    return this._status;
  }

  /**
   * Check if backend is ready
   */
  get isReady(): boolean {
    return this._status === 'ready';
  }

  /** The GPU tier in use once ready ('webgpu' or 'webgl2'); null otherwise. */
  get kind(): GPUBackendKind | null {
    return this.isReady ? (this._kind ?? 'webgpu') : null;
  }

  /**
   * Get capabilities
   */
  get capabilities(): GPUCapabilities | null {
    return this._capabilities;
  }

  /**
   * Get last error
   */
  get lastError(): Error | null {
    return this._lastError;
  }

  /**
   * Initialize the GPU backend
   */
  async initialize(options: GPUBackendOptions = {}): Promise<boolean> {
    if (this._status === 'ready') {
      return true;
    }
    if (this._initPromise) {
      return this._initPromise;
    }
    // The registered WebGL2 tier decides the GPU tier; otherwise WebGPU only.
    const tier = (globalThis as typeof globalThis & { wgl2?: WebGL2Registry }).wgl2;
    this._initPromise = tier ? tier.initializeMatrix(this, options) : this._initializeOnce(options);
    try {
      return await this._initPromise;
    } finally {
      this._initPromise = null;
    }
  }

  private async _initializeOnce(options: GPUBackendOptions): Promise<boolean> {
    this._status = 'initializing';

    try {
      // No API surface, or a previous probe already found no adapter.
      // That is the quiet path: unsupported, with no synthetic Error.
      if (!hasWebGPU()) {
        this._status = 'unsupported';
        this._lastError = null;
        return false;
      }

      // Get or create context. One adapter request lives in GPUContext.
      if (this.useGlobalContext) {
        this.context = getGlobalGPUContext();
      } else {
        this.context = new GPUContext({ label: 'GPUBackend' });
      }

      // Initialize context
      const success = await this.context.initialize(options);
      if (!success) {
        if (this.context.status === 'unavailable') {
          this._status = 'unsupported';
          this._lastError = null;
        } else {
          this._status = 'error';
          this._lastError = this.context.lastError;
        }
        return false;
      }

      // Create buffer pool
      this.bufferPool = new BufferPool(this.context, options.bufferPoolOptions);

      // Create shader manager and register the matrix-domain kernels
      this.shaderManager = new ShaderManager(this.context);
      registerBuiltinShaders(this.shaderManager);
      this.shaderManager.precompileRegistered();

      this._capabilities = this.context.capabilities;
      if (!this._capabilities?.supported) {
        this._status = 'unsupported';
        this._lastError = null;
        return false;
      }

      this.workgroupSize = getRecommendedWorkgroupSize(this._capabilities);

      this._status = 'ready';
      return true;
    } catch (error) {
      this._status = 'error';
      this._lastError = error as Error;
      return false;
    }
  }

  /**
   * Check if GPU should be used for the given matrix size
   */
  shouldUseGPU(rows: number, cols: number): boolean {
    if (!this.isReady) {
      return false;
    }
    return rows >= this.threshold || cols >= this.threshold;
  }

  /**
   * Calculate workgroup counts for a matrix
   */
  calculateWorkgroups(rows: number, cols: number): [number, number, number] {
    const [wgX, wgY] = this.workgroupSize;
    return [Math.ceil(cols / wgX), Math.ceil(rows / wgY), 1];
  }

  /**
   * Get the GPU context
   */
  getContext(): GPUContext {
    if (!this.context || !this.isReady) {
      throw new Error('GPUBackend not initialized');
    }
    return this.context;
  }

  /**
   * Get the buffer pool
   */
  getBufferPool(): BufferPool {
    if (!this.bufferPool || !this.isReady) {
      throw new Error('GPUBackend not initialized');
    }
    return this.bufferPool;
  }

  /**
   * Get the shader manager
   */
  getShaderManager(): ShaderManager {
    if (!this.shaderManager || !this.isReady) {
      throw new Error('GPUBackend not initialized');
    }
    return this.shaderManager;
  }

  /**
   * Add two matrices element-wise
   */
  async add(a: Float32Array, b: Float32Array, rows: number, cols: number): Promise<Float32Array> {
    return runShader(
      this,
      planRunShaderFromAdd(a, b, rows, cols, this.calculateWorkgroups(rows, cols))
    );
  }

  /**
   * Multiply two matrices
   */
  async matmul(
    a: Float32Array,
    b: Float32Array,
    M: number,
    K: number,
    N: number
  ): Promise<Float32Array> {
    return runShader(this, planRunShaderFromMatmul(a, b, M, K, N, this.calculateWorkgroups(M, N)));
  }

  /**
   * Transpose a matrix
   */
  async transpose(a: Float32Array, rows: number, cols: number): Promise<Float32Array> {
    return runShader(
      this,
      planRunShaderFromTranspose(a, rows, cols, this.calculateWorkgroups(rows, cols))
    );
  }

  /**
   * Scale a matrix by a scalar
   */
  async scale(a: Float32Array, scalar: number): Promise<Float32Array> {
    const ctx = this.getContext();
    const pool = this.getBufferPool();
    const shaders = this.getShaderManager();

    const size = a.length * 4;

    // Create buffers
    const bufferA = pool.acquireStorageBuffer(size, 'scale-a', true, true);
    const bufferResult = pool.acquireStorageBuffer(size, 'scale-result', true, false);
    const bufferParams = pool.acquireUniformBuffer(16, 'params');

    // Write data
    ctx.writeBuffer(bufferA, a);
    ctx.writeBuffer(bufferParams, new Float32Array([scalar, a.length, 0, 0]));

    // Get pipeline
    const pipeline = shaders.getRegisteredPipeline('scalarMul');

    // Create bind group
    const bindGroup = ctx.createBindGroup(pipeline.getBindGroupLayout(0), [
      { binding: 0, resource: { buffer: bufferA } },
      { binding: 1, resource: { buffer: bufferResult } },
      { binding: 2, resource: { buffer: bufferParams } },
    ]);

    // Dispatch
    const workgroups = Math.ceil(a.length / 256);
    ctx.dispatchCompute(pipeline, [bindGroup], [workgroups, 1, 1]);

    // Read result
    // The pool rounds a buffer up to a power of two: read `size` bytes only.
    const resultData = await ctx.readBuffer(bufferResult, 0, size);

    // Release buffers
    pool.release(bufferA);
    pool.release(bufferResult);
    pool.release(bufferParams);

    return new Float32Array(resultData);
  }

  /**
   * Get backend statistics
   */
  getStats(): {
    status: GPUBackendStatus;
    capabilities: GPUCapabilities | null;
    bufferPool: { totalBuffers: number; inUseBuffers: number; cachedBuffers: number } | null;
    shaders: { cachedShaders: number; cachedPipelines: number } | null;
  } {
    return {
      status: this._status,
      capabilities: this._capabilities,
      bufferPool: this.bufferPool?.getStats() || null,
      shaders: this.shaderManager?.getStats() || null,
    };
  }

  /**
   * Destroy the backend
   */
  destroy(): void {
    if (this.bufferPool) {
      this.bufferPool.destroy();
      this.bufferPool = null;
    }

    if (this.shaderManager) {
      this.shaderManager.clearCache();
      this.shaderManager = null;
    }

    if (this.context && !this.useGlobalContext) {
      this.context.destroy();
    }
    this.context = null;

    this._status = 'uninitialized';
  }
}

/**
 * Global GPU backend instance
 */
let globalBackend: GPUBackend | null = null;

/**
 * Get the global GPU backend
 */
export function getGlobalGPUBackend(): GPUBackend {
  if (!globalBackend) {
    globalBackend = new GPUBackend({ useGlobalContext: true });
  }
  return globalBackend;
}

/**
 * Initialize the global GPU backend
 */
export async function initializeGlobalGPUBackend(options?: GPUBackendOptions): Promise<boolean> {
  const backend = getGlobalGPUBackend();
  return backend.initialize(options);
}

/**
 * Destroy the global GPU backend
 */
export function destroyGlobalGPUBackend(): void {
  if (globalBackend) {
    globalBackend.destroy();
    globalBackend = null;
  }
}
