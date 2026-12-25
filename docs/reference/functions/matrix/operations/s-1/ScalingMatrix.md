# ScalingMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/mathematica-builders.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/mathematica-builders.ts)

**Surfaces:** functions export

**Usage**

```ts
ScalingMatrix(s: SpecialMatrixVectorInput | number, v?: SpecialMatrixVectorInput): number[][]
```

**See Also:** [`BlockLowerTriangularMatrix`](../a-b/BlockLowerTriangularMatrix.md) · [`BlockUpperTriangularMatrix`](../a-b/BlockUpperTriangularMatrix.md) · [`CauchyMatrix`](../c-1/CauchyMatrix.md) · [`HermitianMatrix`](../f-h/HermitianMatrix.md) · [`JordanMatrix`](../i-j/JordanMatrix.md) · [`LowerTriangularMatrix`](../l/LowerTriangularMatrix.md) · [`OrthogonalMatrix`](../n-o/OrthogonalMatrix.md) · [`PermutationMatrix`](../p-1/PermutationMatrix.md)
<!-- END GENERATED -->

Build the diagonal scaling matrix of a vector of factors.

## Details

- `ScalingMatrix([s1, ..., sn])` returns the diagonal matrix `diag(s1, ..., sn)`; `ScalingMatrix(s, v)` scales by the factor `s` along the nonzero direction `v` and fixes its orthogonal complement, as `I + (s-1)·v·vᵀ / (vᵀ·v)`.
- A scalar `s` without `v` throws (the single-argument form requires the factor list).

## Options

- None.

## Examples

### Basic Examples

```ts
ScalingMatrix([2, 3]); // => [[2, 0], [0, 3]]
```

## See Also

[`ShearingMatrix`](ShearingMatrix.md) and [`ReflectionMatrix`](../q-r/ReflectionMatrix.md) build the other elementary transforms.
