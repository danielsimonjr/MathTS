# @danielsimonjr/mathts-tensor API Reference

Rank-N, row-major dense tensors supporting 14 NumPy 2.5.5-aligned dtypes
(`'float64'` default, `'float32'`, `'float16'`, `'int8'`–`'int64'`,
`'uint8'`–`'uint64'`, `'bool'`, `'complex64'`, `'complex128'`) with
einsum/broadcasting, decompositions routed through `matrix`, and an
ITensor-inspired named-index labelling system for tensor-network-style
contraction.

## Installation

```bash
npm install @danielsimonjr/mathts-tensor
```

## Overview

`Tensor` is the compute primitive; element-wise and data-movement ops are plain
O(n) loops. `matMul` delegates to `backendManager.multiply` (WASM GEMM when
initialized and gated). Tensor decompositions call the JS `svd` / `eig` / `qr` /
`lu` / `cholesky` solvers in `@danielsimonjr/mathts-matrix`; `tensorSvdWasm` /
`tensorEigWasm` are async JS delegates.

```typescript
import {
  Tensor,
  Index,
  idx,
  float32,
  int32,
  finfo,
  iinfo,
  eps,
} from '@danielsimonjr/mathts-tensor';
```

## Classes

### Tensor

The rank-N dense compute primitive.

```typescript
import { Tensor } from '@danielsimonjr/mathts-tensor';
```

#### Constructor

```typescript
new Tensor(shape: ReadonlyArray<number>, data: TensorTypedArray, axisLabels?: ReadonlyArray<Index>, storage?: TensorStorage)
```

When `storage.dtype` is omitted, `Float64Array` is stored by reference,
`Float32Array` is copied and widened to `float64`, and other array types throw
`TypeError`. Passing `storage.dtype` stores the matching native TypedArray
directly (`rawBuffer`).

#### Properties

| Property     | Type                    | Description                                                                               |
| ------------ | ----------------------- | ----------------------------------------------------------------------------------------- |
| `shape`      | `ReadonlyArray<number>` | Tensor shape                                                                              |
| `ndim`       | `number`                | Number of dimensions (`shape.length`)                                                     |
| `size`       | `number`                | Total number of logical elements (`Tensor.sizeOf(shape)`)                                 |
| `dtype`      | `TensorDtype`           | Canonical dtype tag (default `'float64'`)                                                 |
| `itemsize`   | `number`                | Bytes per logical element (`1`, `2`, `4`, `8`, or `16`)                                   |
| `nbytes`     | `number`                | Total byte size of logical elements (`size * itemsize`)                                   |
| `T`          | `Tensor`                | Zero-copy view reversing all axes (`transpose()`, NumPy `ndarray.T`)                      |
| `mT`         | `Tensor`                | Zero-copy view swapping the last two axes (NumPy `ndarray.mT`; throws if `ndim < 2`)      |
| `data`       | `Float64Array`          | Logical row-major float64 values (throws `TypeError` for complex dtypes)                  |
| `buffer`     | `Float64Array`          | Backing `Float64Array` (zero-copy for `'float64'`; throws `TypeError` for complex dtypes) |
| `rawBuffer`  | `TensorTypedArray`      | Raw native TypedArray backing storage (shared with parent for views)                      |
| `rawData`    | `TensorTypedArray`      | Contiguous native TypedArray of logical elements                                          |
| `offset`     | `number`                | Element offset of index `[0,…,0]` in `rawBuffer`                                          |
| `strides`    | `number[]`              | Per-axis strides in logical elements                                                      |
| `axisLabels` | `ReadonlyArray<Index>?` | Optional named-index labels per axis                                                      |

#### Static Methods

