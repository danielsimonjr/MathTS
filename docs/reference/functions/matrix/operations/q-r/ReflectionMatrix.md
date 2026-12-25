# ReflectionMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/mathematica-builders.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/mathematica-builders.ts)

**Surfaces:** functions export

**Usage**

```ts
ReflectionMatrix(v: ComplexVectorInput): number[][] | Complex[][]
```

**See Also:** [`BlockLowerTriangularMatrix`](../a-b/BlockLowerTriangularMatrix.md) · [`BlockUpperTriangularMatrix`](../a-b/BlockUpperTriangularMatrix.md) · [`CauchyMatrix`](../c-1/CauchyMatrix.md) · [`HermitianMatrix`](../f-h/HermitianMatrix.md) · [`JordanMatrix`](../i-j/JordanMatrix.md) · [`LowerTriangularMatrix`](../l/LowerTriangularMatrix.md) · [`OrthogonalMatrix`](../n-o/OrthogonalMatrix.md) · [`PermutationMatrix`](../p-1/PermutationMatrix.md)
<!-- END GENERATED -->

Build the Householder-like reflection across the hyperplane normal to a vector.

## Details

- `ReflectionMatrix(v)` returns `I - 2·v·v† / (v†·v)` for a nonzero finite vector `v`; complex entries promote the result to `Complex` entries.
- A zero vector or an empty one throws.

## Options

- None.

## Examples

### Basic Examples

```ts
ReflectionMatrix([0, 1, 0]); // => [[1, 0, 0], [0, -1, 0], [0, 0, 1]]
```

## See Also

[`ScalingMatrix`](../s-1/ScalingMatrix.md) and [`ShearingMatrix`](../s-1/ShearingMatrix.md) build the other elementary transforms.
