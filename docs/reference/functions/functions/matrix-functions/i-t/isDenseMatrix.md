# isDenseMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/matrix-functions/shape/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/matrix-functions/shape/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
isDenseMatrix(x: unknown): x is DenseMatrix | NativeDenseMatrix
```

**See Also:** [`isCollection`](isCollection.md) · [`isMatrix`](isMatrix.md) · [`isSparseMatrix`](isSparseMatrix.md)

<!-- END GENERATED -->

True for a dense matrix of either matrix family.

## Details

- A boxed dense matrix is what `matrix()` returns; a native dense matrix is `DenseMatrix` from [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix). Both are dense in one of two storage layouts, and the predicate is `true` for both (#1878).
- A `number[][]` array is not a dense matrix, and neither is the result of `sparse()`. [`isMatrix`](isMatrix.md) is the guard for any matrix object of either family.
- The guard narrows its input, so code after an `isDenseMatrix(x)` branch can call `.map` and `.toArray` on either family.

## Examples

### Basic Examples

```ts
isDenseMatrix(
  matrix([
    [1, 2],
    [3, 4],
  ])
); // => true
isDenseMatrix(DenseMatrix.diagonal([2, 2], [1, 2])); // => true
isDenseMatrix([
  [1, 2],
  [3, 4],
]); // => false
isDenseMatrix(3); // => false
```

## See Also

[`isSparseMatrix`](isSparseMatrix.md) distinguishes the two matrix storages, and [`isMatrix`](isMatrix.md) is the family-wide guard.