| Method                     | Signature                                                                   | Description                                                                        |
| -------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `sizeOf`                   | `(shape: ReadonlyArray<number>) => number`                                  | Total element count                                                                |
| `rowMajorStrides`          | `(shape: ReadonlyArray<number>) => number[]`                                | Strides for a row-major layout                                                     |
| `fromArray`                | `(input, options?: TensorDtypeInput \| TensorFromArrayOptions) => Tensor`   | Build from nested arrays, TypedArrays, scalars, or Tensors (infers dtype)          |
| `fromNested`               | `(data: NestedArray, shape?: ReadonlyArray<number>, dtype?) => Tensor`      | Build from nested number arrays; shape inferred when omitted                       |
| `identity`                 | `(n: number, dtype?: TensorDtypeInput) => Tensor`                           | Rank-2 identity                                                                    |
| `eye`                      | `(n: number, m?: number, k = 0, dtype?: TensorDtypeInput) => Tensor`        | NumPy `eye` with diagonal offset `k` and optional `dtype`                          |
| `zeros` / `ones` / `empty` | `(...shape) \| (shape, dtype?) \| (...shape, { dtype? }) => Tensor`         | Filled tensors (`empty` is zero-filled); throws with no dimension                  |
| `full`                     | `(shape: ReadonlyArray<number>, value, dtype?: TensorDtypeInput) => Tensor` | Constant-filled tensor                                                             |
| `arange`                   | `(start, stop?, step = 1, dtype?) => Tensor`                                | NumPy half-open range (rank 1); zero step throws                                   |
| `linspace`                 | `(start, stop, num = 50, dtype?: TensorDtypeInput) => Tensor`               | NumPy evenly spaced closed-interval vector                                         |
| `fromDenseMatrix`          | `(m: DenseMatrix) => Tensor`                                                | Rank-2 bridge from `matrix`                                                        |
| `broadcastShape`           | `(a: number[], b: number[]) => number[]`                                    | NumPy right-align broadcast rules                                                  |
| `einsum`                   | `(spec: string \| EinsumSpec, ...operands) \| (sub, ops, opts?) => Tensor`  | Einstein summation (NumPy subscript strings with ellipsis/diagonals or EinsumSpec) |
| `einsumPath`               | `(subscripts, operands, opts?: EinsumPathOptions) => EinsumPathResult`      | Pairwise contraction path planner (`'greedy'`, `'optimal'`, `'auto'`, `false`)     |

#### Conversion & Element Access

| Method               | Signature                                         | Description                                                                     |
| -------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------- |
| `astype`             | `(dtype: TensorDtypeInput) => Tensor`             | Copy cast to target dtype (NumPy wrap/truncation semantics)                     |
| `toArray`            | `() => NestedTensorValue`                         | Nested JS array preserving native `boolean` / `bigint` / `Complex` / `number`   |
| `toTypedArray`       | `() => TensorTypedArray`                          | Fresh contiguous native TypedArray copy                                         |
| `toNested`           | `() => NestedArray`                               | Convert to nested number arrays                                                 |
| `toDenseMatrix`      | `() => DenseMatrix`                               | Rank-2 → DenseMatrix (throws if rank ≠ 2)                                       |
| `get`                | `(...indices: number[]) => TensorScalarValue`     | Read element at coordinates (supports negative indices)                         |
| `set`                | `(indices: ReadonlyArray<number>, value) => void` | Write element at coordinates with dtype coercion                                |
| `item`               | `() => TensorScalarValue`                         | Extract single scalar from size-1 tensor                                        |
| `real` / `imag`      | `() => Tensor`                                    | Real / imaginary components (`complex64` → `float32`, `complex128` → `float64`) |
| `conj` / `conjugate` | `() => Tensor`                                    | Complex conjugate (returns clone for real/integer/bool dtypes)                  |

#### Arithmetic, Reductions & Ordering

