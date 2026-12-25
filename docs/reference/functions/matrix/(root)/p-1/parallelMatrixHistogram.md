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

- Resolves to `number[]`, one count per bin. `bins` sets the bin count; the three-argument form receives explicit `min` and `max` bounds, and the two-argument form reads them from the data.
- Vector (`Float64Array`) input and matrix (`DenseMatrix`) input share the pooled kernel.

## Examples

### Basic Examples

```ts
// const counts = await parallelMatrixHistogram(Float64Array.of(1, 2, 3, 4), 2);
// counts.join(','); // '2,2' over the range [1, 4]
```

## See Also

[`parallelMatrixMean`](../p-1/parallelMatrixMean.md), [`parallelMatrixMin`](../p-1/parallelMatrixMin.md), [`parallelMatrixMax`](../p-1/parallelMatrixMax.md).
