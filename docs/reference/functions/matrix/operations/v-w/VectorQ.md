# VectorQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
VectorQ(expr: unknown, test?: (entry: unknown) => boolean): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../g-i/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](../g-i/IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../j-l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](../m-n/NegativeDefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether a value is a 1-D vector (optionally of entries passing a predicate).

## Details

- `VectorQ(expr, test?)` returns `true` for a 1-D array, numeric typed array of the accepted kinds, or single-axis boxed matrix; a nested container inside rejects the input. A `test` function must hold for every entry when given.

## Options

- None.

## Examples

### Basic Examples

```ts
VectorQ([1, 2, 3]); // => true
VectorQ([[1, 2]]); // => false
```

## See Also

[`SquareMatrixQ`](../s-1/SquareMatrixQ.md) tests the 2-D shape, and [`vec`](vec.md) flattens matrices.
