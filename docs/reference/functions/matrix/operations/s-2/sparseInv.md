# sparseInv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-direct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-direct.ts)

**Surfaces:** functions export

**Usage**

```ts
sparseInv(A: SparseMatrixInput): SparseMatrix
```

**See Also:** [`factorized`](../e-f/factorized.md) · [`sparseExpm`](../s-1/sparseExpm.md) · [`sparseMatrixPower`](sparseMatrixPower.md) · [`spilu`](spilu.md) · [`splu`](splu.md) · [`spnorm`](spnorm.md) · [`spsolve`](spsolve.md) · [`spsolveTriangular`](spsolveTriangular.md)
<!-- END GENERATED -->

Sparse inverse of a square matrix through its LU factors.

## Details

- `sparseInv(A)` inverts a square sparse matrix column by column through `splu` and returns the `SparseMatrix` of the nonzero result entries; a singular input throws from the factorization.

## Options

- None.

## Examples

### Basic Examples

```ts
sparseInv([
  [2, 0],
  [0, 4],
]).toArray(); // => [[0.5, 0], [0, 0.25]]
```

## See Also

[`spsolve`](spsolve.md) solves with the same factorization, and [`sparseMatrixPower`](sparseMatrixPower.md) raises through the inverse.
