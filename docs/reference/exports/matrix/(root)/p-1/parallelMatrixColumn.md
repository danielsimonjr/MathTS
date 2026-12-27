# parallelMatrixColumn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixColumn(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixCos`](parallelMatrixCos.md)
<!-- END GENERATED -->

One column of a matrix as a column matrix.

## Details

- `parallelMatrixColumn(A, index)` copies the selected entries into a new `A.rows × 1` dense matrix. Each row of the result holds one value.
- Columns are numbered from zero. An index outside the column range raises a `RangeError`.

## Examples

### Basic Examples

```ts
parallelMatrixColumn(
  parallelMatrix([
    [1, 2],
    [3, 4],
  ]),
  0
).toArray(); // => [[1], [3]]
```

## See Also

[`parallelMatrixRow`](../p-1/parallelMatrixRow.md), [`parallelMatrixDiagonal`](../p-1/parallelMatrixDiagonal.md), [`parallelMatrixSubset`](../p-2/parallelMatrixSubset.md).
