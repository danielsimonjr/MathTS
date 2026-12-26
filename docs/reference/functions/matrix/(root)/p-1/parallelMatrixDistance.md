# parallelMatrixDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixDistance(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md)
<!-- END GENERATED -->

Euclidean distance between two flat matrices (the 2-norm of the difference).

## Details

- Both `DenseMatrix, DenseMatrix` and `Float64Array, Float64Array` forms run through the worker pool and resolve to one number.
- The distance pairs matching shapes and lengths; the pooled kernel reads the flat row-major entries.

## Examples

### Basic Examples

```ts
await initializeParallelMatrix();
let result;
try {
  result = await parallelMatrixDistance(Float64Array.of(0, 0), Float64Array.of(3, 4));
} finally {
  await terminateParallelMatrix();
}
result; // => 5
```

## See Also

[`parallelMatrixNorm`](../p-1/parallelMatrixNorm.md), [`parallelMatrixDot`](../p-1/parallelMatrixDot.md).
