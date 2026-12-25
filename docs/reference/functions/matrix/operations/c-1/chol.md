# chol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/cholesky-ext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/cholesky-ext.ts)

**Surfaces:** package root

**Usage**

```ts
chol(A: DenseMatrix, triangle?: CholeskyTriangle): DenseMatrix
chol(A: LinalgMatrixInput, triangle?: CholeskyTriangle): number[][] | DenseMatrix
```

**See Also:** [`choFactor`](choFactor.md) · [`choSolve`](choSolve.md) · [`choSolveBanded`](choSolveBanded.md) · [`cho_factor`](cho_factor.md) · [`cho_solve`](cho_solve.md) · [`cho_solve_banded`](cho_solve_banded.md) · [`cholFlag`](cholFlag.md) · [`choleskyBanded`](choleskyBanded.md)
<!-- END GENERATED -->

The one-triangle Cholesky factor of a symmetric positive-definite matrix.

## Details

- `chol(A, triangle)` returns the upper factor `U` by default: `Uᵀ · U = A`. Pass `'lower'` to get the lower factor `L` with `L · Lᵀ = A`.
- `chol(A)` returns a plain nested array; it returns a `DenseMatrix` when `A` is a `DenseMatrix`.
- `chol` factors through [`cholesky`](../../bridge/c/cholesky.md) and throws when `A` is not symmetric positive definite.

## Examples

### Basic Examples

```ts
chol([
  [4, 12, -16],
  [12, 37, -43],
  [-16, -43, 98],
]); // => [[2, 6, -8], [0, 1, 5], [0, 0, 3]]
chol(
  [
    [25, 15],
    [15, 18],
  ],
  'lower'
); // => [[5, 0], [3, 3]]
```

## See Also

[`cholesky`](../../bridge/c/cholesky.md) returns both factors, and [`choleskyBanded`](choleskyBanded.md) factors a banded matrix.
