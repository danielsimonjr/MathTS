# parallelMatrixSquare

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixSquare(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](../p-1/parallelDiag.md) · [`parallelDotMultiply`](../p-1/parallelDotMultiply.md) · [`parallelIdentity`](../p-1/parallelIdentity.md) · [`parallelMatrix`](../p-1/parallelMatrix.md) · [`parallelMatrixAbs`](../p-1/parallelMatrixAbs.md) · [`parallelMatrixAdd`](../p-1/parallelMatrixAdd.md) · [`parallelMatrixColumn`](../p-1/parallelMatrixColumn.md)
<!-- END GENERATED -->

Square, element-wise for a matrix and scalar otherwise.

## Details

- Matrix input resolves through the worker pool to a `DenseMatrix`; a number falls back to the plain product synchronously.

## Examples

### Basic Examples

```ts
parallelMatrixSquare(6); // => 36
```

## See Also

[`parallelMatrixSqrt`](parallelMatrixSqrt.md), [`parallelMatrixAbs`](../p-1/parallelMatrixAbs.md).
