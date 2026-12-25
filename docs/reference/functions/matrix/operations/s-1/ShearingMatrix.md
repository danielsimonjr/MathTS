# ShearingMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/mathematica-builders.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/mathematica-builders.ts)

**Surfaces:** functions export

**Usage**

```ts
ShearingMatrix(theta: number, v: SpecialMatrixVectorInput, n: SpecialMatrixVectorInput): number[][]
```

**See Also:** [`BlockLowerTriangularMatrix`](../a-b/BlockLowerTriangularMatrix.md) · [`BlockUpperTriangularMatrix`](../a-b/BlockUpperTriangularMatrix.md) · [`CauchyMatrix`](../c-1/CauchyMatrix.md) · [`HermitianMatrix`](../g-i/HermitianMatrix.md) · [`JordanMatrix`](../j-l/JordanMatrix.md) · [`LowerTriangularMatrix`](../j-l/LowerTriangularMatrix.md) · [`OrthogonalMatrix`](../o/OrthogonalMatrix.md) · [`PermutationMatrix`](../p-1/PermutationMatrix.md)
<!-- END GENERATED -->

Build a shear transformation by an angle along a direction.

## Details

- `ShearingMatrix(theta, v, n)` builds the `n × n` shear `I + tan(theta) · v̂·n̂ᵀ` with `v̂` the normalized direction and `n̂` the normal (`v̂·n̂ = 0`), matching the Wolfram `ShearingMatrix[theta, v, n]` call.
- `theta` is a finite number, `v` and `n` nonzero finite vectors with an orthogonal product, and `n` a positive integer at least their length.

## Options

- None.

## Examples

### Basic Examples

```ts
ShearingMatrix(Math.PI / 4, [1, 0], [0, 1])[0]; // => [1, 1]
```

## See Also

[`ScalingMatrix`](ScalingMatrix.md) and [`ReflectionMatrix`](../q-r/ReflectionMatrix.md) build the other elementary transforms.
