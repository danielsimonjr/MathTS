# gmres

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/krylov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/krylov.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gmres(input: LinearOperatorInput, rhs: ScientificVector, opts?: GmresOptions): KrylovResult
```

**See Also:** [`bicgstab`](../b-1/bicgstab.md) · [`cg`](../c-1/cg.md) · [`incompleteCholesky`](../i/incompleteCholesky.md) · [`incompleteLU`](../i/incompleteLU.md) · [`minres`](../m/minres.md)
<!-- END GENERATED -->

Restarted GMRES solver for a general linear system.

## Details

- `gmres(A, b)` solves `A x = b` with the restarted generalized minimal-residual method; `A` is a dense matrix or a matvec callback, nonsymmetric operators included.
- The result `{ x, iterations, converged, residual }` stops when the relative residual falls under `opts.tol` (default `1e-10`) or after `opts.maxIter` iterations; `opts.restart` (default `30`) sets the cycle length, `opts.x0` the guess and `opts.preconditioner` the preconditioner.

## Examples

### Basic Examples

```ts
gmres(
  [
    [2, 1],
    [0, 3],
  ],
  [2, 3]
); // => { x: [0.5, 1], iterations: 2, converged: true, residual: 2.754124363884191e-16 }
```

## See Also

[`bicgstab`](../b-1/bicgstab.md) is the other nonsymmetric solver, [`cg`](../c-1/cg.md) needs symmetry, and [`incompleteLU`](../i/incompleteLU.md) builds the `'ilu'` preconditioner.
