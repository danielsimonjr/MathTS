# parallelMatrixMin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixMin(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md)
<!-- END GENERATED -->

Minimum element of a matrix or array, or of two numbers.

## Details

- `DenseMatrix` and `Float64Array` resolve through the worker pool; plain arrays reduce synchronously; `number, number` falls back to `Math.min`.

## Examples

### Basic Examples

```ts
parallelMatrixMin(3, 9); // => 3
```

## See Also

[`parallelMatrixMax`](../p-1/parallelMatrixMax.md), [`parallelMatrixSum`](../p-2/parallelMatrixSum.md), [`parallelMatrixMean`](../p-1/parallelMatrixMean.md).
