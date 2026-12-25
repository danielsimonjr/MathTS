# parallelMatrixDivide

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelMatrixDivide(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md)
<!-- END GENERATED -->

Divide a matrix by a scalar, a scalar by a matrix, or two numbers element-wise.

## Details

- `DenseMatrix, number` divides through the pooled scale operation; `number, DenseMatrix` divides the scalar by every entry; `DenseMatrix, DenseMatrix` element-wise divides matching shapes.
- `number, number` falls back to plain `/`.

## Examples

### Basic Examples

```ts
parallelMatrixDivide(7, 2); // => 3.5
```

## See Also

[`parallelMatrixMultiply`](../p-1/parallelMatrixMultiply.md), [`parallelDotMultiply`](../p-1/parallelDotMultiply.md), [`parallelMatrixAdd`](../p-1/parallelMatrixAdd.md).
