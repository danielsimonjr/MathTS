# parallelMatrixAbs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixAbs(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md) · [`parallelMatrixCos`](parallelMatrixCos.md)
<!-- END GENERATED -->

Absolute value, element-wise for a matrix and scalar otherwise.

## Details

- Matrix input (in-flight through the worker pool): the promise resolves to a `DenseMatrix` of the same shape whose entries are the absolute values.
- `Float64Array` input resolves to a `Float64Array`; a number falls back to `Math.abs` synchronously.

## Examples

### Basic Examples

```ts
parallelMatrixAbs(-4); // => 4
```

## See Also

[`parallelMatrixSqrt`](../p-2/parallelMatrixSqrt.md), [`parallelMatrixSquare`](../p-2/parallelMatrixSquare.md), [`parallelUnaryMinus`](../p-2/parallelUnaryMinus.md).
