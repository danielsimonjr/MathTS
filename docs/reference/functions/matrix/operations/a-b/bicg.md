# bicg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/krylov-solvers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/krylov-solvers.ts)

**Surfaces:** functions export

**Usage**

```ts
bicg(A: SparseOperatorInput, b: readonly number[], opts?: SparseKrylovOptions): SparseKrylovResult
```

**See Also:** [`bicgstabl`](bicgstabl.md) · [`cgs`](../c-1/cgs.md) · [`gcrotmk`](../g-i/gcrotmk.md) · [`lgmres`](../j-l/lgmres.md) · [`lsmr`](../j-l/lsmr.md) · [`lsqr`](../j-l/lsqr.md) · [`pcg`](../p-1/pcg.md) · [`qmr`](../q-r/qmr.md)
<!-- END GENERATED -->

Solve a linear system with the biconjugate-gradient method.

## Details

- `bicg(A, b, opts?)` solves `A·x = b` for a square operator; it needs both `matvec` and an adjoint `rmatvec` (provided by the operator, or `opts.rmatvec`).
- Returns `{ x, iterations, converged, residual }`; `residual` is the final true relative residual `‖b - A·x‖ / ‖b‖` (0 for `b = 0`), and `converged` reflects that value against `tol`.
- See [`pcg`](../p-1/pcg.md) for the shared option set (`tol`, `maxIter`, `x0`, preconditioners); the default relative tolerance is `1e-10`.

## Options

- `opts.rmatvec` — adjoint apply for the paired space (required when the operator carries no adjoint).
- `opts.tol`, `opts.maxIter`, `opts.x0`, `opts.preconditioner`, `opts.rpreconditioner` — the shared Krylov options; see [`pcg`](../p-1/pcg.md).

## Examples

### Basic Examples

```ts
bicg(
  [
    [4, 1],
    [1, 3],
  ],
  [1, 2],
  { tol: 1e-12 }
).x; // => [0.09090909090909091, 0.6363636363636364]
```

## See Also

[`bicgstabl`](bicgstabl.md) adds a stabilization polynomial, [`cgs`](../c-1/cgs.md) squares the gradient, and [`pcg`](../p-1/pcg.md) is the Hermitian case.
