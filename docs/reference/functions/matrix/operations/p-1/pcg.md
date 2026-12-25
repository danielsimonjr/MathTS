# pcg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/krylov-solvers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/krylov-solvers.ts)

**Surfaces:** functions export

**Usage**

```ts
pcg(A: SparseOperatorInput, b: readonly number[], opts?: PcgOptions): SparseKrylovResult
```

**See Also:** [`bicg`](../a-b/bicg.md) · [`bicgstabl`](../a-b/bicgstabl.md) · [`cgs`](../c-1/cgs.md) · [`gcrotmk`](../g-i/gcrotmk.md) · [`lgmres`](../j-l/lgmres.md) · [`lsmr`](../j-l/lsmr.md) · [`lsqr`](../j-l/lsqr.md) · [`qmr`](../q-r/qmr.md)
<!-- END GENERATED -->

Preconditioned conjugate-gradient solve for SPD systems.

## Details

- `pcg(A, b, opts?)` solves `A·x = b` for a symmetric positive-definite operator, returning `{ x, iterations, converged, residual }` with the final relative residual; the default relative tolerance is `1e-10` and the iteration cap `min(max(10·n, 100), 2000)`.
- Preconditioners: `'jacobi'`, `'ilu'` (through `spilu`), a `SuperLU` factor, a `LinearOperator`, a callback, or the `M1, M2` split form (applied as `M2⁻¹·M1⁻¹`).

## Options

- `opts.tol`, `opts.maxIter`, `opts.x0` — solver control.
- `opts.preconditioner` — one preconditioner, or `opts.M1` and `opts.M2` split factors.

## Examples

### Basic Examples

```ts
pcg(
  [
    [4, 1],
    [1, 3],
  ],
  [1, 2],
  { tol: 1e-12 }
).x; // => [0.09090909090909091, 0.6363636363636364]
```

## See Also

[`bicg`](../a-b/bicg.md), [`cgs`](../c-1/cgs.md), and [`qmr`](../q-r/qmr.md) handle the nonsymmetric cases, and [`aslinearoperator`](../a-b/aslinearoperator.md) wraps custom applies.
