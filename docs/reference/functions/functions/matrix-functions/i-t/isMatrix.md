# isMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/matrix-functions/shape/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/matrix-functions/shape/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
isMatrix(x: unknown): x is Matrix | NativeMatrix<number>
```

**See Also:** [`isCollection`](isCollection.md) · [`isDenseMatrix`](isDenseMatrix.md) · [`isSparseMatrix`](isSparseMatrix.md)

<!-- END GENERATED -->

True for a matrix of either matrix family.

## Details

- Native code has two matrix families: the boxed classes that `matrix()` and `sparse()` return (the mathjs storage layout the factory functions read) and the `DenseMatrix` / `SparseMatrix` classes of [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix). An earlier form of this predicate accepted only the boxed flags, so `isMatrix(DenseMatrix.diagonal([2, 2], [1, 2]))` was `false`; since #1878 it is `true` for both.
- The predicate checks the family flags, not the contents: a `number[][]` is not a matrix, and [`isCollection`](isCollection.md) is the guard that accepts arrays as well.
- The box-vs-native predicates of the factory layer (`factoryIsDenseMatrix` and friends) test the boxed flags only; they exist for the factory dispatch and stay as they are.

## Examples

### Basic Examples

```ts
isMatrix(
  matrix([
    [1, 2],
    [3, 4],
  ])
); // => true
isMatrix(DenseMatrix.diagonal([2, 2], [1, 2])); // => true
isMatrix([
  [1, 2],
  [3, 4],
]); // => false
isMatrix(5); // => false
```

## See Also

[`isDenseMatrix`](isDenseMatrix.md), [`isSparseMatrix`](isSparseMatrix.md) and [`isCollection`](isCollection.md) narrow the same inputs further.
