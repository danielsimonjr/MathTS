/**
 * WebGL2 GPGPU backend: matrix ops, fused element-wise chains, reductions and FFT.
 *
 * Every op takes and returns Float32Array in row-major order, matching the WebGPU
 * GPUBackend in @danielsimonjr/mathts-matrix. Results are computed in f32.
 */

import type { WebGLProgram } from './webgl-types.js';

import { WebGL2Context, WebGL2ContextLostError, type FloatTarget } from './context.js';
import type { WebGL2ContextOptions } from './context.js';
import {
  FFT_STOCKHAM_SHADER,
  MATMUL_SHADER,
  REDUCE_SEED_SHADER,
  SCALE_SHADER,
  TRANSPOSE_SHADER,
  binaryShader,
  isWebGL2ElementwiseOp,
  reduceShader,
  unaryShader,
  type WebGL2BinaryOp,
  type WebGL2ReduceOp,
} from './shaders.js';

/** Complex result of {@link WebGL2Backend.fft}. */
export interface WebGL2FftResult {
  real: Float32Array;
  imag: Float32Array;
}

function assertLength(name: string, data: ArrayLike<number>, expected: number): void {
  if (data.length !== expected) {
    throw new RangeError(name + ' expects ' + expected + ' elements, got ' + data.length);
  }
}

function assertDim(name: string, v: number): void {
  if (!Number.isInteger(v) || v < 0) {
    throw new RangeError(name + ' must be a non-negative integer, got ' + v);
  }
}

/** Pad DATA to WIDTH*HEIGHT*CHANNELS with zeros. */
function padded(data: Float32Array, length: number): Float32Array {
  if (data.length === length) return data;
  const out = new Float32Array(length);
  out.set(data);
  return out;
}

function toF32(xs: Float32Array | Float64Array): Float32Array {
  return xs instanceof Float32Array ? xs : new Float32Array(xs);
}

/** WebGL2 compute backend. Create with {@link WebGL2Backend.create}. */
export class WebGL2Backend {
  readonly kind = 'webgl2' as const;
  private lost = false;

  private constructor(readonly context: WebGL2Context) {
    context.onContextLost(() => {
      this.lost = true;
    });
    context.onContextRestored(() => {
      this.lost = false;
    });
  }

  /** Create and initialize a backend, or return null when WebGL2 float rendering is unavailable. */
  static create(options: WebGL2ContextOptions = {}): WebGL2Backend | null {
    const context = new WebGL2Context(options);
    if (!context.initialize()) {
      context.dispose();
      return null;
    }
    return new WebGL2Backend(context);
  }

  /** Ready when the context is live and has not been lost since the last restore. */
  get isReady(): boolean {
    return !this.lost && this.context.isReady;
  }

  private ctx(): WebGL2Context {
    if (!this.isReady) throw new WebGL2ContextLostError('WebGL2 backend is not ready');
    return this.context;
  }

  /** Upload a flat array into a freshly laid-out target. */
  private uploadFlat(data: Float32Array, format: 'R32F' | 'RG32F' = 'R32F') {
    const c = this.ctx();
    const n = format === 'R32F' ? data.length : data.length / 2;
    const layout = c.layoutFlat(n);
    const target = c.acquire(layout.width, layout.height, format);
    c.upload(target, padded(data, layout.width * layout.height * (format === 'R32F' ? 1 : 2)));
    return target;
  }

  /** Run a flat unary/binary pass producing N outputs, and read them back. */
  private runFlat(
    n: number,
    key: string,
    source: string,
    inputs: FloatTarget[],
    uniforms: (program: WebGLProgram, flatW: number) => void
  ): Float32Array {
    const c = this.ctx();
    const layout = c.layoutFlat(n);
    const out = c.acquire(layout.width, layout.height);
    try {
      const program = c.getProgram(key, source);
      c.draw(out, program, () => {
        inputs.forEach((t, u) => c.bindSampler(program, u, u === 0 ? 'uA' : 'uB', t));
        c.uniform1i(program, 'uFlatW', layout.width);
        c.uniform1i(program, 'uN', n);
        uniforms(program, layout.width);
      });
      return c.read(out).slice(0, n);
    } finally {
      c.release(out);
    }
  }

  private binary(
    op: WebGL2BinaryOp,
    a: Float32Array,
    b: Float32Array,
    rows: number,
    cols: number
  ): Float32Array {
    assertDim('rows', rows);
    assertDim('cols', cols);
    const n = rows * cols;
    assertLength('a', a, n);
    assertLength('b', b, n);
    if (n === 0) return new Float32Array(0);
    const ta = this.uploadFlat(a);
    const tb = this.uploadFlat(b);
    try {
      return this.runFlat(n, 'binary:' + op, binaryShader(op), [ta, tb], () => {});
    } finally {
      this.context.release(ta);
      this.context.release(tb);
    }
  }

  /** Element-wise addition. */
  add(a: Float32Array, b: Float32Array, rows: number, cols: number): Float32Array {
    return this.binary('add', a, b, rows, cols);
  }

