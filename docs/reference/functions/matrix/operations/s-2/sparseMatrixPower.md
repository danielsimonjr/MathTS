# sparseMatrixPower

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-direct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-direct.ts)

**Surfaces:** functions export

**Usage**

```ts
sparseMatrixPower(A: SparseMatrixInput, power: number): SparseMatrix
```

**See Also:** [`factorized`](../f-h/factorized.md) · [`sparseExpm`](../s-1/sparseExpm.md) · [`sparseInv`](sparseInv.md) · [`spilu`](spilu.md) · [`splu`](splu.md) · [`spnorm`](spnorm.md) · [`spsolve`](spsolve.md) · [`spsolveTriangular`](spsolveTriangular.md)
<!-- END GENERATED -->

Integer power of a sparse square matrix.

## Details

- `sparseMatrixPower(A, power)` computes `A^power` by binary squaring over sparse products; `power = 0` gives the identity and a negative power inverts first through `sparseInv`. The power must be an integer.

## Options

- None.

## Examples

### Basic Examples

```ts
sparseMatrixPower(
  [
    [2, 0],
    [0, 3],
  ],
  3
).toArray(); // => [[8, 0], [0, 27]]
```

## See Also

[`sparseInv`](sparseInv.md) inverts the base, and [`mpower`](../m/mpower.md)-style dense powers live in the bridge category.
