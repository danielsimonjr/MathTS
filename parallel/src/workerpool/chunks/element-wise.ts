import { compileFunctionSource } from '../compile-function-source.js';
import { UNARY_KERNELS, type UnaryFn } from '../numeric-kernels/unary-kernels.js';
import { transferBuffer } from './transfer.js';
import type { TransferDescriptor } from '../pool-types.js';

// =============================================================================
// Element-wise Operations
// =============================================================================

/**
 * Element-wise binary operation on two chunks
 */
export function elementwiseChunk(
  aBuffer: ArrayBuffer,
  bBuffer: ArrayBuffer,
  start: number,
  length: number,
  op: 'add' | 'subtract' | 'multiply' | 'divide'
): ArrayBuffer | TransferDescriptor<ArrayBuffer> {
  const a = new Float64Array(aBuffer);
  const b = new Float64Array(bBuffer);
  const result = new Float64Array(length);

  for (let i = 0; i < length; i++) {
    const ai = a[start + i];
    const bi = b[start + i];
    switch (op) {
      case 'add':
        result[i] = ai + bi;
        break;
      case 'subtract':
        result[i] = ai - bi;
        break;
      case 'multiply':
        result[i] = ai * bi;
        break;
      case 'divide':
        result[i] = ai / bi;
        break;
    }
  }

  return transferBuffer(result.buffer);
}

/**
 * Scale a chunk by a scalar value
 */
export function scaleChunk(
  buffer: ArrayBuffer,
  start: number,
  length: number,
  scalar: number
): ArrayBuffer | TransferDescriptor<ArrayBuffer> {
  const data = new Float64Array(buffer);
  const result = new Float64Array(length);

  for (let i = 0; i < length; i++) {
    result[i] = data[start + i] * scalar;
  }

  return transferBuffer(result.buffer);
}

/**
 * Apply a unary function to a chunk
 */
export function unaryChunk(
  buffer: ArrayBuffer,
  start: number,
  length: number,
  fnName: UnaryFn
): ArrayBuffer | TransferDescriptor<ArrayBuffer> {
  return transferBuffer(
    UNARY_KERNELS[fnName](new Float64Array(buffer), start, length).buffer as ArrayBuffer
  );
}

/**
 * Apply a caller-supplied unary numeric function to a chunk.
 *
 * `fnSource` is the source of a self-contained `(x: number) => number`
 * expression, eval'd in the worker. Used to parallelize element-wise math
 * (special functions, distribution PDFs/CDFs) that the worker cannot import
 * directly because it sits below those packages in the dependency graph.
 */
export function applyKernelChunk(
  buffer: ArrayBuffer,
  start: number,
  length: number,
  fnSource: string
): ArrayBuffer | TransferDescriptor<ArrayBuffer> {
  const data = new Float64Array(buffer);
  const result = new Float64Array(length);
  const fn = compileFunctionSource<(x: number) => number>(fnSource);
  for (let i = 0; i < length; i++) {
    result[i] = fn(data[start + i]);
  }
  return transferBuffer(result.buffer);
}

/**
 * Apply a caller-supplied binary numeric function to a pair of chunks.
 *
 * `fnSource` is the source of a self-contained `(a: number, b: number) =>
 * number` expression, eval'd in the worker.
 */
export function applyKernel2Chunk(
  aBuffer: ArrayBuffer,
  bBuffer: ArrayBuffer,
  start: number,
  length: number,
  fnSource: string
): ArrayBuffer | TransferDescriptor<ArrayBuffer> {
  const a = new Float64Array(aBuffer);
  const b = new Float64Array(bBuffer);
  const result = new Float64Array(length);
  const fn = compileFunctionSource<(a: number, b: number) => number>(fnSource);
  for (let i = 0; i < length; i++) {
    result[i] = fn(a[start + i], b[start + i]);
  }
  return transferBuffer(result.buffer);
}
