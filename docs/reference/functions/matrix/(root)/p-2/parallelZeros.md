# parallelZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelZeros(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](../p-1/parallelDiag.md) · [`parallelDotMultiply`](../p-1/parallelDotMultiply.md) · [`parallelIdentity`](../p-1/parallelIdentity.md) · [`parallelMatrix`](../p-1/parallelMatrix.md) · [`parallelMatrixAbs`](../p-1/parallelMatrixAbs.md) · [`parallelMatrixAdd`](../p-1/parallelMatrixAdd.md) · [`parallelMatrixColumn`](../p-1/parallelMatrixColumn.md)
<!-- END GENERATED -->

Create a `rows x cols` matrix of zeros.

## Details

- `parallelZeros(rows, cols)` synchronously allocates a dense matrix of the given size with every entry initialized to zero.
- Both dimensions must be nonnegative integers. A zero dimension is valid and gives an empty matrix with the requested shape.

## Examples

### Basic Examples

```ts
parallelZeros(2, 2).toArray(); // => [[0, 0], [0, 0]]
```

### Scope

An empty matrix can still retain its column count.

```ts
parallelMatrixSize(parallelZeros(0, 3)); // => [0, 3]
```

## See Also

[`parallelOnes`](parallelOnes.md), [`parallelIdentity`](../p-1/parallelIdentity.md), [`parallelMatrix`](../p-1/parallelMatrix.md).
