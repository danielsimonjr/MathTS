import type { Index } from './named-index.js';

/** Logical tensor values used by the dense kernels. */
export interface DenseOperand {
  readonly shape: ReadonlyArray<number>;
  readonly data: Float64Array;
  readonly axisLabels?: ReadonlyArray<Index>;
}

/** Pass the class into kernels so they can construct results without importing Tensor. */
export interface KernelConstructor<T> {
  new (shape: number[], data: Float64Array, axisLabels?: ReadonlyArray<Index>): T;
  sizeOf(shape: ReadonlyArray<number>): number;
  rowMajorStrides(shape: ReadonlyArray<number>): number[];
  broadcastShape(a: ReadonlyArray<number>, b: ReadonlyArray<number>): number[];
}
