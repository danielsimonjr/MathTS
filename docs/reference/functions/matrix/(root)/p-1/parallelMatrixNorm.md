# parallelMatrixNorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixNorm(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md)
<!-- END GENERATED -->

Frobenius norm of a matrix (the flat 2-norm).

## Details

- Dense and `Float64Array` forms resolve through the worker pool; plain arrays reduce synchronously.

## Examples

### Basic Examples

```ts
await initializeParallelMatrix();
let result;
try {
  result = await parallelMatrixNorm(parallelMatrix([[3], [4]]));
} finally {
  await terminateParallelMatrix();
}
result; // => 5
```

## See Also

[`parallelMatrixDot`](../p-1/parallelMatrixDot.md), [`parallelMatrixDistance`](../p-1/parallelMatrixDistance.md), [`parallelMatrixStd`](../p-2/parallelMatrixStd.md).
