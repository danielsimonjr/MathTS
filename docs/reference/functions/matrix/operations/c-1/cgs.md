# cgs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/krylov-solvers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/krylov-solvers.ts)

**Surfaces:** functions export

**Usage**

```ts
cgs(A: SparseOperatorInput, b: readonly number[], opts?: SparseKrylovOptions): SparseKrylovResult
```

**See Also:** [`bicg`](../a-b/bicg.md) · [`bicgstabl`](../a-b/bicgstabl.md) · [`gcrotmk`](../g-i/gcrotmk.md) · [`lgmres`](../j-l/lgmres.md) · [`lsmr`](../j-l/lsmr.md) · [`lsqr`](../j-l/lsqr.md) · [`pcg`](../p-1/pcg.md) · [`qmr`](../q-r/qmr.md)
<!-- END GENERATED -->

Solve a linear system with the conjugate-gradient-squared method.

## Details

- `cgs(A, b, opts?)` solves `A·x = b` for a square operator using only `matvec` (both directions of BiCG fused in one sequence); returns `{ x, iterations, converged, residual }` with the true relative residual.
- The default relative tolerance is `1e-10`; see [`pcg`](../p-1/pcg.md) for the shared option set.

## Options

- `opts.tol`, `opts.maxIter`, `opts.x0`, `opts.preconditioner` — shared Krylov options; see [`pcg`](../p-1/pcg.md).

## Examples

### Basic Examples

```ts
cgs(
  [
    [4, 1],
    [1, 3],
  ],
  [1, 2],
  { tol: 1e-12 }
).x; // => [0.09090909090909091, 0.6363636363636364]
```

## See Also

[`bicg`](../a-b/bicg.md) pairs the adjoint solve, and [`bicgstabl`](../a-b/bicgstabl.md) and [`tfqmr`](../t-u/tfqmr.md) stabilize the sequence.
