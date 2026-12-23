/**
 * WebGL2 context lifecycle, float-texture resources and the program cache.
 *
 * Data lives in R32F (one float per texel) or RG32F (two floats per texel, used for
 * complex FFT data) textures. Every kernel renders a full-viewport triangle into a
 * framebuffer attached to an output texture, reading its inputs with texelFetch —
 * the standard WebGL2 "render-to-texture" GPGPU pattern. Textures and framebuffers are
 * pooled by shape so repeated dispatches do not reallocate GPU memory.
 */

import type {
  WebGL2RenderingContext,
  WebGLProgram,
  WebGLTexture,
  WebGLFramebuffer,
  CanvasEventTarget,
  CanvasEvent,
} from './webgl-types.js';

import {
  capabilitiesFromWebGL2,
  createWebGL2Canvas,
  getWebGL2,
  type WebGL2Canvas,
  type WebGL2Capabilities,
} from './detect.js';

/** Status of a WebGL2 context, mirroring GPUContext's vocabulary. */
export type WebGL2ContextStatus =
  'uninitialized' | 'ready' | 'unavailable' | 'error' | 'lost' | 'disposed';

/** Options for {@link WebGL2Context}. */
export interface WebGL2ContextOptions {
  /** Use this canvas instead of creating an OffscreenCanvas / DOM canvas. */
  canvas?: WebGL2Canvas;
  /** Label for debugging messages. */
  label?: string;
  /** Maximum number of unused pooled float render targets retained (default: 64). */
  maxPooledTargets?: number;
  /** Maximum total bytes of unused pooled float render targets retained (default: 256 MiB). */
  maxPooledBytes?: number;
}

const DEFAULT_MAX_POOLED_TARGETS = 64;
const DEFAULT_MAX_POOLED_BYTES = 256 * 1024 * 1024;

function targetByteSize(target: FloatTarget): number {
  return target.width * target.height * (target.format === 'RG32F' ? 8 : 4);
}

/** Float texture formats the runtime uses. */
export type FloatTextureFormat = 'R32F' | 'RG32F';

/** A pooled float texture with its own framebuffer. */
export interface FloatTarget {
  readonly texture: WebGLTexture;
  readonly framebuffer: WebGLFramebuffer;
  readonly width: number;
  readonly height: number;
  readonly format: FloatTextureFormat;
}

/** Raised when the WebGL2 context is lost or has been disposed. */
export class WebGL2ContextLostError extends Error {
  constructor(message = 'WebGL2 context is lost') {
    super(message);
    this.name = 'WebGL2ContextLostError';
  }
}

/** Raised when a kernel cannot run on this device (e.g. a texture would exceed MAX_TEXTURE_SIZE). */
export class WebGL2UnsupportedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WebGL2UnsupportedError';
  }
}

