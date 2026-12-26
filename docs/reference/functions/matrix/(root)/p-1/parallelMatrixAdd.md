# parallelMatrixAdd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixAdd(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md) · [`parallelMatrixCos`](parallelMatrixCos.md)
<!-- END GENERATED -->

Add two matrices, a matrix and a scalar, or two numbers.

## Details

- `DenseMatrix, DenseMatrix` dispatches through the worker pool and resolves to a `DenseMatrix` of the shared shape; mismatched shapes throw with both shapes named.
- `DenseMatrix, number` adds the scalar to every entry; `number, DenseMatrix` is symmetric; `number, number` falls back to plain `+`.
- `Float64Array, Float64Array` resolves to a `Float64Array`.

## Examples

### Basic Examples

```ts
await initializeParallelMatrix();
let result;
try {
  result = await parallelMatrixAdd(parallelMatrix([[3, 4]]), 5);
} finally {
  await terminateParallelMatrix();
}
result.toArray(); // => [[8, 9]]
```

## See Also

[`parallelMatrixSubtract`](../p-2/parallelMatrixSubtract.md), [`parallelMatrixMultiply`](../p-1/parallelMatrixMultiply.md), [`parallelDotMultiply`](../p-1/parallelDotMultiply.md).