| Method         | Signature                                      | Description                                                               |
| -------------- | ---------------------------------------------- | ------------------------------------------------------------------------- |
| `add`          | `(other: Tensor \| number) => Tensor`          | Element-wise addition (broadcasting + NumPy dtype promotion)              |
| `sub`          | `(other: Tensor \| number) => Tensor`          | Element-wise subtraction (broadcasting + dtype promotion)                 |
| `mul`          | `(other: Tensor \| number) => Tensor`          | Element-wise multiplication (broadcasting + dtype promotion)              |
| `div`          | `(other: Tensor \| number) => Tensor`          | Element-wise true division (integer ÷ integer → `float64`)                |
| `neg`          | `() => Tensor`                                 | Element-wise negation                                                     |
| `clip`         | `(min?, max?) => Tensor`                       | Clamp elements into `[min, max]` with broadcasting and `NaN` propagation  |
| `round`        | `(decimals = 0) => Tensor`                     | IEEE-754 round-half-to-even (supports negative `decimals` and all dtypes) |
| `map`          | `(f: (x, index) => number) => Tensor`          | Apply `f` to every element                                                |
| `scale`        | `(k: number) => Tensor`                        | Scalar multiplication                                                     |
| `dot`          | `(other: Tensor) => number`                    | Inner product of two rank-1 tensors                                       |
| `cross`        | `(other: Tensor) => Tensor`                    | Cross product of two length-3 vectors                                     |
| `normInf`      | `() => number`                                 | Infinity norm                                                             |
| `sum`          | `(axis?, opts?: {keepDims?}) => Tensor`        | Strided reduction                                                         |
| `mean`         | `(axis?, opts?: {keepDims?}) => Tensor`        | Mean reduction                                                            |
| `var` / `std`  | `(axis?, opts?: {ddof?, keepDims?}) => Tensor` | Variance / standard deviation (`ddof = 0` default; real for complex)      |
| `cumsum`       | `(axis?, opts?: {dtype?}) => Tensor`           | Cumulative sum along `axis` (flattened 1-D if omitted)                    |
| `cumprod`      | `(axis?, opts?: {dtype?}) => Tensor`           | Cumulative product along `axis` (flattened 1-D if omitted)                |
| `max`          | `(axis?, opts?: {keepDims?}) => Tensor`        | Max (NaN-propagating)                                                     |
| `min`          | `(axis?, opts?: {keepDims?}) => Tensor`        | Min (NaN-propagating)                                                     |
| `prod`         | `(axis?, opts?: {keepDims?}) => Tensor`        | Product reduction                                                         |
| `all` / `any`  | `(axis?, opts?: {keepDims?}) => Tensor`        | Boolean reductions returning `'bool'` Tensor (`NaN` is truthy)            |
| `argmax`       | `(axis?, opts?: {keepDims?}) => Tensor`        | First-wins argmax (`'int32'` Tensor; `NaN` wins)                          |
| `argmin`       | `(axis?, opts?: {keepDims?}) => Tensor`        | First-wins argmin (`'int32'` Tensor; `NaN` wins)                          |
| `argsort`      | `(axis = -1, opts?: SortOptions) => Tensor`    | Stable merge sort indices (`'int32'`; `NaN` last; `axis = null` flattens) |
| `sort`         | `(axis = -1, opts?: SortOptions) => Tensor`    | Sorted copy (`NaN` last; `axis = null` flattens)                          |
| `argpartition` | `(kth, axis = -1) => Tensor`                   | Quickselect indirect partition indices (`'int32'`)                        |
| `partition`    | `(kth, axis = -1) => Tensor`                   | Quickselect partitioned copy at single or multiple `kth`                  |
| `searchsorted` | `(v, side = 'left', sorter?) => Tensor`        | Binary search insertion indices (`'int32'`) on 1-D tensor                 |
| `nonzero`      | `() => Tensor[]`                               | Per-axis 1-D `'int32'` coordinate tensors of non-zero elements            |
| `norm`         | `(opts?: {p, axis?, keepDims?}) => Tensor`     | `p = 2` (default) / `'fro'` / `'inf'` / `'-inf'` / numeric p              |

#### Shape, Indexing & Contraction