const VERTEX_SHADER = `#version 300 es
// Full-viewport triangle from gl_VertexID; no vertex buffers needed.
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

/** Where a flat index lands in a 2D texture of the given width (row-major packing). */
export interface FlatLayout {
  width: number;
  height: number;
}

/** Manages one WebGL2 context and the resources created on it. */
export class WebGL2Context {
  private canvas: WebGL2Canvas | null;
  private gl: WebGL2RenderingContext | null = null;
  private _status: WebGL2ContextStatus = 'uninitialized';
  private _capabilities: WebGL2Capabilities | null = null;
  private _lastError: Error | null = null;
  private readonly label: string;
  private readonly programs = new Map<string, WebGLProgram>();
  private readonly free: FloatTarget[] = [];
  private readonly live = new Set<FloatTarget>();
  private readonly maxPooledTargets: number;
  private readonly maxPooledBytes: number;
  private pooledBytes = 0;
  private vertexShader: WebGLShader | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private lostListeners: Array<() => void> = [];
  private restoredListeners: Array<() => void> = [];
  private readonly ownsCanvas: boolean;

  private readonly onLost = (event: CanvasEvent): void => {
    // Allow restoration; without preventDefault the context is never restored.
    event.preventDefault();
    this._status = 'lost';
    this.dropHandles();
    for (const cb of this.lostListeners) cb();
  };

  private readonly onRestored = (): void => {
    if (!this.gl) return;
    this._capabilities = capabilitiesFromWebGL2(this.gl);
    if (!this._capabilities.supported) {
      this._status = 'unavailable';
      return;
    }
    try {
      this.setupFixedState();
      this._status = 'ready';
      for (const cb of this.restoredListeners) cb();
    } catch (error) {
      this._status = 'error';
      this._lastError = error as Error;
    }
  };

  constructor(options: WebGL2ContextOptions = {}) {
    this.label = options.label ?? 'MathTS-WebGL2Context';
    this.canvas = options.canvas ?? null;
    this.ownsCanvas = options.canvas === undefined;
    const maxTargets = options.maxPooledTargets ?? DEFAULT_MAX_POOLED_TARGETS;
    const maxBytes = options.maxPooledBytes ?? DEFAULT_MAX_POOLED_BYTES;
    if (!Number.isInteger(maxTargets) || maxTargets < 0) {
      throw new RangeError(
        `WebGL2Context: maxPooledTargets must be a non-negative integer (got ${maxTargets})`
      );
    }
    if (typeof maxBytes !== 'number' || Number.isNaN(maxBytes) || maxBytes < 0) {
      throw new RangeError(
        `WebGL2Context: maxPooledBytes must be a non-negative number (got ${maxBytes})`
      );
    }
    this.maxPooledTargets = maxTargets;
    this.maxPooledBytes = maxBytes;
  }

  get status(): WebGL2ContextStatus {
    return this._status;
  }

  get isReady(): boolean {
    return this._status === 'ready' && this.gl !== null && !this.gl.isContextLost();
  }

  get capabilities(): WebGL2Capabilities | null {
    return this._capabilities;
  }

  get lastError(): Error | null {
    return this._lastError;
  }

  /** The canvas backing this context (null before initialize or for an owned canvas after dispose). */
  getCanvas(): WebGL2Canvas | null {
    return this.canvas;
  }

  /** The GL context. Throws unless ready. */
  getGL(): WebGL2RenderingContext {
    if (!this.gl || !this.isReady) {
      throw new WebGL2ContextLostError(
        this._status + ' (' + this.label + '): WebGL2Context is not ready'
      );
    }
    return this.gl;
  }

  /** Largest texture dimension on this device. */
  get maxTextureSize(): number {
    return this._capabilities?.maxTextureSize ?? 0;
  }

  /** Create the context. Never throws; returns false when WebGL2 float rendering is unavailable. */
  initialize(): boolean {
    if (this.isReady) return true;
    if (this._status === 'disposed') return false;
    if (!this.canvas) {
      this.canvas = createWebGL2Canvas();
      if (!this.canvas) {
        this._status = 'unavailable';
        return false;
      }
    }
    const gl = getWebGL2(this.canvas);
    if (!gl) {
      this._status = 'unavailable';
      return false;
    }
    this.gl = gl;
    this._capabilities = capabilitiesFromWebGL2(gl);
    if (!this._capabilities.supported) {
      this._status = 'unavailable';
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return false;
    }
    try {
      this.addCanvasListeners();
      this.setupFixedState();
      this._status = 'ready';
      this._lastError = null;
      return true;
    } catch (error) {
      this._status = 'error';
      this._lastError = error as Error;
      return false;
    }
  }

  private addCanvasListeners(): void {
    const target = this.canvas as CanvasEventTarget | null;
    target?.addEventListener?.('webglcontextlost', this.onLost);
    target?.addEventListener?.('webglcontextrestored', this.onRestored);
  }

  private removeCanvasListeners(): void {
    const target = this.canvas as CanvasEventTarget | null;
    target?.removeEventListener?.('webglcontextlost', this.onLost);
    target?.removeEventListener?.('webglcontextrestored', this.onRestored);
  }

  private setupFixedState(): void {
    const gl = this.gl!;
    this.programs.clear();
    this.free.length = 0;
    this.pooledBytes = 0;
    this.live.clear();
    this.vertexShader = this.compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    this.vao = gl.createVertexArray();
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.DITHER);
  }

  /** Forget JS-side handles after loss/disposal; the GL objects died with the context. */
  private dropHandles(): void {
    this.programs.clear();
    this.free.length = 0;
    this.pooledBytes = 0;
    this.live.clear();
    this.vertexShader = null;
    this.vao = null;
  }

  onContextLost(cb: () => void): void {
    this.lostListeners.push(cb);
  }

  onContextRestored(cb: () => void): void {
    this.restoredListeners.push(cb);
  }

  private compile(type: number, source: string): WebGLShader {
    const gl = this.gl!;
    const shader = gl.createShader(type);
    if (!shader) throw new Error(this.label + ': createShader failed');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(shader) ?? '';
      gl.deleteShader(shader);
      throw new Error(this.label + ': shader compile failed: ' + log);
    }
    return shader;
  }

  /** Compile (once) and cache a fragment-shader program keyed by name. */
  getProgram(key: string, fragmentSource: string): WebGLProgram {
    const gl = this.getGL();
    const cached = this.programs.get(key);
    if (cached) return cached;
    const fs = this.compile(gl.FRAGMENT_SHADER, fragmentSource);
    const program = gl.createProgram();
    if (!program) throw new Error(this.label + ': createProgram failed');
    gl.attachShader(program, this.vertexShader!);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const log = gl.getProgramInfoLog(program) ?? '';
      gl.deleteProgram(program);
      throw new Error(this.label + ": program link failed for '" + key + "': " + log);
    }
    this.programs.set(key, program);
    return program;
  }

  /** Number of cached programs (diagnostics/tests). */
  get programCount(): number {
    return this.programs.size;
  }

  /** Lay out n flat elements in a 2D texture no wider or taller than MAX_TEXTURE_SIZE. */
  layoutFlat(n: number): FlatLayout {
    if (!Number.isInteger(n) || n < 0) {
      throw new RangeError('layoutFlat: element count must be a non-negative integer, got ' + n);
    }
    // n === 0 keeps the historical 1×1 layout used by empty-array callers.
    const max = this.maxTextureSize;
    if (!Number.isInteger(max) || max < 1) {
      throw new WebGL2UnsupportedError('WebGL2 MAX_TEXTURE_SIZE is unavailable');
    }
    const count = Math.max(1, n);
    const width = Math.min(count, max);
    const height = Math.ceil(count / width);
    if (height > max) {
      throw new WebGL2UnsupportedError(
        count + ' elements exceed the WebGL2 texture capacity ' + max + 'x' + max
      );
    }
    return { width, height };
  }

  /** Acquire a float render target of the given shape, reusing a pooled one when possible. */
  acquire(width: number, height: number, format: FloatTextureFormat = 'R32F'): FloatTarget {
    const gl = this.getGL();
    const max = this.maxTextureSize;
    if (
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width < 1 ||
      height < 1 ||
      width > max ||
      height > max
    ) {
      throw new WebGL2UnsupportedError('texture ' + width + 'x' + height + ' is outside 1..' + max);
    }
    const idx = this.free.findIndex(
      (t) => t.width === width && t.height === height && t.format === format
    );
    if (idx >= 0) {
      const t = this.free.splice(idx, 1)[0];
      this.pooledBytes -= targetByteSize(t);
      this.live.add(t);
      return t;
    }
    const texture = gl.createTexture();
    const framebuffer = gl.createFramebuffer();
    if (!texture || !framebuffer) throw new Error(this.label + ': texture allocation failed');
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format === 'R32F' ? gl.R32F : gl.RG32F, width, height);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      gl.deleteFramebuffer(framebuffer);
      gl.deleteTexture(texture);
      throw new WebGL2UnsupportedError('float framebuffer is incomplete on this device');
    }
    const target: FloatTarget = { texture, framebuffer, width, height, format };
    this.live.add(target);
    return target;
  }

  /** Return a target to the pool, evicting oldest entries when pool limits are exceeded. */
  release(target: FloatTarget): void {
    if (!this.live.delete(target)) return;
    if (!this.isReady) return;
    const gl = this.gl!;
    const bytes = targetByteSize(target);
    if (this.maxPooledTargets === 0 || bytes > this.maxPooledBytes) {
      gl.deleteFramebuffer(target.framebuffer);
      gl.deleteTexture(target.texture);
      return;
    }
    this.free.push(target);
    this.pooledBytes += bytes;
    while (
      this.free.length > this.maxPooledTargets ||
      (this.pooledBytes > this.maxPooledBytes && this.free.length > 0)
    ) {
      const oldest = this.free.shift()!;
      this.pooledBytes -= targetByteSize(oldest);
      gl.deleteFramebuffer(oldest.framebuffer);
      gl.deleteTexture(oldest.texture);
    }
  }

  /** Upload float data into a target. R32F expects width*height values, RG32F twice that. */
  upload(target: FloatTarget, data: Float32Array): void {
    const gl = this.getGL();
    const channels = target.format === 'R32F' ? 1 : 2;
    const expected = target.width * target.height * channels;
    if (data.length !== expected) {
      throw new RangeError('upload expects ' + expected + ' floats, got ' + data.length);
    }
    gl.bindTexture(gl.TEXTURE_2D, target.texture);
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      0,
      target.width,
      target.height,
      channels === 1 ? gl.RED : gl.RG,
      gl.FLOAT,
      data
    );
  }

  /**
   * Render into OUTPUT with PROGRAM. SETUP binds inputs/uniforms while the program is in use.
   */
  draw(
    output: FloatTarget,
    program: WebGLProgram,
    setup: (gl: WebGL2RenderingContext) => void
  ): void {
    const gl = this.getGL();
    gl.bindFramebuffer(gl.FRAMEBUFFER, output.framebuffer);
    gl.viewport(0, 0, output.width, output.height);
    gl.useProgram(program);
    gl.bindVertexArray(this.vao);
    setup(gl);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }

  /** Bind a texture to a sampler unit and point the sampler uniform at it. */
  bindSampler(program: WebGLProgram, unit: number, name: string, target: FloatTarget): void {
    const gl = this.getGL();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, target.texture);
    const loc = gl.getUniformLocation(program, name);
    if (loc !== null) gl.uniform1i(loc, unit);
  }

  uniform1i(program: WebGLProgram, name: string, value: number): void {
    const gl = this.getGL();
    const loc = gl.getUniformLocation(program, name);
    if (loc !== null) gl.uniform1i(loc, value);
  }

  uniform1f(program: WebGLProgram, name: string, value: number): void {
    const gl = this.getGL();
    const loc = gl.getUniformLocation(program, name);
    if (loc !== null) gl.uniform1f(loc, value);
  }

  /**
   * Read a target back as floats. Reads RGBA/FLOAT, which the WebGL2 spec requires every
   * implementation to accept for floating-point framebuffers, then keeps the first
   * CHANNELS components of each pixel.
   */
  read(target: FloatTarget): Float32Array {
    const gl = this.getGL();
    const channels = target.format === 'R32F' ? 1 : 2;
    const pixels = target.width * target.height;
    const rgba = new Float32Array(pixels * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.readPixels(0, 0, target.width, target.height, gl.RGBA, gl.FLOAT, rgba);
    if (gl.isContextLost()) throw new WebGL2ContextLostError();
    const out = new Float32Array(pixels * channels);
    for (let i = 0; i < pixels; i++) {
      for (let c = 0; c < channels; c++) out[i * channels + c] = rgba[i * 4 + c];
    }
    return out;
  }

  /** Count of pooled + in-use targets (diagnostics/tests). */
  getStats(): { pooled: number; inUse: number; programs: number } {
    return { pooled: this.free.length, inUse: this.live.size, programs: this.programs.size };
  }

  /** Release every GL resource and the context itself. Idempotent. */
  dispose(): void {
    if (this._status === 'disposed') return;
    const gl = this.gl;
    this.removeCanvasListeners();
    if (gl && !gl.isContextLost()) {
      for (const t of [...this.free, ...this.live]) {
        gl.deleteFramebuffer(t.framebuffer);
        gl.deleteTexture(t.texture);
      }
      for (const p of this.programs.values()) gl.deleteProgram(p);
      if (this.vertexShader) gl.deleteShader(this.vertexShader);
      if (this.vao) gl.deleteVertexArray(this.vao);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    this.dropHandles();
    this.lostListeners = [];
    this.restoredListeners = [];
    if (this.ownsCanvas) this.canvas = null;
    this.gl = null;
    this._status = 'disposed';
  }
}
