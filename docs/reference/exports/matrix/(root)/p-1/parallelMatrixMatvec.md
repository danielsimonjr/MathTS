# parallelMatrixMatvec

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixMatvec(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md)
<!-- END GENERATED -->

Matrix-vector product through the worker pool.

## Details

- `DenseMatrix, DenseMatrix` accepts the vector as a column matrix (`cols` is 1) and resolves to an `m x 1` column matrix; a mismatched shape throws.
- `DenseMatrix, Float64Array` resolves to a `Float64Array`.

## Examples

### Basic Examples

```ts
await initializeParallelMatrix();
let result;
try {
  result = await parallelMatrixMatvec(
    parallelMatrix([
      [2, 0],
      [0, 3],
    ]),
    parallelMatrix([[1], [1]])
  );
} finally {
  await terminateParallelMatrix();
}
result.toArray(); // => [[2], [3]]
```

## See Also

[`parallelMatrixMultiply`](../p-1/parallelMatrixMultiply.md), [`parallelMatrixOuter`](../p-1/parallelMatrixOuter.md).
