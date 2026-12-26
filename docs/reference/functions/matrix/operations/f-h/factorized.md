# factorized

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-direct.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-direct.ts)

**Surfaces:** functions export

**Usage**

```ts
factorized(A: SparseMatrixInput, opts?: SpluOptions): { (b: readonly number[] | Float64Array, trans?: SparseSolveTrans): number[]; (b: ReadonlyArray<readonly number[]> | DenseMatrix | SparseMatrix, trans?: SparseSolveTrans): number[][]; (b: SparseRhs, trans?: SparseSolveTrans): number[] | number[][]; }
```

**See Also:** [`sparseExpm`](../s-1/sparseExpm.md) · [`sparseInv`](../s-2/sparseInv.md) · [`sparseMatrixPower`](../s-2/sparseMatrixPower.md) · [`spilu`](../s-2/spilu.md) · [`splu`](../s-2/splu.md) · [`spnorm`](../s-2/spnorm.md) · [`spsolve`](../s-2/spsolve.md) · [`spsolveTriangular`](../s-2/spsolveTriangular.md)
<!-- END GENERATED -->

Factor a sparse matrix once and reuse the LU solve.

## Details

- `factorized(A, opts?)` returns the LU factor solve function of `splu`, so `solve(b)` solves `A·x = b` reusing the factorization (the SciPy `splu(...).solve` idiom).

## Options

- None.

## Examples

### Basic Examples

```ts
const solve = factorized([
  [2, 0],
  [0, 3],
]);
solve([2, 3]); // => [1, 1]
```

## See Also

[`splu`](../s-2/splu.md) exposes the full factor object with the transposed and conjugated solves.
