# parallelOnes

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelOnes(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](../p-1/parallelDiag.md) · [`parallelDotMultiply`](../p-1/parallelDotMultiply.md) · [`parallelIdentity`](../p-1/parallelIdentity.md) · [`parallelMatrix`](../p-1/parallelMatrix.md) · [`parallelMatrixAbs`](../p-1/parallelMatrixAbs.md) · [`parallelMatrixAdd`](../p-1/parallelMatrixAdd.md) · [`parallelMatrixColumn`](../p-1/parallelMatrixColumn.md)
<!-- END GENERATED -->

Create a `rows x cols` matrix of ones.

## Details

- `parallelOnes(rows, cols)` creates a `DenseMatrix` synchronously. Both dimensions must be nonnegative integers.
- Use `parallelOnes(n, 1)` for a column vector or `parallelOnes(1, n)` for a row vector. Both results remain two-dimensional.

## Examples

### Basic Examples

```ts
parallelOnes(1, 2).toArray(); // => [[1, 1]]
```

### Applications

Construct an intercept column for three observations.

```ts
parallelOnes(3, 1).toArray(); // => [[1], [1], [1]]
```

## See Also

[`parallelZeros`](parallelZeros.md), [`parallelIdentity`](../p-1/parallelIdentity.md), [`parallelMatrix`](../p-1/parallelMatrix.md).
