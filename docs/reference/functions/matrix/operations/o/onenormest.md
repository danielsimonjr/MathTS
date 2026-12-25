# onenormest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/matrix-action-and-eigen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/matrix-action-and-eigen.ts)

**Surfaces:** functions export

**Usage**

```ts
onenormest(A: LinearOperatorLike, opts?: { t?: number; itmax?: number; computeVectors?: false; }): number
onenormest(A: LinearOperatorLike, opts: { t?: number; itmax?: number; computeVectors: true; }): OneNormEstResult
onenormest(A: LinearOperatorLike, opts?: OneNormEstOptions): number | OneNormEstResult
```

**See Also:** [`eigsSparse`](../e-f/eigsSparse.md) · [`expmMultiply`](../e-f/expmMultiply.md) · [`funmMultiplyKrylov`](../e-f/funmMultiplyKrylov.md) · [`lobpcg`](../j-l/lobpcg.md)
<!-- END GENERATED -->

Estimate the 1-norm of a matrix or operator without forming it.

## Details

- `onenormest(A, opts?)` runs the Higham & Tisseur block power method (default block `t = 2`, cap `itmax = 5`) and returns a lower estimate of `‖A‖₁`.
- `computeVectors: true` returns the full `{ estimate, v, w, nmults }` with the witness vector, the action vector, and the matvec count.

## Options

- `opts.t` — block width (default `2`).
- `opts.itmax` — iteration cap (default `5`).
- `opts.computeVectors` — return the structured result when `true`.

## Examples

### Basic Examples

```ts
onenormest([
  [3, 0],
  [0, 4],
]); // => 4
```

## See Also

[`normest`](../m-n/normest.md) estimates the 2-norm and [`expmCond`](../e-f/expmCond.md)-style routines consume this estimator.
