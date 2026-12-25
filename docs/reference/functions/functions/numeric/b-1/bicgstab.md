# bicgstab

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/krylov.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/krylov.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bicgstab(input: LinearOperatorInput, rhs: ScientificVector, opts?: KrylovOptions): KrylovResult
```

**See Also:** [`cg`](../c-1/cg.md) · [`gmres`](../g-h/gmres.md) · [`incompleteCholesky`](../i/incompleteCholesky.md) · [`incompleteLU`](../i/incompleteLU.md) · [`minres`](../m/minres.md)
<!-- END GENERATED -->

BiCGSTAB iterative solver for a nonsymmetric linear system.

## Details

- `bicgstab(A, b)` solves the linear system `A x = b` with the stabilized biconjugate-gradient method; `A` is a dense matrix, or a matvec callback `(x) => A @ x` for a matrix-free operator that never forms `A`.
- The result `{ x, iterations, converged, residual }` stops when the relative residual `‖b - A x‖₂ / ‖b‖₂` falls below `options.tol` (default `1e-10`) or after `options.maxIter` (default `min(10 n, 1000)`) iterations; `options.x0` starts an initial guess.
- `options.preconditioner` accepts `'jacobi'`, `'ilu'`, `'ic'` or a custom `(r) => M⁻¹r` callback; the matrix-reading built-ins need a dense `A`.

## Examples

### Basic Examples

```ts
bicgstab(
  [
    [3, 1],
    [1, 2],
  ],
  [5, 5]
); // => { x: [1, 2], iterations: 2, converged: true, residual: 0 }
```

A matvec-only operator works the same way:

```ts
bicgstab((x) => [3 * x[0] + x[1], x[0] + 2 * x[1]], [5, 5]).x; // => [1, 2]
```

### Possible Issues

A singular system with no inverse still iterates; the result reports the divergence instead of a solution:

```ts
const r = bicgstab(
  [
    [1, 1],
    [2, 2],
  ],
  [1, 1]
);
r.converged; // => false
r.residual; // => 0.33333333333333337
```

## See Also

[`gmres`](../g-h/gmres.md) is the restarted-GMRES alternative for the same operators, [`cg`](../c-1/cg.md) requires symmetric positive-definite systems, and [`minres`](../m/minres.md) handles symmetric indefinite ones.
