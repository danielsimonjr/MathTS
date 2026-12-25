# singularValues

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/svd-derived.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/svd-derived.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
singularValues(...args: unknown[]): number[]
```

**See Also:** [`cond`](../c-3/cond.md) · [`lowRankApprox`](../l-4/lowRankApprox.md) · [`norm2`](../n-1/norm2.md) · [`normFro`](../n-1/normFro.md) · [`pinv`](../p-1/pinv.md)
<!-- END GENERATED -->

The singular values of a matrix, in descending order.

## Details

- `singularValues(A)` returns the `min(m, n)` singular values of an `m × n` input `A`, with no vectors computed.
- The values come from the same bidiagonal QR kernel that [`svdWasm`](../../../matrix/operations/s-2/svdWasm.md) and [`pinv`](../p-1/pinv.md) use, and they scale to the entry window before the iteration, so extreme inputs do not overflow.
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

[`pinv`](../p-1/pinv.md) inverts the values above the rank tolerance, and [`cond`](../c-3/cond.md) is their ratio.
