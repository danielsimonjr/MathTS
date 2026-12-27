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

- `parallelIdentity(n)` returns a dense square matrix with ones on the main diagonal and zeros elsewhere. Construction is synchronous.
- Choose a nonnegative integer order. The dense storage limit of 100 million entries permits an order of at most 10,000.

## Examples

### Basic Examples

```ts
parallelIdentity(2).toArray(); // => [[1, 0], [0, 1]]
```

### Properties and Relations

The diagonal sum of an identity matrix equals its order.

```ts
parallelMatrixTrace(parallelIdentity(3)); // => 3
```

## See Also

[`parallelZeros`](../p-2/parallelZeros.md), [`parallelOnes`](../p-2/parallelOnes.md), [`parallelDiag`](../p-1/parallelDiag.md).
