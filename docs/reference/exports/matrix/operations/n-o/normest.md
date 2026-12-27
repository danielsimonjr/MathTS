# normest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
normest(A: LinalgMatrixInput | SparseMatrix, tol?: number, maxIter?: number): number
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

Estimate the 2-norm of a matrix by the power method.

## Details

- `normest(A, tol?, maxIter?)` runs MATLAB's `normest` power iteration started from the column 1-norm vector, returning a lower estimate of `‖A‖₂` to the relative tolerance `tol` (default `1e-6`) within `maxIter` (default `100`) sweeps.
- The input may be dense or sparse; a zero matrix returns `0` and a `NaN` entry makes the result `NaN` (`Infinity` for a non-finite one).

## Options

- `tol` — relative tolerance (default `1e-6`).
- `maxIter` — sweep cap (default `100`).

## Examples

### Basic Examples

```ts
normest([
  [3, 0],
  [0, 4],
]); // => 3.999999119055991
```

## See Also

[`onenormest`](onenormest.md) estimates the 1-norm, and [`svdvals`](../s-3/svdvals.md) computes the exact 2-norm as the top singular value.
