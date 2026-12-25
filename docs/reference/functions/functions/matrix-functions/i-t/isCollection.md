# isCollection

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/matrix-functions/shape/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/matrix-functions/shape/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
isCollection(x: unknown): x is unknown[] | Matrix | NativeMatrix<number>
```

**See Also:** [`isDenseMatrix`](isDenseMatrix.md) · [`isMatrix`](isMatrix.md) · [`isSparseMatrix`](isSparseMatrix.md)

<!-- END GENERATED -->

True for an `Array` or a matrix of either matrix family.

## Details

- This is the guard for anything a collections-style function reads: a plain array, a matrix that `matrix()` or `sparse()` returned, or a `DenseMatrix` / `SparseMatrix` class instance of [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix) (#1878). Before the pair-of-families rule, `isCollection` of a matrix-package matrix was `false`.
- Scalars and objects other than arrays and matrices return `false`.
- The guard is the union of `Array.isArray` and [`isMatrix`](isMatrix.md), so both narrows are available after a `true` branch.

## Examples

### Basic Examples

```ts
isCollection([1, 2, 3]); // => true
isCollection([
  [1, 2],
  [3, 4],
]); // => true
isCollection(
  matrix([
    [1, 2],
    [3, 4],
  ])
); // => true
isCollection(5); // => false
```

## See Also

[`isMatrix`](isMatrix.md) accepts matrices only, and the dense and sparse guards [`isDenseMatrix`](isDenseMatrix.md) and [`isSparseMatrix`](isSparseMatrix.md) split the matrix result.
