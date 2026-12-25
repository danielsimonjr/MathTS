# parallelMatrixMultiply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixMultiply(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md)
<!-- END GENERATED -->

Matrix product or scale, through the worker pool.

## Details

- `DenseMatrix, DenseMatrix` computes the full matmul (`a.cols` must equal `b.rows`) and resolves to an `a.rows x b.cols` `DenseMatrix`.
- `DenseMatrix, number` scales the matrix; `number, DenseMatrix` is symmetric; `number, number` falls back to plain `*`.

## Examples

### Basic Examples

```ts
parallelMatrixMultiply(4, 5); // => 20
```

## See Also

[`parallelDotMultiply`](../p-1/parallelDotMultiply.md), [`parallelMatrixMatvec`](../p-1/parallelMatrixMatvec.md), [`parallelMatrixTranspose`](../p-2/parallelMatrixTranspose.md).
