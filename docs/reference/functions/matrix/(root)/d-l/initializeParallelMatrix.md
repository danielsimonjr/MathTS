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

- Returns `Promise<void>`; it calls the `initialize` of the shared `computePool`, so the first parallel dispatch afterwards reuses warm workers.
- Optional: every `parallelMatrix*` operation starts its own pool when called without the initialization.
- The matching shutdown is [`terminateParallelMatrix`](../t/terminateParallelMatrix.md).

## Examples

In a caller that awaits the promise (the doc-test does not await yet, so this page carries no `ts` example):

```ts
// await initializeParallelMatrix();
// await terminateParallelMatrix(); // pair the two, one per worker lifetime
```

## See Also

[`terminateParallelMatrix`](../t/terminateParallelMatrix.md), [`parallelMatrix`](../p-1/parallelMatrix.md).