  /** Element-wise subtraction. */
  subtract(a: Float32Array, b: Float32Array, rows: number, cols: number): Float32Array {
    return this.binary('subtract', a, b, rows, cols);
  }

  /** Element-wise multiplication. */
  multiplyElementwise(a: Float32Array, b: Float32Array, rows: number, cols: number): Float32Array {
    return this.binary('multiply', a, b, rows, cols);
  }

  /** Element-wise division. */
  divideElementwise(a: Float32Array, b: Float32Array, rows: number, cols: number): Float32Array {
    return this.binary('divide', a, b, rows, cols);
  }

  /** Scalar multiplication. */
  scale(a: Float32Array, scalar: number): Float32Array {
    const n = a.length;
    if (n === 0) return new Float32Array(0);
    const ta = this.uploadFlat(a);
    try {
      return this.runFlat(n, 'scale', SCALE_SHADER, [ta], (p) =>
        this.context.uniform1f(p, 'uScalar', Math.fround(scalar))
      );
    } finally {
      this.context.release(ta);
    }
  }

  /** Transpose a ROWS x COLS matrix. */
  transpose(a: Float32Array, rows: number, cols: number): Float32Array {
    assertDim('rows', rows);
    assertDim('cols', cols);
    assertLength('a', a, rows * cols);
    if (rows === 0 || cols === 0) return new Float32Array(0);
    const c = this.ctx();
    const ta = c.acquire(cols, rows);
    const out = c.acquire(rows, cols);
    try {
      c.upload(ta, a);
      const program = c.getProgram('transpose', TRANSPOSE_SHADER);
      c.draw(out, program, () => c.bindSampler(program, 0, 'uA', ta));
      return c.read(out).slice(0, rows * cols);
    } finally {
      c.release(ta);
      c.release(out);
    }
  }

  /** Matrix product of an M x K matrix A and a K x N matrix B. */
  matmul(a: Float32Array, b: Float32Array, M: number, K: number, N: number): Float32Array {
    assertDim('M', M);
    assertDim('K', K);
    assertDim('N', N);
    assertLength('a', a, M * K);
    assertLength('b', b, K * N);
    if (M === 0 || N === 0) return new Float32Array(0);
    if (K === 0) return new Float32Array(M * N);
    const c = this.ctx();
    const ta = c.acquire(K, M);
    const tb = c.acquire(N, K);
    const out = c.acquire(N, M);
    try {
      c.upload(ta, a);
      c.upload(tb, b);
      const program = c.getProgram('matmul', MATMUL_SHADER);
      c.draw(out, program, () => {
        c.bindSampler(program, 0, 'uA', ta);
        c.bindSampler(program, 1, 'uB', tb);
        c.uniform1i(program, 'uK', K);
      });
      return c.read(out).slice(0, M * N);
    } finally {
      c.release(ta);
      c.release(tb);
      c.release(out);
    }
  }

  /**
   * Apply OPS left to right to every element (fused: one upload, one readback).
   * Returns null when an op has no WebGL2 kernel or the input exceeds texture capacity.
   */
  elementwiseChain(ops: readonly string[], xs: Float32Array | Float64Array): Float32Array | null {
    if (ops.length === 0 || !ops.every(isWebGL2ElementwiseOp)) return null;
    const input = toF32(xs);
    const n = input.length;
    if (n === 0) return new Float32Array(0);
    let current: FloatTarget | null = null;
    let next: FloatTarget | null = null;
    try {
      const c = this.ctx();
      current = this.uploadFlat(input);
      const layout = c.layoutFlat(n);
      for (const op of ops) {
        next = c.acquire(layout.width, layout.height);
        const program = c.getProgram('unary:' + op, unaryShader(op));
        const src = current;
        c.draw(next, program, () => {
          c.bindSampler(program, 0, 'uA', src);
          c.uniform1i(program, 'uFlatW', layout.width);
          c.uniform1i(program, 'uN', n);
        });
        c.release(current);
        current = next;
        next = null;
      }
      return c.read(current).slice(0, n);
    } catch {
      return null;
    } finally {
      if (this.context.isReady) {
        if (current) this.context.release(current);
        if (next) this.context.release(next);
      }
    }
  }

  /**
   * Apply OPS, then reduce on the device (sum/max/min). Returns null when unsupported.
   * The final texel is read back; reductions run entirely as a pairwise tree on the GPU.
   */
  elementwiseChainReduce(
    ops: readonly string[],
    xs: Float32Array | Float64Array,
    reduce: WebGL2ReduceOp
  ): number | null {
    if (reduce !== 'sum' && reduce !== 'max' && reduce !== 'min') return null;
    if (ops.length === 0 || !ops.every(isWebGL2ElementwiseOp)) return null;
    const chained = this.elementwiseChain(ops, xs);
    if (!chained) return null;
    try {
      return this.reduceFlat(chained, reduce);
    } catch {
      return null;
    }
  }

