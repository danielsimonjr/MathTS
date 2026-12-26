# parallelMatrixHistogram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixHistogram(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md)
<!-- END GENERATED -->

Histogram of the matrix entries over equal-width bins.

## Details

- Resolves to `number[]`, one count per bin. `bins` sets the bin count; with two arguments the range comes from the data. For a `Float64Array`, pass `min` and `max` as the third and fourth arguments to fix the range.
- Vector (`Float64Array`) input and matrix (`DenseMatrix`) input share the pooled kernel.

## Examples

### Basic Examples

```ts
await initializeParallelMatrix();
let result;
try {
  result = await parallelMatrixHistogram(Float64Array.of(1, 2, 3, 4), 2, 1, 4);
} finally {
  await terminateParallelMatrix();
}
result; // => [2, 2]
```

## See Also

[`parallelMatrixMean`](../p-1/parallelMatrixMean.md), [`parallelMatrixMin`](../p-1/parallelMatrixMin.md), [`parallelMatrixMax`](../p-1/parallelMatrixMax.md).
