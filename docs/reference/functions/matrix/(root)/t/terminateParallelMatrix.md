# terminateParallelMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
function terminateParallelMatrix(): Promise<void>;
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](../p-1/parallelDiag.md) · [`parallelDotMultiply`](../p-1/parallelDotMultiply.md) · [`parallelIdentity`](../p-1/parallelIdentity.md) · [`parallelMatrix`](../p-1/parallelMatrix.md) · [`parallelMatrixAbs`](../p-1/parallelMatrixAbs.md) · [`parallelMatrixAdd`](../p-1/parallelMatrixAdd.md) · [`parallelMatrixColumn`](../p-1/parallelMatrixColumn.md)
<!-- END GENERATED -->

Terminate the shared worker pool behind the parallel matrix operations.

## Details

- Wait for pending work to finish, then await termination once at the end of the batch.
- Later calls that need the pool fail until you call [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) again. Synchronous operations such as constructing a matrix still work.

## Examples

### Basic Examples

```ts
await initializeParallelMatrix();
await terminateParallelMatrix();
parallelIdentity(2).toArray(); // => [[1, 0], [0, 1]]
```

## See Also

[`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md), [`parallelMatrixAdd`](../p-1/parallelMatrixAdd.md).
