# eigsSparse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/matrix-action-and-eigen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/matrix-action-and-eigen.ts)

**Surfaces:** functions export

**Usage**

```ts
eigsSparse(A: LinearOperatorLike, k?: number, opts?: EigsSparseOptions): EigsSparseResult
```

**See Also:** [`expmMultiply`](expmMultiply.md) · [`funmMultiplyKrylov`](../f-h/funmMultiplyKrylov.md) · [`lobpcg`](../l/lobpcg.md) · [`onenormest`](../n-o/onenormest.md)
<!-- END GENERATED -->

Arnoldi eigensolver for large or matrix-free square operators.

## Details

- `eigsSparse(A, k?, opts?)` runs restarted Arnoldi on the operator action (dense, sparse, or a `LinearOperator`) and returns `k` eigenpairs as `{ eigenvalues, eigenvectors, converged, iterations }` with `{ re, im }` eigenvalues.
- `opts.which` selects by magnitude or real/imaginary part (`'LM'` default, `'SM'`, `'LR'`, `'SR'`, `'LI'`, `'SI'`); `opts.sigma` runs shift-invert through a sparse LU to find eigenvalues closest to the shift (a matrix, not a matrix-free operator, is required for it).
- `opts.ncv` sets the subspace size, `opts.v0` the start vector, `opts.tol` the relative tolerance (default `1e-10`), and `opts.maxIter` the restart cap.

## Options

- `opts.which` — selection key (default `'LM'`).
- `opts.sigma` — numeric shift for shift-invert.
- `opts.ncv`, `opts.v0`, `opts.tol`, `opts.maxIter` — solver tuning.

## Examples

### Basic Examples

```ts
eigsSparse(
  [
    [2, 1],
    [1, 2],
  ],
  1
).eigenvalues[0].re; // => 3
```

## See Also

[`eigsK`](eigsK.md) computes the dense selection, and [`lobpcg`](../l/lobpcg.md) the Hermitian LOBPCG variant.
