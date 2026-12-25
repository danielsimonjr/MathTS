# parallelIdentity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelIdentity(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](parallelDiag.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md) · [`parallelMatrixCos`](parallelMatrixCos.md)
<!-- END GENERATED -->

Create an `n x n` identity matrix.

## Details

- `parallelIdentity(n)` builds the identity of order `n`.

## Examples

### Basic Examples

```ts
parallelIdentity(2).toArray(); // => [[1, 0], [0, 1]]
```

## See Also

[`parallelZeros`](../p-2/parallelZeros.md), [`parallelOnes`](../p-2/parallelOnes.md), [`parallelDiag`](../p-1/parallelDiag.md).
