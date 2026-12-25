# parallelDotMultiply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelDotMultiply(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md) · [`parallelMatrixCos`](parallelMatrixCos.md)
<!-- END GENERATED -->

Element-wise (Hadamard) product of two matrices.

## Details

- `DenseMatrix, DenseMatrix` runs through the worker pool and resolves to the shared shape; shapes must match or the call throws.
- `Float64Array, Float64Array` resolves to a `Float64Array`; `number, number` falls back to the plain product.

## Examples

### Basic Examples

```ts
parallelDotMultiply(3, 5); // => 15
```

## See Also

[`parallelMatrixMultiply`](../p-1/parallelMatrixMultiply.md), [`parallelMatrixDot`](../p-1/parallelMatrixDot.md), [`parallelMatrixDivide`](../p-1/parallelMatrixDivide.md).
