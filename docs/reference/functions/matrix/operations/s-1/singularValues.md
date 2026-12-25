# singularValues

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/svd/svd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/svd/svd.ts)

**Surfaces:** package root

**Usage**

```ts
singularValues(matrix: DecompositionMatrixInput, options?: Omit<SVDOptions, 'fullMatrices'>): number[]
```

**See Also:** [`cond`](../c-1/cond.md) · [`lowRankApprox`](../l/lowRankApprox.md) · [`norm2`](../n-o/norm2.md) · [`normFro`](../n-o/normFro.md) · [`pinv`](../p-1/pinv.md) · [`svd`](../s-2/svd.md)
<!-- END GENERATED -->

The singular values of a matrix, in descending order.

## Details

- `singularValues(A)` returns the `min(m, n)` singular values of an `m × n` input `A`, with no vectors computed.
- The values come from the same bidiagonal QR kernel that [`svdWasm`](../s-3/svdWasm.md) and [`pinv`](../p-1/pinv.md) use, and they scale to the entry window before the iteration, so extreme inputs do not overflow.
- `A` may be a `DenseMatrix`, a `SparseMatrix`, a nested array, a square `Float64Array` or a `{ data, rows, cols }` descriptor.

## Options

- `options.tolerance`, `options.maxIterations` — convergence options of the SVD kernel.

## Examples

### Basic Examples

```ts
singularValues([
  [4, 0],
  [0, 9],
]); // => [9, 4]
singularValues([
  [1, 2],
  [2, 4],
  [3, 6],
]); // => [8.366600265340756, 0]
```

## See Also

[`pinv`](../p-1/pinv.md) inverts the values above the rank tolerance, and [`cond`](../c-1/cond.md) is their ratio.