| Method              | Signature                                      | Description                                                                                                                                                                               |
| ------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `reshape`           | `(shape: number[]) => Tensor`                  | Reshape (same element count)                                                                                                                                                              |
| `ravel`             | `() => Tensor`                                 | 1-D zero-copy view when contiguous/1-D/0-D, contiguous copy otherwise                                                                                                                     |
| `resize`            | `(newShape: ReadonlyArray<number>) => Tensor`  | New tensor repeating elements cyclically (or zero-filling if empty; NumPy `np.resize`)                                                                                                    |
| `squeeze`           | `(axis?) => Tensor`                            | Zero-copy view removing length-1 axes                                                                                                                                                     |
| `transpose`         | `(perm?: number[]) => Tensor`                  | Permute axes; returns a strided view that shares `buffer` with the source, with `axisLabels` permuted to match                                                                            |
| `swapaxes`          | `(axis1: number, axis2: number) => Tensor`     | Zero-copy view interchanging two axes (supports negative axes)                                                                                                                            |
| `repeat`            | `(repeats, axis?) => Tensor`                   | Repeat elements along `axis` (or flattened 1-D when omitted)                                                                                                                              |
| `take`              | `(indices, axis?, opts?: {mode?}) => Tensor`   | Take elements at arbitrary-rank `indices` (`'raise' \| 'wrap' \| 'clip'`)                                                                                                                 |
| `put`               | `(indices, values, mode = 'raise') => this`    | Mutate flat C-order `indices` in place with cycling `values`                                                                                                                              |
| `choose`            | `(choices, opts?: {mode?}) => Tensor`          | Select from broadcasted `choices` using this tensor as indices                                                                                                                            |
| `compress`          | `(condition, axis?) => Tensor`                 | Select slices where `condition` is truthy along `axis` (or flattened)                                                                                                                     |
| `matmul` / `matMul` | `(other: Tensor) => Tensor`                    | NumPy `matmul` rules (rank-1 operands, broadcast batch axes); each 2-D slab calls `backendManager.multiply`, so WASM GEMM needs `await backendManager.initialize()` and `m·k·n >= 13,824` |
| `tensordot`         | `(other: Tensor, axes) => Tensor`              | NumPy `tensordot` semantics (delegates to `einsum`)                                                                                                                                       |
| `axisOf`            | `(index: Index) => number`                     | Axis position of a named index                                                                                                                                                            |
| `replaceIndex`      | `(oldIndex: Index, newIndex: Index) => Tensor` | Swap a named index                                                                                                                                                                        |
| `contract`          | `(other: Tensor) => Tensor`                    | Named-index contraction over ALL shared indices                                                                                                                                           |

> `contract` throws if either operand has no `axisLabels`, there are no shared
> indices, or a shared index has mismatched dimensions.

---

### Index

Immutable value type for named-index labelling. Matching is by identity
(`Symbol`) **and** `primeLevel` — NOT by dimension. Dimension mismatches on a
shared index are only caught at `contract()` time.

```typescript
import { Index, idx } from '@danielsimonjr/mathts-tensor';
```

#### Constructor

```typescript
new Index(dim: number, opts?: IndexOpts)
```

#### Properties & Methods

| Member       | Type / Signature            | Description                               |
| ------------ | --------------------------- | ----------------------------------------- |
| `id`         | `symbol`                    | Unique identity                           |
| `dim`        | `number`                    | Dimension                                 |
| `name`       | `string?`                   | Optional label                            |
| `tags`       | `ReadonlyArray<string>`     | Optional tags                             |
| `primeLevel` | `number`                    | Prime level (part of matching)            |
| `prime`      | `(by?: number) => Index`    | Increase prime level                      |
| `noprime`    | `() => Index`               | Reset prime level                         |
| `addTag`     | `(tag: string) => Index`    | Add a tag                                 |
| `removeTag`  | `(tag: string) => Index`    | Remove a tag                              |
| `hasTag`     | `(tag: string) => boolean`  | Tag membership                            |
| `matches`    | `(other: Index) => boolean` | Match iff same `id` AND same `primeLevel` |
| `toString`   | `() => string`              | String form                               |

`idx(dim, name?, opts?): Index` is a convenience factory.

## Decompositions

Routed through `matrix`'s DenseMatrix primitives — tensor axes are partitioned
into "row"/"col" groups, reshaped to 2-D, passed to the matrix primitive, then
reshaped back.

