/**
 * Public free-function wrappers for NumPy ndarray-style operations and
 * string-subscript `einsum` / `einsumPath` in `@danielsimonjr/mathts-tensor`.
 */

import {
  Tensor,
  type AxisReductionOptions,
  type EinsumOptions,
  type EinsumPathOptions,
  type EinsumPathResult,
  type EinsumSpec,
  type IndexMode,
  type IndexModeOptions,
  type NestedTensorValue,
  type SearchSortedSide,
  type SortOptions,
  type TensorScalarInput,
} from '../../Tensor.js';

function requireTensor(opName: string, input: unknown): Tensor {
  if (input instanceof Tensor) return input;
  throw new TypeError(`${opName}: expected a Tensor`);
}

/** Test whether all elements along `axis` (or all axes) evaluate to truthy (`'bool'` Tensor). */
export function all(
  t: Tensor,
  axis?: number | ReadonlyArray<number>,
  opts?: AxisReductionOptions
): Tensor {
  return requireTensor('all', t).all(axis, opts);
}

/** Test whether any element along `axis` (or all axes) evaluates to truthy (`'bool'` Tensor). */
export function any(
  t: Tensor,
  axis?: number | ReadonlyArray<number>,
  opts?: AxisReductionOptions
): Tensor {
  return requireTensor('any', t).any(axis, opts);
}

/** Return indices of maximum values along `axis` (or flattened) as an `'int32'` Tensor. */
export function argmax(t: Tensor, axis?: number, opts?: AxisReductionOptions): Tensor {
  return requireTensor('argmax', t).argmax(axis, opts);
}

/** Return indices of minimum values along `axis` (or flattened) as an `'int32'` Tensor. */
export function argmin(t: Tensor, axis?: number, opts?: AxisReductionOptions): Tensor {
  return requireTensor('argmin', t).argmin(axis, opts);
}

/** Return stable ascending sort indices along `axis` (default `-1`; `null` flattens; `NaN` last). */
export function argsort(t: Tensor, axis: number | null = -1, opts?: SortOptions): Tensor {
  return requireTensor('argsort', t).argsort(axis, opts);
}

/** Indirect quickselect partition along `axis` (default `-1`; `null` flattens). */
export function argpartition(
  t: Tensor,
  kth: number | ReadonlyArray<number>,
  axis: number | null = -1
): Tensor {
  return requireTensor('argpartition', t).argpartition(kth, axis);
}

/** Partition a copy of `t` along `axis` (default `-1`; `null` flattens) at `kth`. */
export function partition(
  t: Tensor,
  kth: number | ReadonlyArray<number>,
  axis: number | null = -1
): Tensor {
  return requireTensor('partition', t).partition(kth, axis);
}

/** Binary search for insertion indices into a sorted 1-D tensor (NumPy `searchsorted`). */
export function searchsorted(
  t: Tensor,
  v: Tensor | NestedTensorValue,
  side: SearchSortedSide = 'left',
  sorter?: ReadonlyArray<number> | Tensor
): Tensor {
  return requireTensor('searchsorted', t).searchsorted(v, side, sorter);
}

/** Return per-axis 1-D `'int32'` Tensors of row-major non-zero element coordinates. */
export function nonzero(t: Tensor): Tensor[] {
  return requireTensor('nonzero', t).nonzero();
}

/** Clamp elements of `t` into `[min, max]` with NumPy broadcasting and `NaN` propagation. */
export function clip(
  t: Tensor,
  min?: Tensor | TensorScalarInput | null,
  max?: Tensor | TensorScalarInput | null
): Tensor {
  return requireTensor('clip', t).clip(min, max);
}

/** Element-wise complex conjugate (returns a clone for real dtypes; NumPy `conjugate`). */
export function conjugate(t: Tensor): Tensor {
  return requireTensor('conjugate', t).conjugate();
}

/** Construct a tensor from index tensor `t` and broadcasted `choices` (NumPy `choose`). */
export function choose(
  t: Tensor,
  choices: Tensor | ReadonlyArray<Tensor | NestedTensorValue>,
  opts?: IndexModeOptions
): Tensor {
  return requireTensor('choose', t).choose(choices, opts);
}

/** Return slices of `t` where `condition` is truthy along `axis` (or flattened). */
export function compress(
  t: Tensor,
  condition: ReadonlyArray<boolean | number> | Tensor,
  axis?: number
): Tensor {
  return requireTensor('compress', t).compress(condition, axis);
}

/** Mutate `t` in place at flat C-order `indices` with cycling `values` (NumPy `put`). */
export function put(
  t: Tensor,
  indices: number | Tensor | NestedTensorValue,
  values: Tensor | NestedTensorValue,
  mode: IndexMode = 'raise'
): Tensor {
  return requireTensor('put', t).put(indices, values, mode);
}

/** Return a 1-D tensor view when contiguous/1-D/0-D, or a contiguous copy otherwise. */
export function ravel(t: Tensor): Tensor {
  return requireTensor('ravel', t).ravel();
}

/** Repeat elements of `t` along `axis` (or flattened when omitted; NumPy `repeat`). */
export function repeat(
  t: Tensor,
  repeats: number | ReadonlyArray<number> | Tensor,
  axis?: number
): Tensor {
  return requireTensor('repeat', t).repeat(repeats, axis);
}

/** Interchange two axes of `t` as a zero-copy strided view (NumPy `swapaxes`). */
export function swapaxes(t: Tensor, axis1: number, axis2: number): Tensor {
  return requireTensor('swapaxes', t).swapaxes(axis1, axis2);
}

/** Take elements from `t` at `indices` along `axis` (or flattened when omitted; NumPy `take`). */
export function take(
  t: Tensor,
  indices: number | Tensor | NestedTensorValue,
  axis?: number,
  opts?: IndexModeOptions
): Tensor {
  return requireTensor('take', t).take(indices, axis, opts);
}

/**
 * Evaluate an Einstein summation given a NumPy 2.5.5 subscript string or
 * structured {@link EinsumSpec}.
 */
export function einsum(spec: EinsumSpec, ...operands: Tensor[]): Tensor;
export function einsum(subscripts: string, ...operands: Tensor[]): Tensor;
export function einsum(
  subscripts: string,
  operands: ReadonlyArray<Tensor>,
  opts?: EinsumOptions
): Tensor;
export function einsum(
  spec: string | EinsumSpec,
  ...rest: ReadonlyArray<Tensor | ReadonlyArray<Tensor> | EinsumOptions | undefined>
): Tensor {
  if (typeof spec === 'string') {
    if (rest.length >= 1 && Array.isArray(rest[0])) {
      return Tensor.einsum(
        spec,
        rest[0] as ReadonlyArray<Tensor>,
        rest[1] as EinsumOptions | undefined
      );
    }
    return Tensor.einsum(spec, ...(rest as Tensor[]));
  }
  return Tensor.einsum(spec, ...(rest as Tensor[]));
}

/**
 * Plan a contraction path for an einsum subscript expression (NumPy `einsum_path`).
 */
export function einsumPath(
  subscripts: string,
  operands: ReadonlyArray<Tensor | ReadonlyArray<number>>,
  opts?: EinsumPathOptions
): EinsumPathResult {
  return Tensor.einsumPath(subscripts, operands, opts);
}
