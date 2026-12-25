# spsolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-direct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-direct.ts)

**Surfaces:** functions export

**Usage**

```ts
spsolve(A: SparseMatrixInput, b: readonly number[] | Float64Array, opts?: SpluOptions): number[]
spsolve(A: SparseMatrixInput, b: ReadonlyArray<readonly number[]> | DenseMatrix | SparseMatrix, opts?: SpluOptions): number[][]
spsolve(A: SparseMatrixInput, b: SparseRhs, opts?: SpluOptions): number[] | number[][]
```

**See Also:** [`factorized`](../e-f/factorized.md) · [`sparseExpm`](../s-1/sparseExpm.md) · [`sparseInv`](sparseInv.md) · [`sparseMatrixPower`](sparseMatrixPower.md) · [`spilu`](spilu.md) · [`splu`](splu.md) · [`spnorm`](spnorm.md) · [`spsolveTriangular`](spsolveTriangular.md)
<!-- END GENERATED -->

Solve a sparse square system with the exact LU factors.

## Details

- `spsolve(A, b, opts?)` factorizes `A` by `splu` and solves in one call; `b` may be a vector or a matrix of right-hand-side columns.

## Options

- `opts.permcSpec`, `opts.diagPivotThresh` — the Splu ordering and pivot options.

## Examples

### Basic Examples

```ts
spsolve(
  [
    [2, 0],
    [0, 3],
  ],
  [2, 3]
); // => [1, 1]
```

## See Also

[`spsolveTriangular`](spsolveTriangular.md) skips the factorization for triangular systems, and [`splu`](splu.md) keeps the factor object.
