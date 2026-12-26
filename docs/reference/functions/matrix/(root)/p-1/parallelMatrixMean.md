# parallelMatrixMean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixMean(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md)
<!-- END GENERATED -->

Mean of all elements of a matrix or array.

## Details

- `DenseMatrix` and `Float64Array` resolve through the worker pool; a plain array reduces synchronously and returns `NaN` for the empty array.

## Examples

### Basic Examples

```ts
await initializeParallelMatrix();
let result;
try {
  result = await parallelMatrixMean(parallelMatrix([[2, 4]]));
} finally {
  await terminateParallelMatrix();
}
result; // => 3
```

## See Also

[`parallelMatrixSum`](../p-2/parallelMatrixSum.md), [`parallelMatrixVariance`](../p-2/parallelMatrixVariance.md), [`parallelMatrixStd`](../p-2/parallelMatrixStd.md).
