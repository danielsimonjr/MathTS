# parallelMatrixOuter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixOuter(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md)
<!-- END GENERATED -->

Outer product of two vectors.

## Details

- `Float64Array, Float64Array` resolves through the worker pool to an `a.length x b.length` `DenseMatrix`.
- `DenseMatrix, DenseMatrix` flattens both inputs first, so the output shape follows the flat lengths, not the matrix shapes.

## Examples

### Basic Examples

```ts
await initializeParallelMatrix();
let result;
try {
  result = await parallelMatrixOuter(Float64Array.of(1, 2), Float64Array.of(3, 4, 5));
} finally {
  await terminateParallelMatrix();
}
result.toArray(); // => [[3, 4, 5], [6, 8, 10]]
```

## See Also

[`parallelMatrixMatvec`](../p-1/parallelMatrixMatvec.md), [`parallelMatrixDot`](../p-1/parallelMatrixDot.md).
