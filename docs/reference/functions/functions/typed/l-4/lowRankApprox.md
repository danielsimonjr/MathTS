# lowRankApprox

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/svd-derived.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/svd-derived.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lowRankApprox(...args: unknown[]): number[][]
```

**See Also:** [`cond`](../c-3/cond.md) · [`norm2`](../n-1/norm2.md) · [`normFro`](../n-1/normFro.md) · [`pinv`](../p-1/pinv.md) · [`singularValues`](../s-2/singularValues.md)
<!-- END GENERATED -->

The rank-r approximation of a matrix from its top singular values.

## Details

- `lowRankApprox(A, r)` rebuilds `A` from only the `min(r, k)` largest singular values, `U_r · S_r · Vᵀ_r`, for `k = min(m, n)` singular values: the best rank-`r` approximation in the 2-norm and the Frobenius norm.
- A full-rank request (`r >= k`) reproduces `A` up to the rounding of the reconstruction; a rank-1 request on a rank-1 matrix reproduces it exactly.
- The singular values come from the same scaled SVD kernel that [`singularValues`](../s-2/singularValues.md) runs, so extreme entries do not overflow the bidiagonal iteration.
- `A` may be a `DenseMatrix`, a `SparseMatrix`, a nested array, a square `Float64Array` or a `{ data, rows, cols }` descriptor; the result is a plain nested array.

## Options

- `options.tolerance`, `options.maxIterations` — convergence options of the SVD kernel.

## Examples

### Basic Examples

```ts
lowRankApprox(
  [
    [1, 2],
    [2, 4],
    [3, 6],
  ],
  1
); // => [[1, 2], [2, 4], [3, 6]]
lowRankApprox(
  [
    [1, 2],
    [3, 4],
  ],
  2
)[0]; // => [1.000000000000005, 2.0000000000000067]
```

## See Also

[`singularValues`](../s-2/singularValues.md) lists the values the truncation keeps, and [`pinv`](../p-1/pinv.md) inverts them above the rank tolerance.
