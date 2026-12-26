# parallelRandom

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelRandom(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDiag`](../p-1/parallelDiag.md) · [`parallelDotMultiply`](../p-1/parallelDotMultiply.md) · [`parallelIdentity`](../p-1/parallelIdentity.md) · [`parallelMatrix`](../p-1/parallelMatrix.md) · [`parallelMatrixAbs`](../p-1/parallelMatrixAbs.md) · [`parallelMatrixAdd`](../p-1/parallelMatrixAdd.md) · [`parallelMatrixColumn`](../p-1/parallelMatrixColumn.md)
<!-- END GENERATED -->

Create a `rows x cols` matrix of uniform random entries.

## Details

- `parallelRandom(rows, cols)` fills a new dense matrix with successive values from `Math.random()`. Each entry is at least zero and strictly less than one.
- The two dimensions must be nonnegative integers. The result is available synchronously.

## Examples

### Basic Examples

```ts
const A = parallelRandom(2, 3);
parallelMatrixSize(A); // => [2, 3]
A.toFloat64Array().every((x) => x >= 0 && x < 1); // => true
```

## See Also

[`parallelMatrix`](../p-1/parallelMatrix.md), [`parallelZeros`](parallelZeros.md), [`parallelOnes`](parallelOnes.md).
