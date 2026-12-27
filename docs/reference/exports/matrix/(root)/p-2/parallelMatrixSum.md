# parallelMatrixSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixSum(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](../p-1/parallelDiag.md) · [`parallelDotMultiply`](../p-1/parallelDotMultiply.md) · [`parallelIdentity`](../p-1/parallelIdentity.md) · [`parallelMatrix`](../p-1/parallelMatrix.md) · [`parallelMatrixAbs`](../p-1/parallelMatrixAbs.md) · [`parallelMatrixAdd`](../p-1/parallelMatrixAdd.md) · [`parallelMatrixColumn`](../p-1/parallelMatrixColumn.md)
<!-- END GENERATED -->

Sum of all elements of a matrix or array.

## Details

- `DenseMatrix` and `Float64Array` resolve through the worker pool; a plain array reduces synchronously.

## Examples

### Basic Examples

```ts
await initializeParallelMatrix();
let result;
try {
  result = await parallelMatrixSum(
    parallelMatrix([
      [1, 2],
      [3, 4],
    ])
  );
} finally {
  await terminateParallelMatrix();
}
result; // => 10
```

## See Also

[`parallelMatrixMean`](../p-1/parallelMatrixMean.md), [`parallelMatrixTrace`](parallelMatrixTrace.md), [`parallelMatrixStd`](parallelMatrixStd.md).
