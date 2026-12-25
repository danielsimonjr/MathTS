# SymmetricMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/mathematica-builders.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/mathematica-builders.ts)

**Surfaces:** functions export

**Usage**

```ts
SymmetricMatrix(A: ComplexOrRealMatrixInput, mode?: SymmetryMode): number[][] | Complex[][]
```

**See Also:** [`BlockLowerTriangularMatrix`](../a-b/BlockLowerTriangularMatrix.md) · [`BlockUpperTriangularMatrix`](../a-b/BlockUpperTriangularMatrix.md) · [`CauchyMatrix`](../c-1/CauchyMatrix.md) · [`HermitianMatrix`](../f-h/HermitianMatrix.md) · [`JordanMatrix`](../i-j/JordanMatrix.md) · [`LowerTriangularMatrix`](../l/LowerTriangularMatrix.md) · [`OrthogonalMatrix`](../n-o/OrthogonalMatrix.md) · [`PermutationMatrix`](../p-1/PermutationMatrix.md)
<!-- END GENERATED -->

Build the symmetric matrix matching one triangle of the input.

## Details

- `SymmetricMatrix(A, mode?)` fills the opposite triangle from the one `mode` names: `'upper'` (default), `'lower'`, or `'symmetrized'` (the average of both, giving the symmetric part); the diagonal keeps its entries and complex inputs promote the result to `Complex` entries.

## Options

- `mode` — `'upper'` (default), `'lower'`, or `'symmetrized'`.

## Examples

### Basic Examples

```ts
SymmetricMatrix([
  [1, 2, 0],
  [3, 5, 6],
  [0, 8, 9],
]); // => [[1, 2, 0], [2, 5, 6], [0, 6, 9]]
```

## See Also

[`SymmetricMatrixQ`](SymmetricMatrixQ.md) tests the property, and [`HermitianMatrix`](../f-h/HermitianMatrix.md) conjugates.