| Function         | Signature                                         | Result                                                |
| ---------------- | ------------------------------------------------- | ----------------------------------------------------- |
| `tensorSvd`      | `(t, rowAxes, opts?) => TensorSvdResult`          | `{U, S, V, truncatedDim, truncationError}`            |
| `tensorSvdWasm`  | `(t, rowAxes, opts?) => Promise<TensorSvdResult>` | Async wrapper; `svdWasm` runs JS `svd`                |
| `tensorQr`       | `(t, rowAxes, opts?) => TensorQrResult`           | `{Q, R}` — `mode: 'reduced' \| 'full'`                |
| `tensorLU`       | `(t, rowAxes, opts?) => TensorLUResult`           | `{L, U, P, parity}` — reshaped matrix must be square  |
| `tensorCholesky` | `(t, rowAxes, opts?) => TensorCholeskyResult`     | `{L}` — SPD only                                      |
| `tensorEig`      | `(t, rowAxes, opts?) => TensorEigResult`          | `{eigenvalues, eigenvectors?, eigenvaluesImaginary?}` |
| `tensorEigWasm`  | `(t, rowAxes, opts?) => Promise<TensorEigResult>` | Async wrapper; `eigWasm` runs JS `eig`                |
| `tensorPinv`     | `(t, rowAxes, opts?) => Tensor`                   | Moore-Penrose via full SVD + rcond                    |
| `tensorSolve`    | `(A, b, opts?) => TensorSolveResult`              | `{x}` — LU-based linear solve                         |

## Tensor-Network Utilities

| Function          | Signature                                   | Description                                                                                                                                                                                                            |
| ----------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `contractNetwork` | `(tensors, opts?) => ContractNetworkResult` | `{result, contractionOrder, totalFlops, intermediateSizes}` — optimal pairwise order via bitmask DP (`'exact'`, slow beyond ~16 tensors, capped at 30) or greedy (`'greedy'`); `'auto'` (default) picks exact for N≤16 |

## Construction & Manipulation

