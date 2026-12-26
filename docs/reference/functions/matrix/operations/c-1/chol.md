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

MATLAB-style Cholesky factor of a symmetric positive-definite matrix.

## Details

- `chol(A)` returns the upper-triangular factor `R` with `Rᵀ R = A` (MATLAB's default); `chol(A, 'lower')` returns the lower factor `L` with `L Lᵀ = A`.
- A `DenseMatrix` input gives a `DenseMatrix` factor; any other accepted matrix input (nested arrays, a packed square `Float64Array`, a `{ data, rows, cols }` descriptor) gives `number[][]`.
- A non-positive-definite input throws; the non-throwing variant with a `flag` is `cholFlag` (not on this package root, but in the same module).
- The triangle argument must be exactly `'upper'` or `'lower'`; anything else throws a `TypeError`.

## Examples

### Basic Examples

```ts
chol(
  parallelMatrix([
    [4, 0],
    [0, 9],
  ])
).toArray(); // => [[2, 0], [0, 3]]
chol(
  parallelMatrix([
    [4, 0],
    [0, 9],
  ]),
  'lower'
).toArray(); // => [[2, 0], [0, 3]]
chol(
  parallelMatrix([
    [4, 0],
    [0, 9],
  ]),
  'upper'
).toArray(); // => [[2, 0], [0, 3]]
```

## See Also

[`eig`](../e/eig.md), [`mpower`](../m/mpower.md), [`luSolve`](../l/luSolve.md).
