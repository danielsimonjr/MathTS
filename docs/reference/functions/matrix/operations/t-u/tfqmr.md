# tfqmr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/krylov-solvers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/krylov-solvers.ts)

**Surfaces:** functions export

**Usage**

```ts
tfqmr(A: SparseOperatorInput, b: readonly number[], opts?: SparseKrylovOptions): SparseKrylovResult
```

**See Also:** [`bicg`](../a-b/bicg.md) · [`bicgstabl`](../a-b/bicgstabl.md) · [`cgs`](../c-1/cgs.md) · [`gcrotmk`](../g-i/gcrotmk.md) · [`lgmres`](../j-l/lgmres.md) · [`lsmr`](../j-l/lsmr.md) · [`lsqr`](../j-l/lsqr.md) · [`pcg`](../p-1/pcg.md)
<!-- END GENERATED -->

Solve a square system with transpose-free QMR.

## Details

- `tfqmr(A, b, opts?)` runs the transpose-free quasi-minimal-residual iteration (no adjoint apply needed), returning `{ x, iterations, converged, residual }` with the true relative residual.

## Options

- `opts.tol`, `opts.maxIter`, `opts.x0`, `opts.preconditioner` — shared Krylov options; see [`pcg`](../p-1/pcg.md).

## Examples

### Basic Examples

```ts
tfqmr(
  [
    [4, 1],
    [1, 3],
  ],
  [1, 2],
  { tol: 1e-12 }
).x[0]; // => 0.09090909090909091
```

## See Also

[`qmr`](../q-r/qmr.md) needs the transpose, and [`bicgstabl`](../a-b/bicgstabl.md) stabilizes the related BiCG series.
