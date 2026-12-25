# spsolveTriangular

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-direct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-direct.ts)

**Surfaces:** functions export

**Usage**

```ts
spsolveTriangular(A: SparseMatrixInput, b: readonly number[] | Float64Array, opts?: SpsolveTriangularOptions): number[]
spsolveTriangular(A: SparseMatrixInput, b: ReadonlyArray<readonly number[]> | DenseMatrix | SparseMatrix, opts?: SpsolveTriangularOptions): number[][]
spsolveTriangular(A: SparseMatrixInput, b: SparseRhs, opts?: SpsolveTriangularOptions): number[] | number[][]
```

**See Also:** [`factorized`](../f-h/factorized.md) · [`sparseExpm`](../s-1/sparseExpm.md) · [`sparseInv`](sparseInv.md) · [`sparseMatrixPower`](sparseMatrixPower.md) · [`spilu`](spilu.md) · [`splu`](splu.md) · [`spnorm`](spnorm.md) · [`spsolve`](spsolve.md)
<!-- END GENERATED -->

Solve a triangular sparse system by direct substitution.

## Details

- `spsolveTriangular(A, b, opts?)` walks the stored structure to solve a triangular system without a factorization; `opts.lower` (default `true`) picks the triangle and `opts.unitDiagonal: true` skips dividing by the diagonal.

## Options

- `opts.lower` — read a lower-triangular system (default `true`).
- `opts.unitDiagonal` — assume an implicit unit diagonal.

## Examples

### Basic Examples

```ts
spsolveTriangular(
  [
    [2, 0],
    [1, 3],
  ],
  [4, 8]
); // => [2, 2]
```

## See Also

[`spsolve`](spsolve.md) handles the general case, and [`splu`](splu.md)'s triangular factors reuse this solver internally.
