# initializeParallelMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
function initializeParallelMatrix(): Promise<void>;
```

**See Also:** [`parallelDiag`](../p-1/parallelDiag.md) · [`parallelDotMultiply`](../p-1/parallelDotMultiply.md) · [`parallelIdentity`](../p-1/parallelIdentity.md) · [`parallelMatrix`](../p-1/parallelMatrix.md) · [`parallelMatrixAbs`](../p-1/parallelMatrixAbs.md) · [`parallelMatrixAdd`](../p-1/parallelMatrixAdd.md) · [`parallelMatrixColumn`](../p-1/parallelMatrixColumn.md) · [`parallelMatrixCos`](../p-1/parallelMatrixCos.md)
<!-- END GENERATED -->

Initialize the shared worker pool behind the parallel matrix operations.

## Details

- Await initialization once before a group of operations. The functions share one pool and can also initialize it lazily on first use.
- After [`terminateParallelMatrix`](../t/terminateParallelMatrix.md), initialize explicitly before the next pooled operation.

## Examples

### Basic Examples

```ts
await initializeParallelMatrix();
let result;
try {
  result = await parallelMatrixSum(Float64Array.of(2, 4));
} finally {
  await terminateParallelMatrix();
}
result; // => 6
```

## See Also

[`terminateParallelMatrix`](../t/terminateParallelMatrix.md), [`parallelMatrix`](../p-1/parallelMatrix.md).
