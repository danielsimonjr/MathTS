# parallelDiag

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/parallel-matrix.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/parallel-matrix.ts)

**Surfaces:** package root

**Usage**

```ts
parallelDiag(...args: unknown[]): unknown
```

**See Also:** [`initializeParallelMatrix`](../d-l/initializeParallelMatrix.md) · [`parallelDotMultiply`](parallelDotMultiply.md) · [`parallelIdentity`](parallelIdentity.md) · [`parallelMatrix`](parallelMatrix.md) · [`parallelMatrixAbs`](parallelMatrixAbs.md) · [`parallelMatrixAdd`](parallelMatrixAdd.md) · [`parallelMatrixColumn`](parallelMatrixColumn.md) · [`parallelMatrixCos`](parallelMatrixCos.md)
<!-- END GENERATED -->

Create a square diagonal matrix from a vector of diagonal values.

## Details

- `parallelDiag(values)` builds the `n x n` matrix whose diagonal holds the entries of `values` and every other entry is zero.
- Both a plain array and a `Float64Array` are accepted.

## Examples

### Basic Examples

```ts
parallelDiag([3, 5, 7]).toArray(); // => [[3, 0, 0], [0, 5, 0], [0, 0, 7]]
```

## See Also

[`parallelIdentity`](../p-1/parallelIdentity.md), [`parallelMatrixDiagonal`](../p-1/parallelMatrixDiagonal.md), [`parallelMatrix`](../p-1/parallelMatrix.md).
