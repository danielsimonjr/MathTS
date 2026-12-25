# parallelMatrixDot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixDot(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md)
<!-- END GENERATED -->

Dot product of two flat or boxed vectors.

## Details

- `Float64Array, Float64Array` and `DenseMatrix, DenseMatrix` resolve through the worker pool to one number, in the flattened row-major order.
- `Array, Array` falls back to the synchronous sum over the shorter length.

## Examples

### Basic Examples

```ts
parallelMatrixDot([1, 2], [3, 4]); // => 11
```

## See Also

[`parallelMatrixNorm`](../p-1/parallelMatrixNorm.md), [`parallelMatrixDistance`](../p-1/parallelMatrixDistance.md).
