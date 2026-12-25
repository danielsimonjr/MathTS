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

- Returns `Promise<void>`; it calls the `terminate` of the shared `computePool`, so a later parallel dispatch starts a fresh pool.
- Call it at the end of a worker-backed phase; in a test suite that pairs [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) with this call, the pool stops twice for nothing when the next phase would have reused it.

## Examples

In a caller that awaits the promise (the doc-test does not await yet, so this page carries no `ts` example):

```ts
// await terminateParallelMatrix();
```

## See Also

[`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md), [`parallelMatrixAdd`](../p-1/parallelMatrixAdd.md).
