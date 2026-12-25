# gcrotmk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/krylov-solvers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/krylov-solvers.ts)

**Surfaces:** functions export

**Usage**

```ts
gcrotmk(A: SparseOperatorInput, b: readonly number[], opts?: GcrotmkOptions): SparseKrylovResult
```

**See Also:** [`bicg`](../a-b/bicg.md) · [`bicgstabl`](../a-b/bicgstabl.md) · [`cgs`](../c-1/cgs.md) · [`lgmres`](../j-l/lgmres.md) · [`lsmr`](../j-l/lsmr.md) · [`lsqr`](../j-l/lsqr.md) · [`pcg`](../p-1/pcg.md) · [`qmr`](../q-r/qmr.md)
<!-- END GENERATED -->

Solve a square system with the flexible GCROT(m, k) method.

## Details

- `gcrotmk(A, b, opts?)` restarts GMRES while recycling an orthogonalized subspace across outer cycles, which cuts iteration count on sequences of related solves.
- Returns `{ x, iterations, converged, residual }` with the true relative residual; `opts.m` and `opts.k` size the inner solver and the recycled subspace.

## Options

- `opts.m`, `opts.k` — inner subspace and recycled subspace sizes.
- `opts.tol`, `opts.maxIter`, `opts.x0`, `opts.preconditioner` — shared Krylov options; see [`pcg`](../p-1/pcg.md).

## Examples

### Basic Examples

```ts
gcrotmk(
  [
    [4, 1],
    [1, 3],
  ],
  [1, 2],
  { tol: 1e-12 }
).x[0]; // => 0.09090909090909091
```

## See Also

[`lgmres`](../j-l/lgmres.md) augments with outer approximations instead, and [`gmres`](../../../functions/numeric/g-h/gmres.md)-style plain restarts have no entry here.
