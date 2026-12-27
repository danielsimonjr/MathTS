# parallelUnaryMinus

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelUnaryMinus(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](../p-1/parallelDiag.md) · [`parallelDotMultiply`](../p-1/parallelDotMultiply.md) · [`parallelIdentity`](../p-1/parallelIdentity.md) · [`parallelMatrix`](../p-1/parallelMatrix.md) · [`parallelMatrixAbs`](../p-1/parallelMatrixAbs.md) · [`parallelMatrixAdd`](../p-1/parallelMatrixAdd.md) · [`parallelMatrixColumn`](../p-1/parallelMatrixColumn.md)
<!-- END GENERATED -->

Negation, element-wise for a matrix and scalar otherwise.

## Details

- `DenseMatrix` resolves through the pooled negation; `Float64Array` resolves to a `Float64Array`; a number falls back to the unary minus synchronously.

## Examples

### Basic Examples

```ts
parallelUnaryMinus(7); // => -7
```

## See Also

[`parallelMatrixSubtract`](parallelMatrixSubtract.md), [`parallelMatrixAbs`](../p-1/parallelMatrixAbs.md).
