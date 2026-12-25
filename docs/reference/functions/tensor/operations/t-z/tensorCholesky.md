# tensorCholesky

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/cholesky.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/cholesky.ts)

**Surfaces:** package root

**Usage**

```ts
tensorCholesky(t: Tensor, rowAxes: ReadonlyArray<number>, opts?: TensorCholeskyOpts): TensorCholeskyResult
```

<!-- END GENERATED -->

Compute the Cholesky factor of a reshaped tensor.

## Details

- `tensor.tensorCholesky(t, rowAxes, opts?)` permutes the axes of `t` into row group (`rowAxes`) and column group (the rest), reshapes it to the square matrix it encodes, and returns `{ L }`, the Cholesky factor (Wolfram-style tensor Cholesky).
- With the default `opts.lower: true`, `A = L · Lᵀ` with `L` lower-triangular shaped `[..., rowDims, n]`; `lower: false` returns the upper factor `U` with `A = Uᵀ · U`, shaped `[n, ..., colDims]`, exposed as the same `L` field of the result.
- `opts.joiningIndexName` names the joining axis label (default `'cholesky'`) when the input carries axis labels.
- The reshaped matrix must be square, symmetric and positive definite; the factorization throws otherwise.

## Examples

### Basic Examples

```ts
const t = tensor.Tensor.fromArray([
  [4, 2],
  [2, 3],
]);
const r = tensor.tensorCholesky(t, [0]);
r.L.shape; // => [2, 2]
Array.from(r.L.data); // => [2, 0, 1, 1.4142135623730951]
```

## See Also

[`tensorLU`](tensorLU.md) factors a general square matrix, and [`tensorQr`](tensorQr.md) handles rectangular reshapes.
