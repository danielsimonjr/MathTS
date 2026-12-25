# normFro

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/svd/svd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/svd/svd.ts)

**Surfaces:** package root

**Usage**

```ts
normFro(matrix: DecompositionMatrixInput): number
```

**See Also:** [`cond`](../c-1/cond.md) · [`lowRankApprox`](../l/lowRankApprox.md) · [`norm2`](norm2.md) · [`pinv`](../p-1/pinv.md) · [`singularValues`](../s-1/singularValues.md) · [`svd`](../s-2/svd.md)
<!-- END GENERATED -->

The Frobenius norm of a matrix: the square root of its summed squares.

## Details

- `normFro(A)` returns `sqrt(sum of A[i][j]²)` over the `m × n` input `A`; this equals `sqrt(sum of S[k]²)` over its singular values.
- The sum accumulates in row-major order over the source, so no intermediate array is allocated, and extreme entries stay in range on the squared sum's window.
- `A` may be a `DenseMatrix`, a `SparseMatrix`, a nested array, a square `Float64Array` or a `{ data, rows, cols }` descriptor.

## Examples

### Basic Examples

```ts
normFro([
  [1, 2],
  [3, 4],
]); // => 5.477225575051661
normFro([[3, 4]]); // => 5
```

## See Also

[`norm2`](norm2.md) is the spectral norm, and [`cond`](../c-1/cond.md) pairs it with the inverse for its `'fro'` order.
