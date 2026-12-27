# parallelMatrixRow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixRow(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md)
<!-- END GENERATED -->

One row of a matrix as a row matrix.

## Details

- `parallelMatrixRow(A, index)` gives a `1 × A.cols` view that shares the storage of `A`. Use `toArray()` to copy the values into nested arrays.
- Rows are numbered from zero. An index outside the row range raises a `RangeError`.

## Examples

### Basic Examples

```ts
parallelMatrixRow(
  parallelMatrix([
    [1, 2],
    [3, 4],
  ]),
  1
).toArray(); // => [[3, 4]]
```

## See Also

[`parallelMatrixColumn`](../p-1/parallelMatrixColumn.md), [`parallelMatrixSubset`](../p-2/parallelMatrixSubset.md), [`parallelMatrixDiagonal`](../p-1/parallelMatrixDiagonal.md).
