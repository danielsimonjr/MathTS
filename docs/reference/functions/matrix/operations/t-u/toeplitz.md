# toeplitz

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matlab-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matlab-constructors.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
toeplitz(c: readonly number[] | Float64Array, r?: readonly number[] | Float64Array): number[][]
toeplitz(c: readonly Complex[], r?: readonly Complex[]): Complex[][]
toeplitz(c: DenseMatrix | SparseMatrix | BoxedMatrixLike, r?: ComplexVectorInput): DenseMatrix | SparseMatrix | BoxedMatrixLike | Complex[][]
toeplitz(c: ComplexVectorInput, r: DenseMatrix | SparseMatrix | BoxedMatrixLike): DenseMatrix | SparseMatrix | BoxedMatrixLike | Complex[][]
toeplitz(c: ComplexVectorInput, r?: ComplexVectorInput): ToeplitzResult
```

**See Also:** [`convolutionMatrix`](../c-2/convolutionMatrix.md) · [`convolution_matrix`](../c-2/convolution_matrix.md) · [`fiedlerCompanion`](../e-f/fiedlerCompanion.md) · [`fiedler_companion`](../e-f/fiedler_companion.md) · [`invpascal`](../g-i/invpascal.md) · [`magic`](../m-n/magic.md) · [`rosser`](../q-r/rosser.md) · [`wilkinson`](../v-w/wilkinson.md)
<!-- END GENERATED -->

Build a Toeplitz matrix from column (and optionally row) vectors.

## Details

- `toeplitz(c, r?)` returns the `m × n` matrix with `c[i - j]` below the diagonal and `r[j - i]` above it; omitting `r` mirrors `c` (Hermitian for complex, `r[0]` ignored as the corner takes `c[0]`).
- Real inputs give a real matrix; matrix-class inputs (`DenseMatrix`, sparse, boxed) return the same container class when both inputs carry no complex values.

## Options

- None.

## Examples

### Basic Examples

```ts
toeplitz([1, 2, 3]); // => [[1, 2, 3], [2, 1, 2], [3, 2, 1]]
```

### Scope

```ts
toeplitz([1, 2], [1, 0]); // => [[1, 0], [2, 1]]
```

## See Also

[`matmulToeplitz`](../m-n/matmulToeplitz.md) multiplies without building, and [`magic`](../m-n/magic.md) and [`wilkinson`](../v-w/wilkinson.md) build other named matrices.
