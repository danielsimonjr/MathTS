# parallelMatrixTranspose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixTranspose(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](../p-1/parallelDiag.md) · [`parallelDotMultiply`](../p-1/parallelDotMultiply.md) · [`parallelIdentity`](../p-1/parallelIdentity.md) · [`parallelMatrix`](../p-1/parallelMatrix.md) · [`parallelMatrixAbs`](../p-1/parallelMatrixAbs.md) · [`parallelMatrixAdd`](../p-1/parallelMatrixAdd.md) · [`parallelMatrixColumn`](../p-1/parallelMatrixColumn.md)
<!-- END GENERATED -->

Transpose of a matrix through the worker pool.

## Details

- Resolves to a `cols x rows` `DenseMatrix`; a numeric input has no dispatch, so the pooled transpose is matrix-only.

## Examples

### Basic Examples

```ts
await initializeParallelMatrix();
let result;
try {
  result = await parallelMatrixTranspose(
    parallelMatrix([
      [1, 2, 3],
      [4, 5, 6],
    ])
  );
} finally {
  await terminateParallelMatrix();
}
result.toArray(); // => [[1, 4], [2, 5], [3, 6]]
```

## See Also

[`parallelMatrixRow`](../p-1/parallelMatrixRow.md), [`parallelMatrixColumn`](../p-1/parallelMatrixColumn.md).
