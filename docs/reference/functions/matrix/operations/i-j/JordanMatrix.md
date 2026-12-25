# JordanMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/mathematica-builders.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/mathematica-builders.ts)

**Surfaces:** functions export

**Usage**

```ts
JordanMatrix(blocksOrLambda: readonly JordanBlockSpec[] | ScalarEntry, size?: number): number[][] | Complex[][]
```

**See Also:** [`BlockLowerTriangularMatrix`](../a-b/BlockLowerTriangularMatrix.md) · [`BlockUpperTriangularMatrix`](../a-b/BlockUpperTriangularMatrix.md) · [`CauchyMatrix`](../c-1/CauchyMatrix.md) · [`HermitianMatrix`](../f-h/HermitianMatrix.md) · [`LowerTriangularMatrix`](../l/LowerTriangularMatrix.md) · [`OrthogonalMatrix`](../n-o/OrthogonalMatrix.md) · [`PermutationMatrix`](../p-1/PermutationMatrix.md) · [`ReflectionMatrix`](../q-r/ReflectionMatrix.md)
<!-- END GENERATED -->

Build a Jordan block or a block-diagonal Jordan matrix.

## Details

- `JordanMatrix(lambda, size)` returns the `size × size` Jordan block with eigenvalue `lambda` on the diagonal and `1` on the superdiagonal.
- `JordanMatrix([[lambda1, size1], [lambda2, size2], ...])` stacks the blocks down the diagonal; a total size of `0` gives `[]`; any complex eigenvalue promotes the whole result to `Complex` entries.

## Options

- None.

## Examples

### Basic Examples

```ts
JordanMatrix(2, 2); // => [[2, 1], [0, 2]]
```

### Scope

```ts
JordanMatrix([
  [2, 1],
  [3, 2],
]); // => [[2, 0, 0], [0, 3, 1], [0, 0, 3]]
```

## See Also

[`JordanDecomposition`](JordanDecomposition.md) computes the full form, and [`SymbolicIdentityArray`](../s-1/SymbolicIdentityArray.md) builds the delta array of the identity.
