# lscov

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
lscov(A: LinalgMatrixInput, b: readonly number[] | Float64Array, V?: readonly number[] | Float64Array | LinalgMatrixInput, alg?: LscovAlgorithm): LscovResult
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`CenterArray`](../c-1/CenterArray.md) · [`Minors`](../m-n/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](../c-1/cond1.md)
<!-- END GENERATED -->

Weighted least-squares solution with covariance estimates.

## Details

- `lscov(A, b, V?, alg?)` solves `min (b - A·x)ᵀ V⁻¹ (b - A·x)` and returns `{ x, stdx, mse, S }`: the solution, per-entry standard errors `sqrt(diag(S))`, the mean squared error, and the covariance `S = mse · V · diag(1/sᵢ²) · Vᵀ` from the SVD of the whitened system.
- A 1-D `V` is a weight vector `w` (rows scaled by `sqrt(w)`); a matrix `V` is the SPD covariance (Cholesky-whitened); `alg` picks `'chol'` (default) or `'orth'`.
- `b` length must match `A`'s rows; weights must be non-negative and finite.

## Options

- `V` — weight vector or SPD covariance matrix.
- `alg` — `'chol'` (default) or `'orth'`.

## Examples

### Basic Examples

```ts
lscov(
  [
    [1, 0],
    [1, 1],
    [1, 2],
  ],
  [1, 2.1, 2.9]
).x; // => [1.05, 0.95]
```

## See Also

[`lstsq`](lstsq.md) is the unweighted solve, and [`lsqr`](lsqr.md) runs iteratively on sparse systems.
