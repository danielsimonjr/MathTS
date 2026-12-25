# isSparseMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/matrix-functions/shape/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/matrix-functions/shape/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
isSparseMatrix(x: unknown): x is SparseMatrix | NativeSparseMatrix
```

**See Also:** [`isCollection`](isCollection.md) · [`isDenseMatrix`](isDenseMatrix.md) · [`isMatrix`](isMatrix.md)

<!-- END GENERATED -->

True for a sparse matrix of either matrix family.

## Details

- A boxed sparse matrix is what `sparse()` returns; a native sparse matrix is `SparseMatrix` from [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix). Both pass the predicate (#1878).
- A dense matrix, an array and a number each return `false`; any `number[][]` is dense data rather than a sparse object.
- The guard narrows its input, so a `true` branch can read the sparse structure (`forEachNonZero`, `size`) of either family.

## Examples

### Basic Examples

```ts
isSparseMatrix(
  sparse([
    [1, 2],
    [3, 4],
  ])
); // => true
isSparseMatrix(DenseMatrix.diagonal([2, 2], [1, 2])); // => false
isSparseMatrix([
  [1, 2],
  [3, 4],
]); // => false
isSparseMatrix(0); // => false
```

## See Also

[`isDenseMatrix`](isDenseMatrix.md) marks the other storage, and [`isMatrix`](isMatrix.md) is the family-wide guard.
