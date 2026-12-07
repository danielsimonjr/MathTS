# @danielsimonjr/mathts-tensor API Reference

Rank-N, row-major `Float64Array`-backed dense tensors with einsum/broadcasting,
decompositions routed through `matrix`, and an ITensor-inspired named-index
labelling system for tensor-network-style contraction.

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
import { Tensor, Index, idx } from '@danielsimonjr/mathts-tensor';
```

## Classes

### Tensor

The rank-N dense compute primitive.

```typescript
import { Tensor } from '@danielsimonjr/mathts-tensor';
```

#### Constructor

```typescript
new Tensor(shape: number[], data: Float64Array | Float32Array, axisLabels?: Index[], storage?: TensorStorage)
```

#### Properties

| Property     | Type                    | Description                                                 |
| ------------ | ----------------------- | ----------------------------------------------------------- |
| `shape`      | `ReadonlyArray<number>` | Tensor shape                                                |
| `data`       | `Float64Array`          | Logical row-major values (a copy for a non-contiguous view) |
| `buffer`     | `Float64Array`          | Raw backing storage (shared with the parent for a view)     |
| `offset`     | `number`                | Element offset of index `[0,…,0]` in `buffer`               |
| `strides`    | `number[]`              | Per-axis strides in elements                                |
| `dtype`      | `'float64'`             | Always `'float64'`                                          |
| `axisLabels` | `ReadonlyArray<Index>?` | Optional named-index labels per axis                        |

#### Static Methods

| Method                     | Signature                                             | Description                                                       |
| -------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------- |
| `sizeOf`                   | `(shape: number[]) => number`                         | Total element count                                               |
| `rowMajorStrides`          | `(shape: number[]) => number[]`                       | Strides for a row-major layout                                    |
| `fromNested`               | `(data: NestedArray, shape?: number[]) => Tensor`     | Build from nested arrays; shape inferred when omitted             |
| `identity`                 | `(n: number) => Tensor`                               | Rank-2 identity                                                   |
| `zeros` / `ones` / `empty` | `(...shape: number[]) => Tensor`                      | Filled tensors (`empty` is zero-filled); throws with no dimension |
| `full`                     | `(shape: number[], value: number) => Tensor`          | Constant-filled tensor                                            |
| `arange`                   | `(start: number, stop?: number, step = 1) => Tensor`  | NumPy half-open range (rank 1); zero step throws                  |
| `fromDenseMatrix`          | `(m: DenseMatrix) => Tensor`                          | Rank-2 bridge from `matrix`                                       |
| `broadcastShape`           | `(a: number[], b: number[]) => number[]`              | NumPy right-align broadcast rules                                 |
| `einsum`                   | `(spec: EinsumSpec, ...operands: Tensor[]) => Tensor` | Einstein summation                                                |

#### Conversion

| Method          | Signature           | Description                               |
| --------------- | ------------------- | ----------------------------------------- |
| `toNested`      | `() => NestedArray` | Convert to nested arrays                  |
| `toDenseMatrix` | `() => DenseMatrix` | Rank-2 → DenseMatrix (throws if rank ≠ 2) |

#### Arithmetic & Reductions

| Method    | Signature                                  | Description                                                  |
| --------- | ------------------------------------------ | ------------------------------------------------------------ |
| `add`     | `(other: Tensor \| number) => Tensor`      | Element-wise addition (broadcasting)                         |
| `sub`     | `(other: Tensor \| number) => Tensor`      | Element-wise subtraction                                     |
| `mul`     | `(other: Tensor \| number) => Tensor`      | Element-wise multiplication                                  |
| `div`     | `(other: Tensor \| number) => Tensor`      | Element-wise division (broadcasting, IEEE-754)               |
| `neg`     | `() => Tensor`                             | Element-wise negation                                        |
| `map`     | `(f: (x, index) => number) => Tensor`      | Apply `f` to every element                                   |
| `scale`   | `(k: number) => Tensor`                    | Scalar multiplication                                        |
| `dot`     | `(other: Tensor) => number`                | Inner product of two rank-1 tensors                          |
| `cross`   | `(other: Tensor) => Tensor`                | Cross product of two length-3 vectors                        |
| `normInf` | `() => number`                             | Infinity norm                                                |
| `sum`     | `(axis?, opts?: {keepDims?}) => Tensor`    | Strided reduction                                            |
| `mean`    | `(axis?, opts?: {keepDims?}) => Tensor`    | Mean reduction                                               |
| `max`     | `(axis?, opts?: {keepDims?}) => Tensor`    | Max (NaN-propagating)                                        |
| `min`     | `(axis?, opts?: {keepDims?}) => Tensor`    | Min (NaN-propagating)                                        |
| `prod`    | `(axis?, opts?: {keepDims?}) => Tensor`    | Product reduction                                            |
| `norm`    | `(opts?: {p, axis?, keepDims?}) => Tensor` | `p = 2` (default) / `'fro'` / `'inf'` / `'-inf'` / numeric p |

#### Shape / Contraction

| Method              | Signature                                      | Description                                                                                                                                                                               |
| ------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `reshape`           | `(shape: number[]) => Tensor`                  | Reshape (same element count)                                                                                                                                                              |
| `transpose`         | `(perm?: number[]) => Tensor`                  | Permute axes                                                                                                                                                                              |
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
| `pad`          | `(t, padWidths, opts?) => Tensor`              | `'constant' \| 'edge' \| 'reflect'`                                                            |
| `roll`         | `(t, shifts, axes?) => Tensor`                 | Cyclic shift                                                                                   |
| `flip`         | `(t, axes) => Tensor`                          | Reverse along axes                                                                             |

## Types

`EinsumSpec`, `IndexOpts`, `NestedArray` (= core's `NestedArray<number>`), plus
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
