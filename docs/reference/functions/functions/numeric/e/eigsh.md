# eigsh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/matrix-numerics/eigsh.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/matrix-numerics/eigsh.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
eigsh(a: EigshOperatorInput, k?: number, opts?: EigshOptions): EigshResult
```

<!-- END GENERATED -->

Largest or smallest eigenpairs of a symmetric operator by Lanczos iteration (SciPy `eigsh`).

## Details

- `eigsh(A, k)` computes the `k` eigenpairs of the symmetric matrix or matvec-only operator `A` with a Lanczos projection, returning `{ eigenvalues, eigenvectors }` where the eigenvectors sit as columns of an `n x k` matrix.
- `opts.which` selects `'LM'` (largest, default) or `'SM'` (smallest); `opts.tol` (default `1e-10`) stops the tridiagonal solve, `opts.maxIter` caps the Lanczos steps, and `opts.n` sizes a matrix-free operator.
- `A` must be square, symmetric and hold real data; matvec-only inputs never form the matrix.

## Examples

### Basic Examples

```ts
eigsh(
  [
    [2, 1],
    [1, 3],
  ],
  2
).eigenvalues; // => [3.6180339887498945, 1.3819660112501047]
```

## See Also

[`eig`](../../../matrix/operations/e/eig.md) of the matrix package computes the full spectrum densely, and [`svds`](../s-3/svds.md) returns singular values by the same sparse-operator route.
