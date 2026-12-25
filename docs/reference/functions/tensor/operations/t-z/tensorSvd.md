# tensorSvd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/svd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/svd.ts)

**Surfaces:** package root

**Usage**

```ts
tensorSvd(t: Tensor, rowAxes: ReadonlyArray<number>, opts?: TensorSvdOpts): TensorSvdResult
```

**See Also:** [`tensorSvdWasm`](tensorSvdWasm.md)
<!-- END GENERATED -->

Compute the truncated SVD of a reshaped tensor.

## Details

- `tensor.tensorSvd(t, rowAxes, opts?)` permutes the axes of `t` into a row group (`rowAxes`) and a column group (the rest), reshapes it to a matrix, computes the SVD, and returns `{ U, S, V, truncatedDim, truncationError }`.
- `U` has the shape `[...rowDims, k]`, `S` the shape `[k]` in descending order, and `V` the shape `[k, ...colDims]`. `opts.maxdim` and `opts.cutoff` truncate: keep values `>= cutoff`, then at most `maxdim` of them, so `k` never exceeds `min(rows, cols)`.
- `truncationError` is the sum of squares of the dropped singular values, the squared Frobenius norm of the discarded part.

## Examples

### Basic Examples

```ts
const t = tensor.Tensor.fromArray([
  [3, 0],
  [0, 2],
  [0, 0],
]);
const r = tensor.tensorSvd(t, [0]);
Array.from(r.S.data); // => [3, 2]
r.U.shape; // => [3, 2]
r.V.shape; // => [2, 2]
r.truncatedDim; // => 2
r.truncationError; // => 0
```

## See Also

[`tensorSvdWasm`](tensorSvdWasm.md) returns the same result through the async shim, and [`tensorQr`](tensorQr.md) is the orthonormal two-factor cousin.