| Function       | Signature                                      | Description                                                                                    |
| -------------- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `randomTensor` | `(shape, opts?) => Tensor`                     | Mulberry32 seeded PRNG; `'uniform' \| 'normal' \| 'orthogonal'` (NOT cryptographically secure) |
| `tensorKron`   | `(a, b, opts?) => Tensor`                      | Kronecker product                                                                              |
| `slice`        | `(t, ranges) => Tensor`                        | NumPy/JAX basic slicing                                                                        |
| `gather`       | `(t, axis, indices) => Tensor`                 | Gather along an axis (primes the gathered axis's label)                                        |
| `stack`        | `(tensors, axis, opts?) => Tensor`             | Stack along a new axis                                                                         |
| `concatenate`  | `(tensors, axis) => Tensor`                    | Concatenate along an existing axis                                                             |
| `scatter`      | `(t, axis, indices, updates, opts?) => Tensor` | Scatter — `reduce: 'overwrite' \| 'add'`                                                       |
| `pad`          | `(t, padWidths, opts?) => Tensor`              | `'constant' \| 'edge' \| 'reflect' \| 'wrap' \| 'symmetric'`                                   |
| `roll`         | `(t, shifts, axes?) => Tensor`                 | Cyclic shift                                                                                   |
| `flip`         | `(t, axes) => Tensor`                          | Reverse along axes                                                                             |

## Dtypes, Promotion & Machine Limits

Callable dtype constructors (which also act as `TensorDtypeInput` descriptors):

- **Boolean:** `bool` (`'bool'`, `Uint8Array`, 1 byte)
- **Signed integers:** `int8`, `int16`, `int32`, `int64` (`BigInt64Array`), `intp` (platform 64-bit → `'int64'`)
- **Unsigned integers:** `uint8`, `uint16`, `uint32`, `uint64` (`BigUint64Array`), `uintp` (platform 64-bit → `'uint64'`)
- **Floating point:** `float16` (IEEE-754 binary16 stored in `Uint16Array`), `float32` / `single`, `float64` / `double`, `longdouble` (mapped to IEEE-754 binary64 `'float64'`)
- **Complex:** `complex64` (interleaved `Float32Array`), `complex128` (interleaved `Float64Array`), `clongdouble` (mapped to `'complex128'`)

| Function       | Signature                                                                   | Description                                                                                     |
| -------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `promoteTypes` | `(a: TensorDtypeInput, b: TensorDtypeInput) => TensorDtype`                 | NumPy 2.5.5 `promote_types`                                                                     |
| `resultType`   | `(...inputs: ResultTypeInput[]) => TensorDtype`                             | NumPy 2.5.5 `result_type` over dtypes, Tensors, TypedArrays, and scalars                        |
| `canCast`      | `(from, to, casting?: CastingRule) => boolean`                              | NumPy 2.5.5 `can_cast` (`'no' \| 'equiv' \| 'safe' \| 'same_kind' \| 'unsafe'`)                 |
| `commonType`   | `(...inputs) => TensorDtype`                                                | NumPy 2.5.5 `common_type` (floating/complex common type; rejects `'bool'`)                      |
| `finfo`        | `(dtype: TensorDtypeInput \| Tensor) => FloatInfo`                          | NumPy 2.5.5 floating-point machine limits (`bits`, `eps`, `epsneg`, `max`, `min`, `tiny`, …)    |
| `iinfo`        | `(dtype: TensorDtypeInput \| Tensor) => IntInfo`                            | NumPy 2.5.5 integer machine limits (`number` for ≤32-bit, `bigint` for 64-bit)                  |
| `eps`          | `(x?: number \| Complex \| TensorDtypeInput \| Tensor) => number \| Tensor` | MATLAB bit-level floating-point spacing (`2^-52` default; elementwise on float/complex Tensors) |
| `realmax`      | `(dtype?: TensorDtypeInput \| Tensor) => number`                            | Largest finite float (`1.7976931348623157e+308` default)                                        |
| `realmin`      | `(dtype?: TensorDtypeInput \| Tensor) => number`                            | Smallest positive normal float (`2.2250738585072014e-308` default)                              |
| `flintmax`     | `(dtype?: TensorDtypeInput \| Tensor) => number`                            | Largest consecutive integer in float (`2^53` default, `2^24` single, `2^11` float16)            |
| `intmax`       | `(dtype?: TensorDtypeInput \| Tensor) => number \| bigint`                  | Largest integer value (default `'int32'`: `2147483647`)                                         |
| `intmin`       | `(dtype?: TensorDtypeInput \| Tensor) => number \| bigint`                  | Smallest integer value (default `'int32'`: `-2147483648`)                                       |
| `cast`         | `(x, newType \| 'like', protoOrOpts?, opts?) => Tensor`                     | MATLAB `cast` (`{ saturate: true }` for saturating rounding/clamping)                           |
| `typecast`     | `(x, targetDtype: TensorDtypeInput) => Tensor`                              | Little-endian raw byte reinterpretation without altering bits                                   |
| `idivide`      | `(a, b, opt?: 'fix' \| 'floor' \| 'ceil' \| 'round') => Tensor`             | MATLAB saturating integer division with exact 64-bit bigint support                             |
| `isinf`        | `(x) => boolean \| Tensor \| NestedBooleanArray`                            | Elementwise `±Infinity` test (returns `'bool'` `Tensor` for `Tensor` input)                     |
| `allfinite`    | `(x) => boolean`                                                            | True iff every element is finite (`true` for empty and integer/bool inputs)                     |
| `anynan`       | `(x) => boolean`                                                            | True iff any element is `NaN` (`false` for empty and integer/bool inputs)                       |
| `isfloat`      | `(x: unknown) => boolean`                                                   | MATLAB floating-point class predicate                                                           |
| `isinteger`    | `(x: unknown) => boolean`                                                   | MATLAB integer class predicate (`false` for plain JS `number`, `true` for int Tensors/`bigint`) |
| `isreal`       | `(x: unknown) => boolean`                                                   | MATLAB real-storage predicate (`false` for `complex64`/`complex128` Tensors)                    |
| `isscalar`     | `(x: unknown) => boolean`                                                   | NumPy 2.5.5 `isscalar` (`false` for rank-0 `Tensor`)                                            |
| `shape`        | `(x: unknown) => number[]`                                                  | NumPy `shape` for Tensors, matrices, TypedArrays, nested arrays, and scalars (`[]`)             |
| `ndim`         | `(x: unknown) => number`                                                    | NumPy `ndim` (`shape(x).length`)                                                                |

## Ndarray Free Functions & Einstein Summation

Free-function mirrors of the `Tensor` ndarray operations (each takes `t: Tensor` first) plus string-subscript `einsum` and `einsumPath`:

- **Reductions & ordering:** `all`, `any`, `argmax`, `argmin`, `argsort`, `argpartition`, `partition`, `searchsorted`, `nonzero`
- **Elementwise & indexing:** `clip`, `conjugate`, `choose`, `compress`, `put`, `ravel`, `repeat`, `swapaxes`, `take`
- **Einstein summation:** `einsum(spec, ...operands)` / `einsum(subscripts, operands, opts?)`, `einsumPath(subscripts, operands, opts?)`

## Wolfram Tensor Symmetry & Tensor Algebra

All slot indices use 0-based axes (Wolfram's 1-based `{1, 2}` corresponds to 0-based `[0, 1]`).

### Symmetry Descriptors

Classes and camelCase factory functions:

- `Symmetric` / `symmetric(slots)` — total symmetry under permutations of `slots`
- `Antisymmetric` / `antisymmetric(slots)` — total antisymmetry under permutations of `slots`
- `Hermitian` / `hermitian(slots)` — conjugate-symmetric under odd permutations of `slots`
- `Antihermitian` / `antihermitian(slots)` — conjugate-antisymmetric under odd permutations of `slots`
- `ZeroSymmetric` / `zeroSymmetric(slots?)` — identically zero tensor

### Symmetry & Algebra Functions

| Function                           | Signature                                                | Description                                                                                               |
| ---------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `tensorSymmetry`                   | `(input, opts?: {tolerance?}) => TensorSymmetrySpec`     | Detect `ZeroSymmetric`, `Symmetric`, `Antisymmetric`, `Hermitian`, `Antihermitian`, or composite          |
| `symmetrizedIndependentComponents` | `(dims, sym) => number[][]`                              | Lexicographically sorted canonical independent component positions                                        |
| `symmetrizedDependentComponents`   | `(pos, sym, dims?) => SymmetrizedDependentComponent[]`   | All symmetry-orbit positions with `{index, sign, conjugate}` (`[]` if identically zero)                   |
| `symmetrizedArrayRules`            | `(tensor, sym?, opts?) => SymmetrizedArrayRule[]`        | Minimal non-zero canonical component rules `{index, value}[]`                                             |
| `symmetrizedReplacePart`           | `(tensor, rules, sym?) => Tensor`                        | Immutable replacement propagating sign and conjugation across each symmetry orbit                         |
| `leviCivitaTensor`                 | `(d: number, opts?: {dtype?}) => Tensor`                 | Rank-`d` totally antisymmetric Levi-Civita tensor (`1 <= d <= 8`)                                         |
| `hodgeDual`                        | `(tensor: Tensor, d?: number) => Tensor`                 | Euclidean Hodge dual `(1/r!) Σ T ε` (`⋆⋆T = (-1)^(r(d-r)) T` for antisymmetric tensors)                   |
| `arrayReduce`                      | `(fn, input, axes, opts?: {keepDims?}) => Tensor`        | Reduce along one or more axes with built-in reducer names or custom callback                              |
| `arrayDepth`                       | `(input: unknown) => number`                             | Uniform rectangular array depth (jagged arrays report max uniform depth without throwing)                 |
| `inner`                            | `(a, b) \| (a, b, f, g) => Tensor`                       | Generalized inner product contracting last axis of `a` with first axis of `b`                             |
| `tensorDimensions`                 | `(input: unknown) => number[]`                           | Dimensions list for `Tensor`, `TensorExpr`, `DenseMatrix`, `TypedArray`, rectangular array, scalar        |
| `tensorRank`                       | `(input: unknown) => number`                             | Tensor rank (`tensorDimensions(input).length`)                                                            |
| `tensorTranspose`                  | `(input, perm?, opts?: {convention?}) => Tensor \| Expr` | Transpose `Tensor` or `TensorExpr` (`'numpy'` pull default, `'wolfram'` push option)                      |
| `tensorContract`                   | `(input, pairs) => Tensor \| TensorContractExpr`         | Contract axis pairs on a concrete `Tensor` or symbolic `TensorExpr`                                       |
| `tensorSymbol`                     | `(name, dims, symmetry?) => TensorSymbolExpr`            | Declare a symbolic tensor atom with shape and optional symmetry                                           |
| `tensorAdd` / `tensorScale`        | `(...terms) / (factor, expr) => TensorExpr`              | Symbolic tensor addition and scalar multiplication                                                        |
| `tensorProduct`                    | `(...factors) => TensorProductExpr`                      | Symbolic tensor (outer) product                                                                           |
| `tensorExpand`                     | `(expr: TensorExpr \| Tensor) => TensorExpr \| Tensor`   | Distribute products, contractions, transposes, and scalar factors over sums                               |
| `tensorReduce`                     | `(expr: TensorExpr \| Tensor) => TensorExpr \| Tensor`   | Symmetry- and trace-aware canonical simplification (`A + A^T = 0`, `Tr(AB) = Tr(BA)`, `S_{ij}A_{ij} = 0`) |
| `evaluateTensorExpr`               | `(expr: TensorExpr, bindings) => Tensor`                 | Numerically evaluate any symbolic `TensorExpr` on concrete `Tensor` bindings                              |

## Types

`TensorDtype`, `TensorDtypeAlias`, `TensorDtypeInput`, `TensorTypedArray`,
`TensorStorage`, `TensorFromArrayOptions`, `TensorScalarValue`,
`TensorScalarInput`, `NestedTensorValue`, `DtypeKind`, `CastingRule`,
`DtypeDescriptor`, `DtypeConstructor`, `ComplexDtypeConstructor`, `FloatInfo`,
`IntInfo`, `CastOptions`, `IdivideRounding`, `ResultTypeInput`,
`NestedBooleanArray`, `EinsumSpec`, `EinsumOptimizeMode`, `EinsumOptions`,
`EinsumPathOptions`, `EinsumPathResult`, `EinsumPathStep`,
`AxisReductionOptions`, `CumulativeOptions`, `VarianceOptions`,
`SearchSortedSide`, `IndexMode`, `IndexModeOptions`, `SortKind`, `SortOptions`,
`TensorSymmetryGenerator`, `AtomicTensorSymmetry`, `TensorSymmetrySpec`,
`SymmetrizedDependentComponent`, `SymmetrizedArrayRule`, `SymmetrizedReplaceRule`,
`TensorSymmetryOptions`, `LeviCivitaOptions`, `ArrayReducer`, `ArrayReduceOptions`,
`TensorTransposeOptions`, `TensorSymbolExpr`, `TensorZeroExpr`, `TensorScaleExpr`,
`TensorAddExpr`, `TensorProductExpr`, `TensorTransposeExpr`, `TensorContractExpr`,
`TensorExpr`, `IndexOpts`, `NestedArray` (= core's `NestedArray<number>`), plus
one options/result interface pair per decomposition/manipulation function.

## Example

```typescript
import { Tensor } from '@danielsimonjr/mathts-tensor';

const A = Tensor.fromNested(
  [
    [1, 2, 3],
    [4, 5, 6],
  ],
  [2, 3]
);
// einsum matrix multiply
const B = Tensor.fromNested(
  [
    [1, 0, 0, 0],
    [0, 1, 0, 0],
    [0, 0, 1, 0],
  ],
  [3, 4]
);
const C = Tensor.einsum(
  {
    contractions: [
      {
        pair: [
          [0, 1],
          [1, 0],
        ],
      },
    ],
    free: [
      { operand: 0, axis: 0 },
      { operand: 1, axis: 1 },
    ],
  },
  A,
  B
);
console.log(C.shape); // [2, 4]

// reductions with keepDims
const rowSums = A.sum(1, { keepDims: true }); // shape [2, 1]
```
