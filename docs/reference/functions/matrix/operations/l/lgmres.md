# lgmres

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/krylov-solvers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/krylov-solvers.ts)

**Surfaces:** functions export

**Usage**

```ts
lgmres(A: SparseOperatorInput, b: readonly number[], opts?: LgmresOptions): SparseKrylovResult
```

**See Also:** [`bicg`](../a-b/bicg.md) · [`bicgstabl`](../a-b/bicgstabl.md) · [`cgs`](../c-1/cgs.md) · [`gcrotmk`](../f-h/gcrotmk.md) · [`lsmr`](lsmr.md) · [`lsqr`](lsqr.md) · [`pcg`](../p-1/pcg.md) · [`qmr`](../q-r/qmr.md)
<!-- END GENERATED -->

Solve a square system with restarted GMRES augmented by outer approximations.

## Details

- `lgmres(A, b, opts?)` runs GMRES cycles where each new cycle's Krylov space is augmented with `outerK` previous outer solution approximations, which stabilizes stagnating restarts (the SciPy `lgmres` scheme).
- Returns `{ x, iterations, converged, residual }` with the true relative residual; `opts.innerM` sizes the inner Krylov space and `opts.outerK` the augmentation.

## Options

- `opts.innerM`, `opts.outerK` — inner space and outer augmentation sizes.
- `opts.tol`, `opts.maxIter`, `opts.x0`, `opts.preconditioner` — shared Krylov options; see [`pcg`](../p-1/pcg.md).

## Examples

### Basic Examples

```ts
lgmres(
  [
    [4, 1],
    [1, 3],
  ],
  [1, 2],
  { tol: 1e-12 }
).x[0]; // => 0.09090909090909091
```

## See Also

[`gcrotmk`](../f-h/gcrotmk.md) recycles a subspace instead, and [`lsqr`](lsqr.md) handles rectangular systems.
