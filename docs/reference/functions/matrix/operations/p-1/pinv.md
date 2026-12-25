# pinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/svd/svd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/svd/svd.ts)

**Surfaces:** package root

**Usage**

```ts
pinv(matrix: DecompositionMatrixInput, options?: SVDOptions): number[][]
```

**See Also:** [`cond`](../c-1/cond.md) · [`lowRankApprox`](../l/lowRankApprox.md) · [`norm2`](../n-o/norm2.md) · [`normFro`](../n-o/normFro.md) · [`singularValues`](../s-1/singularValues.md) · [`svd`](../s-2/svd.md)
<!-- END GENERATED -->

The Moore-Penrose pseudoinverse of a matrix as a nested array.

## Details

- `pinv(A)` returns `A⁺` of shape `n × m` for an `m × n` input `A`, computed from the full singular value decomposition.
- A singular value `s` is inverted when `s > rankTolerance · max(S)` and set to `0` otherwise (default `rankTolerance` `1e-10`).
- `A` may be a `DenseMatrix`, a `SparseMatrix`, a nested array, a square `Float64Array` or a `{ data, rows, cols }` descriptor. [`matrixPinv`](../m/matrixPinv.md) is the same computation returned as a `DenseMatrix`.

## Options

- `options.rankTolerance` — relative singular-value cutoff (default `1e-10`).
- `options.tolerance`, `options.maxIterations` — SVD convergence options, passed through to the decomposition.

## Examples

### Basic Examples

```ts
pinv([
  [1, 2],
  [3, 4],
]); // => [[-1.9999999999999993, 1.000000000000004], [1.4999999999999993, -0.5000000000000028]]
```

## See Also

[`matrixPinv`](../m/matrixPinv.md) is the `DenseMatrix` form, and [`svdWasm`](../s-3/svdWasm.md) is the wrapper the tensor and linalg packages call.
