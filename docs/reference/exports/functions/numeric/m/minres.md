# minres

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/krylov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/krylov.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
minres(input: LinearOperatorInput, rhs: ScientificVector, opts?: KrylovOptions): KrylovResult
```

**See Also:** [`bicgstab`](../b-1/bicgstab.md) · [`cg`](../c-1/cg.md) · [`gmres`](../g-h/gmres.md) · [`incompleteCholesky`](../i/incompleteCholesky.md) · [`incompleteLU`](../i/incompleteLU.md)
<!-- END GENERATED -->

MINRES solver for a symmetric indefinite linear system.

## Details

- `minres(A, b)` solves `A x = b` with the minimal-residual Lanczos method, which needs only symmetry — indefinite operators allowed, unlike `cg`.
- The result `{ x, iterations, converged, residual }` carries the usual fields; `opts.tol` (default `1e-10`), `opts.maxIter`, `opts.x0` and `opts.preconditioner` match the Krylov family.
- The operator may be a dense matrix or a matvec callback, never formed.

## Examples

### Basic Examples

A symmetric swap matrix with mixed-sign eigenvalues still solves:

```ts
minres(
  [
    [0, 1],
    [1, 0],
  ],
  [1, 2]
).x; // => [2, 1]
```

## See Also

[`cg`](../c-1/cg.md) demands definiteness, [`bicgstab`](../b-1/bicgstab.md) and [`gmres`](../g-h/gmres.md) drop the symmetry requirement.
