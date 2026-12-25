# lobpcg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/matrix-action-and-eigen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/matrix-action-and-eigen.ts)

**Surfaces:** functions export

**Usage**

```ts
lobpcg(A: LinearOperatorLike, X: ReadonlyArray<readonly number[]> | DenseMatrix, opts?: LobpcgOptions): LobpcgResult
```

**See Also:** [`eigsSparse`](../e-f/eigsSparse.md) · [`expmMultiply`](../e-f/expmMultiply.md) · [`funmMultiplyKrylov`](../e-f/funmMultiplyKrylov.md) · [`onenormest`](../o/onenormest.md)
<!-- END GENERATED -->

Locally optimal block preconditioned conjugate gradient eigensolver.

## Details

- `lobpcg(A, X, opts?)` computes eigenpairs of a Hermitian operator from the block start `X`, returning `{ eigenvalues, eigenvectors, converged, iterations, residualNorms }`.
- `opts.largest: false` seeks the smallest eigenvalues; `opts.B` solves the generalized problem, `opts.M` applies a preconditioner, and `opts.Y` lists constraint columns to orthogonalize away; `opts.tol` (default `1e-8`) and `opts.maxIter` control the loop.

## Options

- `opts.B` — SPD mass matrix for `A x = λ B x`.
- `opts.M` — preconditioner.
- `opts.Y` — constraint columns.
- `opts.largest` — seek largest when `true` (default), smallest when `false`.
- `opts.tol`, `opts.maxIter` — loop control.

## Examples

### Basic Examples

```ts
const r = lobpcg(
  [
    [2, 0],
    [0, 5],
  ],
  [[0], [1]]
);
r.eigenvalues[0]; // => 5
```

## See Also

[`eigsSparse`](../e-f/eigsSparse.md) handles nonsymmetric or shifted problems, and [`aslinearoperator`](../a-b/aslinearoperator.md) wraps matrix-free inputs.
