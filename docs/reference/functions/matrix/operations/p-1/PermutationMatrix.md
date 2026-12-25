# PermutationMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/mathematica-builders.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/mathematica-builders.ts)

**Surfaces:** functions export

**Usage**

```ts
PermutationMatrix(perm: SpecialMatrixVectorInput): number[][]
```

**See Also:** [`BlockLowerTriangularMatrix`](../a-b/BlockLowerTriangularMatrix.md) · [`BlockUpperTriangularMatrix`](../a-b/BlockUpperTriangularMatrix.md) · [`CauchyMatrix`](../c-1/CauchyMatrix.md) · [`HermitianMatrix`](../f-h/HermitianMatrix.md) · [`JordanMatrix`](../i-j/JordanMatrix.md) · [`LowerTriangularMatrix`](../l/LowerTriangularMatrix.md) · [`OrthogonalMatrix`](../n-o/OrthogonalMatrix.md) · [`ReflectionMatrix`](../q-r/ReflectionMatrix.md)
<!-- END GENERATED -->

Build a permutation matrix from a permutation list.

## Details

- `PermutationMatrix(perm)` builds the `n × n` 0-1 orthogonal matrix with a `1` at row `i`, column according to the entry: a list of `{1, …, n}` entries (Wolfram convention) puts `1` at `P[i][perm[i]-1]`, and a list of `{0, …, n-1}` entries at `P[i][perm[i]]`, detected from the value range.

## Options

- None.

## Examples

### Basic Examples

```ts
PermutationMatrix([2, 1]); // => [[0, 1], [1, 0]]
```

## See Also

[`OrthogonalMatrix`](../n-o/OrthogonalMatrix.md) builds other orthogonal matrices, and [`colperm`](../c-1/colperm.md) returns permutation vectors.