  /** Reduce a flat array on the device. */
  reduce(xs: Float32Array | Float64Array, reduce: WebGL2ReduceOp): number {
    if (reduce !== 'sum' && reduce !== 'max' && reduce !== 'min') {
      throw new TypeError(
        `WebGL2Backend.reduce: expected 'sum', 'max', or 'min' (got ${String(reduce)})`
      );
    }
    return this.reduceFlat(toF32(xs), reduce);
  }

  private reduceFlat(xs: Float32Array, op: WebGL2ReduceOp): number {
    const n = xs.length;
    if (n === 0) return op === 'sum' ? 0 : op === 'max' ? -Infinity : Infinity;
    const c = this.ctx();
    let src = this.uploadFlat(xs);
    const layout = { width: src.width, height: src.height };
    let seeded: FloatTarget | null = null;
    try {
      // Seed padding with the identity.
      seeded = c.acquire(layout.width, layout.height);
      const seedProgram = c.getProgram('reduce:seed', REDUCE_SEED_SHADER);
      const input = src;
      c.draw(seeded, seedProgram, () => {
        c.bindSampler(seedProgram, 0, 'uA', input);
        c.uniform1i(seedProgram, 'uFlatW', layout.width);
        c.uniform1i(seedProgram, 'uN', n);
        c.uniform1i(seedProgram, 'uIdentity', op === 'sum' ? 0 : op === 'max' ? 1 : 2);
      });
      c.release(src);
      src = seeded;
      seeded = null;
      let w = src.width;
      let h = src.height;
      const program = c.getProgram('reduce:' + op, reduceShader(op));
      while (w > 1 || h > 1) {
        const ow = Math.ceil(w / 2);
        const oh = Math.ceil(h / 2);
        const dst = c.acquire(ow, oh);
        const from = src;
        const inW = w;
        const inH = h;
        c.draw(dst, program, () => {
          c.bindSampler(program, 0, 'uA', from);
          c.uniform1i(program, 'uInW', inW);
          c.uniform1i(program, 'uInH', inH);
        });
        c.release(from);
        src = dst;
        w = ow;
        h = oh;
      }
      return c.read(src)[0];
    } finally {
      if (c.isReady) {
        c.release(src);
        if (seeded) c.release(seeded);
      }
    }
  }

  /**
   * Stockham radix-2 FFT. N must be a power of two. The inverse is scaled by 1/n, matching
   * the CPU core and the WebGPU kernel. Returns null when the size is unsupported.
   */
  fft(
    real: Float32Array | Float64Array,
    imag: Float32Array | Float64Array,
    inverse = false
  ): WebGL2FftResult | null {
    const n = real.length;
    if (imag.length !== n || n === 0 || n > 0x40000000 || (n & (n - 1)) !== 0) return null;
    const packed = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      packed[i * 2] = real[i];
      packed[i * 2 + 1] = imag[i];
    }
    let a: FloatTarget | null = null;
    let b: FloatTarget | null = null;
    try {
      const c = this.ctx();
      a = this.uploadFlat(packed, 'RG32F');
      const layout = { width: a.width, height: a.height };
      b = c.acquire(layout.width, layout.height, 'RG32F');
      const program = c.getProgram('fft:stockham', FFT_STOCKHAM_SHADER);
      let src = a;
      let dst = b;
      for (let ns = 1; ns < n; ns *= 2) {
        const from = src;
        const stage = ns;
        c.draw(dst, program, () => {
          c.bindSampler(program, 0, 'uSrc', from);
          c.uniform1i(program, 'uFlatW', layout.width);
          c.uniform1i(program, 'uN', n);
          c.uniform1i(program, 'uNs', stage);
          c.uniform1i(program, 'uInverse', inverse ? 1 : 0);
        });
        [src, dst] = [dst, src];
      }
      const out = c.read(src);
      const scale = inverse ? 1 / n : 1;
      const outRe = new Float32Array(n);
      const outIm = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        outRe[i] = out[i * 2] * scale;
        outIm[i] = out[i * 2 + 1] * scale;
      }
      return { real: outRe, imag: outIm };
    } catch {
      return null;
    } finally {
      if (this.context.isReady) {
        if (a) this.context.release(a);
        if (b) this.context.release(b);
      }
    }
  }

  /** Resource statistics. */
  getStats(): { pooled: number; inUse: number; programs: number } {
    return this.context.getStats();
  }

  /** Release all GPU resources and the context. */
  dispose(): void {
    this.context.dispose();
    this.lost = true;
  }
}

let shared: WebGL2Backend | null = null;

/** Shared WebGL2 backend, created on first use; null when unavailable. Recreated after dispose/loss. */
export function getWebGL2Backend(): WebGL2Backend | null {
  if (shared && !shared.isReady && shared.context.status === 'disposed') shared = null;
  if (!shared) shared = WebGL2Backend.create();
  return shared;
}

/** Dispose and forget the shared backend. */
export function disposeWebGL2Backend(): void {
  shared?.dispose();
  shared = null;
}
