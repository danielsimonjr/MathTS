# parallelMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrix(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md) · [`parallelMatrixCos`](parallelMatrixCos.md)
<!-- END GENERATED -->

Create a `DenseMatrix` from a nested array, a size, or a size with flat data.

## Details

- `parallelMatrix(rows, cols)` gives a zeros matrix; `parallelMatrix(rows, cols, fill)` fills every entry with `fill`; `parallelMatrix(rows, cols, data)` packs the flat row-major `data` of that shape; `parallelMatrix(data)` builds from the nested array.
- Powers of two and rectangular arrays are accepted, so `shape` and `size` read back through [`parallelMatrixSize`](../p-1/parallelMatrixSize.md).
- A flat array given to the three-argument form must hold exactly `rows * cols` entries.

## Examples

### Basic Examples

```ts
parallelMatrix([
  [1, 2],
  [3, 4],
]).toArray(); // => [[1, 2], [3, 4]]
Array.from(
  parallelMatrix([
    [1, 2],
    [3, 4],
  ]).toFloat64Array()
); // => [1, 2, 3, 4]
```

## See Also

[`parallelZeros`](../p-2/parallelZeros.md), [`parallelOnes`](../p-2/parallelOnes.md), [`parallelRandom`](../p-2/parallelRandom.md).
