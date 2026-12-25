# parallelMatrixDiagonal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixDiagonal(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md)
<!-- END GENERATED -->

Diagonal of a matrix, as a flat vector.

## Details

- Returns the matrix diagonal as a `Float64Array`-backed diagonal vector: the plain form reads the main diagonal and the one-argument form shifts, `k > 0` selecting above it.
- The result of a `n x n` matrix has `n - |k|` entries.

## Examples

### Basic Examples

```ts
Array.from(
  parallelMatrixDiagonal(
    parallelMatrix([
      [1, 2],
      [3, 4],
    ])
  )
); // => [1, 4]
Array.from(
  parallelMatrixDiagonal(
    parallelMatrix([
      [1, 2],
      [3, 4],
    ]),
    1
  )
); // => [2]
```

## See Also

[`parallelDiag`](../p-1/parallelDiag.md), [`parallelMatrixTrace`](../p-2/parallelMatrixTrace.md), [`parallelMatrixRow`](../p-1/parallelMatrixRow.md).
