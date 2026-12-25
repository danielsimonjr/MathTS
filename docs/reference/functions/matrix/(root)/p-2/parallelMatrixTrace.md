# parallelMatrixTrace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixTrace(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](../p-1/parallelDiag.md) · [`parallelDotMultiply`](../p-1/parallelDotMultiply.md) · [`parallelIdentity`](../p-1/parallelIdentity.md) · [`parallelMatrix`](../p-1/parallelMatrix.md) · [`parallelMatrixAbs`](../p-1/parallelMatrixAbs.md) · [`parallelMatrixAdd`](../p-1/parallelMatrixAdd.md) · [`parallelMatrixColumn`](../p-1/parallelMatrixColumn.md)
<!-- END GENERATED -->

Trace of a matrix: the sum of its diagonal entries.

## Details

- Synchronous dispatch on the matrix `trace` primitive; no worker involvement.

## Examples

### Basic Examples

```ts
parallelMatrixTrace(
  parallelMatrix([
    [1, 2],
    [3, 4],
  ])
); // => 5
```

## See Also

[`parallelMatrixDiagonal`](../p-1/parallelMatrixDiagonal.md), [`parallelMatrixSum`](parallelMatrixSum.md).
