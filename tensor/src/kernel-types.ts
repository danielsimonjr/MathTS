import type { Index } from './named-index.js';
import type { TensorDtype, TensorDtypeInput, TensorTypedArray } from './dtype-core.js';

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

/** Multi-dtype strided tensor operand consumed by cycle-free ndarray & einsum kernels. */
export interface TypedOperand {
  readonly shape: ReadonlyArray<number>;
  readonly dtype: TensorDtype;
  readonly size: number;
  readonly ndim: number;
  readonly offset: number;
  readonly strides: ReadonlyArray<number>;
  readonly rawBuffer: TensorTypedArray;
  readonly rawData: TensorTypedArray;
  readonly axisLabels?: ReadonlyArray<Index>;
  isContiguous(): boolean;
}

/** Multi-dtype class constructor interface so kernels construct typed Tensors without importing Tensor. */
export interface TypedKernelConstructor<T extends TypedOperand> {
  new (
    shape: ReadonlyArray<number>,
    data: TensorTypedArray,
    axisLabels?: ReadonlyArray<Index>,
    storage?: {
      readonly offset?: number;
      readonly strides?: ReadonlyArray<number>;
      readonly dtype?: TensorDtypeInput;
    }
  ): T;
  sizeOf(shape: ReadonlyArray<number>): number;
  rowMajorStrides(shape: ReadonlyArray<number>): number[];
  broadcastShape(a: ReadonlyArray<number>, b: ReadonlyArray<number>): number[];
}
