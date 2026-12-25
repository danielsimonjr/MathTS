# parallelMatrixSubset

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixSubset(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](../p-1/parallelDiag.md) · [`parallelDotMultiply`](../p-1/parallelDotMultiply.md) · [`parallelIdentity`](../p-1/parallelIdentity.md) · [`parallelMatrix`](../p-1/parallelMatrix.md) · [`parallelMatrixAbs`](../p-1/parallelMatrixAbs.md) · [`parallelMatrixAdd`](../p-1/parallelMatrixAdd.md) · [`parallelMatrixColumn`](../p-1/parallelMatrixColumn.md)
<!-- END GENERATED -->

One entry of a matrix, at a row and a column.

## Details

- `parallelMatrixSubset(A, row, col)` returns a number.

## Examples

### Basic Examples

```ts
parallelMatrixSubset(
  parallelMatrix([
    [1, 2],
    [3, 4],
  ]),
  1,
  1
); // => 4
```

## See Also

[`parallelMatrixSize`](../p-1/parallelMatrixSize.md), [`parallelMatrixRow`](../p-1/parallelMatrixRow.md), [`parallelMatrixColumn`](../p-1/parallelMatrixColumn.md).
