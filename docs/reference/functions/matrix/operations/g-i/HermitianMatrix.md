# HermitianMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/mathematica-builders.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/mathematica-builders.ts)

**Surfaces:** functions export

**Usage**

```ts
HermitianMatrix(A: ComplexOrRealMatrixInput, mode?: SymmetryMode): number[][] | Complex[][]
```

**See Also:** [`BlockLowerTriangularMatrix`](../a-b/BlockLowerTriangularMatrix.md) · [`BlockUpperTriangularMatrix`](../a-b/BlockUpperTriangularMatrix.md) · [`CauchyMatrix`](../c-1/CauchyMatrix.md) · [`JordanMatrix`](../j-l/JordanMatrix.md) · [`LowerTriangularMatrix`](../j-l/LowerTriangularMatrix.md) · [`OrthogonalMatrix`](../o/OrthogonalMatrix.md) · [`PermutationMatrix`](../p-1/PermutationMatrix.md) · [`ReflectionMatrix`](../q-r/ReflectionMatrix.md)
<!-- END GENERATED -->

Build the Hermitian matrix matching one triangle of the input.

## Details

- `HermitianMatrix(A, mode?)` fills the opposite triangle so the result satisfies `out[j][i] = conj(out[i][j])` — the diagonal keeps its real part only. A real input behaves exactly like [`SymmetricMatrix`](../s-1/SymmetricMatrix.md).
- `mode` picks the triangle copied: `'upper'` (default), `'lower'`, or `'symmetrized'` (the average of both, giving the Hermitian part).

## Options

- `mode` — `'upper'` (default), `'lower'`, or `'symmetrized'`.

## Examples

### Basic Examples

```ts
const m = HermitianMatrix([
  [2, new Complex(1, 2), 0],
  [0, 3, 0],
  [0, 0, 4],
]);
m[0][1].im; // => 2
m[1][0].im; // => -2
```

## See Also

[`HermitianMatrixQ`](HermitianMatrixQ.md) tests the property, and [`SymmetricMatrix`](../s-1/SymmetricMatrix.md) is the real variant.
