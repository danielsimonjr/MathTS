# parallelMatrixCos

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixCos(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md)
<!-- END GENERATED -->

Cosine, element-wise for a matrix and scalar otherwise.

## Details

- Matrix input resolves through the worker pool to a `DenseMatrix` of the same shape; a number falls back to `Math.cos` synchronously, and the promise form is never used for it.

## Examples

### Basic Examples

```ts
parallelMatrixCos(0); // => 1
```

## See Also

[`parallelMatrixSin`](../p-1/parallelMatrixSin.md), [`parallelMatrixTan`](../p-2/parallelMatrixTan.md), [`parallelMatrixExp`](../p-1/parallelMatrixExp.md).
