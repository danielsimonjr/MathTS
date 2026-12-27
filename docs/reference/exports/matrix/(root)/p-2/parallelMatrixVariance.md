# parallelMatrixVariance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixVariance(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](../p-1/parallelDiag.md) · [`parallelDotMultiply`](../p-1/parallelDotMultiply.md) · [`parallelIdentity`](../p-1/parallelIdentity.md) · [`parallelMatrix`](../p-1/parallelMatrix.md) · [`parallelMatrixAbs`](../p-1/parallelMatrixAbs.md) · [`parallelMatrixAdd`](../p-1/parallelMatrixAdd.md) · [`parallelMatrixColumn`](../p-1/parallelMatrixColumn.md)
<!-- END GENERATED -->

Variance of all elements of a matrix, with the mean and deviation alongside.

## Details

- `DenseMatrix` and `Float64Array` resolve through the pooled reduction to `{ mean, variance, std }`, over the flat entries (population variance).

## Examples

### Basic Examples

```ts
await initializeParallelMatrix();
let result;
try {
  result = await parallelMatrixVariance(
    parallelMatrix([
      [1, 2],
      [3, 4],
    ])
  );
} finally {
  await terminateParallelMatrix();
}
result.mean; // => 2.5
result.variance; // => 1.25
result.std; // => 1.118033988749895
```

## See Also

[`parallelMatrixStd`](parallelMatrixStd.md), [`parallelMatrixMean`](../p-1/parallelMatrixMean.md), [`parallelMatrixSum`](parallelMatrixSum.md).
