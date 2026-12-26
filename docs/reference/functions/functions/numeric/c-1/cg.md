# cg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/krylov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/krylov.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cg(input: LinearOperatorInput, rhs: ScientificVector, opts?: KrylovOptions): KrylovResult
```

**See Also:** [`bicgstab`](../b-1/bicgstab.md) · [`gmres`](../g-h/gmres.md) · [`incompleteCholesky`](../i/incompleteCholesky.md) · [`incompleteLU`](../i/incompleteLU.md) · [`minres`](../m/minres.md)
<!-- END GENERATED -->

Conjugate-gradient solver for a symmetric positive-definite linear system.

## Details

- `cg(A, b)` solves `A x = b` with the conjugate-gradient method; `A` is a dense matrix or a matvec callback `(x) => A @ x`, and symmetric positive definiteness is assumed without being checked.
- The result `{ x, iterations, converged, residual }` stops when the relative residual falls below `options.tol` (default `1e-10`) or after `options.maxIter` (default `min(10 n, 1000)`) iterations; `options.x0` starts a guess and `options.preconditioner` accepts `'jacobi'`, `'ic'` or a custom `(r) => M^-1 r` callback.

## Examples

### Basic Examples

```ts
cg(
  [
    [4, 1],
    [1, 3],
  ],
  [1, 2]
); // => { x: [0.09090909090909091, 0.6363636363636364], iterations: 2, converged: true, residual: 0 }
```

A matrix-free symmetric operator solves the same way:

```ts
cg((x) => [4 * x[0] + x[1], x[0] + 3 * x[1]], [1, 2]).converged; // => true
```

## See Also

[`minres`](../m/minres.md) drops the definiteness requirement, [`bicgstab`](../b-1/bicgstab.md) and [`gmres`](../g-h/gmres.md) handle nonsymmetric systems, and [`incompleteCholesky`](../i/incompleteCholesky.md) builds the `'ic'` preconditioner.
