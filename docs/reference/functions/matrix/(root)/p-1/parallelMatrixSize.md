# parallelMatrixSize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixSize(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md)
<!-- END GENERATED -->

Dimensions of a matrix, a typed vector, or a nested array.

## Details

- A `DenseMatrix` gives `[rows, cols]`; a `Float64Array` gives `[length]`; a nested array gives the shape of the rectangular array.

## Examples

### Basic Examples

```ts
parallelMatrixSize(
  parallelMatrix([
    [1, 2],
    [3, 4],
  ])
); // => [2, 2]
parallelMatrixSize([[1], [2], [3]]); // => [3, 1]
```

## See Also

[`parallelMatrixSubset`](../p-2/parallelMatrixSubset.md), [`parallelMatrixRow`](../p-1/parallelMatrixRow.md).
