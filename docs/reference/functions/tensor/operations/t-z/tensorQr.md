# tensorQr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/qr.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/qr.ts)

**Surfaces:** package root

**Usage**

```ts
tensorQr(t: Tensor, rowAxes: ReadonlyArray<number>, opts?: TensorQrOpts): TensorQrResult
```

<!-- END GENERATED -->

Compute the QR decomposition of a reshaped tensor.

## Details

- `tensor.tensorQr(t, rowAxes, opts?)` permutes the axes of `t` into a row group (`rowAxes`) and a column group (the rest), reshapes it to a matrix, and returns `{ Q, R }` from the matrix `qr` primitive.
- The default mode `'reduced'` gives `Q` the shape `[...rowDims, k]` with `k = min(rows, cols)` and `R` the shape `[k, ...colDims]`; `opts.mode: 'full'` keeps `numRows` columns instead.
- `opts.joiningIndexName` names the joining axis label (default `'qr'`) when the input carries axis labels.

## Examples

### Basic Examples

```ts
const t = tensor.Tensor.fromArray([
  [1, 1],
  [1, 0],
  [0, 1],
]);
const r = tensor.tensorQr(t, [0]);
r.Q.shape; // => [3, 2]
r.R.shape; // => [2, 2]
Array.from(r.R.data); // => [1.4142135623730951, 0.7071067811865476, 0, 1.224744871391589]
```

## See Also

[`tensorLU`](tensorLU.md) factors a square reshape, and [`tensorCholesky`](tensorCholesky.md) factors a symmetric positive-definite one.
