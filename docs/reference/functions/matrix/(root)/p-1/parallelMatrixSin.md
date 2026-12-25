# parallelMatrixSin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixSin(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md)
<!-- END GENERATED -->

Sine, element-wise for a matrix and scalar otherwise.

## Details

- Matrix input resolves through the worker pool to a `DenseMatrix`; a number falls back to `Math.sin` synchronously.

## Examples

### Basic Examples

```ts
parallelMatrixSin(0); // => 0
```

## See Also

[`parallelMatrixCos`](../p-1/parallelMatrixCos.md), [`parallelMatrixTan`](../p-2/parallelMatrixTan.md).
