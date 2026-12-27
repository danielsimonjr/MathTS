# parallelMatrixStd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixStd(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](../p-1/parallelDiag.md) · [`parallelDotMultiply`](../p-1/parallelDotMultiply.md) · [`parallelIdentity`](../p-1/parallelIdentity.md) · [`parallelMatrix`](../p-1/parallelMatrix.md) · [`parallelMatrixAbs`](../p-1/parallelMatrixAbs.md) · [`parallelMatrixAdd`](../p-1/parallelMatrixAdd.md) · [`parallelMatrixColumn`](../p-1/parallelMatrixColumn.md)
<!-- END GENERATED -->

Standard deviation of all elements of a matrix.

## Details

- `DenseMatrix` and `Float64Array` resolve through the pooled standard-deviation reduction (population, over the flat entries).
- For the mean and the variance together, [`parallelMatrixVariance`](parallelMatrixVariance.md) returns one record.

## Examples

### Basic Examples

```ts
await initializeParallelMatrix();
let result;
try {
  result = await parallelMatrixStd(parallelMatrix([[2, 4]]));
} finally {
  await terminateParallelMatrix();
}
result; // => 1
```

## See Also

[`parallelMatrixVariance`](parallelMatrixVariance.md), [`parallelMatrixMean`](../p-1/parallelMatrixMean.md), [`parallelMatrixNorm`](../p-1/parallelMatrixNorm.md).
