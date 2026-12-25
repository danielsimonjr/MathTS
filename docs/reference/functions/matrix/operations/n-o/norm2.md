# norm2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/svd/svd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/svd/svd.ts)

**Surfaces:** package root

**Usage**

```ts
norm2(matrix: DecompositionMatrixInput, options?: SVDOptions): number
```

**See Also:** [`cond`](../c-1/cond.md) · [`lowRankApprox`](../l/lowRankApprox.md) · [`normFro`](normFro.md) · [`pinv`](../p-1/pinv.md) · [`singularValues`](../s-1/singularValues.md) · [`svd`](../s-2/svd.md)
<!-- END GENERATED -->

The spectral (2-)norm of a matrix: its largest singular value.

## Details

- `norm2(A)` returns `σ₁`, the largest singular value of the `m × n` input, so a rectangular matrix is accepted as it is; `norm2(A) = ‖A‖₂ = max ‖A·x‖₂ / ‖x‖₂` over every unit `x`.
- The values come from the scaled SVD kernel, so extreme entries do not overflow the bidiagonal iteration, and the norm does not change when the matrix is scaled.
- An empty matrix gives `0`. `A` may be a `DenseMatrix`, a `SparseMatrix`, a nested array, a square `Float64Array` or a `{ data, rows, cols }` descriptor.

## Options

- `options.tolerance`, `options.maxIterations` — convergence options of the SVD kernel.

## Examples

### Basic Examples

```ts
norm2([
  [4, 0],
  [0, 9],
]); // => 9
norm2([[3, 4]]); // => 5
```

## See Also

[`normFro`](normFro.md) is the Frobenius norm, and [`cond`](../c-1/cond.md) is the ratio `σ₁ / σₙ`.
