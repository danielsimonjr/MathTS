# CauchyMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/mathematica-builders.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/mathematica-builders.ts)

**Surfaces:** functions export

**Usage**

```ts
CauchyMatrix(x: ComplexVectorInput, y?: ComplexVectorInput): number[][] | Complex[][]
```

**See Also:** [`BlockLowerTriangularMatrix`](../a-b/BlockLowerTriangularMatrix.md) · [`BlockUpperTriangularMatrix`](../a-b/BlockUpperTriangularMatrix.md) · [`HermitianMatrix`](../g-i/HermitianMatrix.md) · [`JordanMatrix`](../j-l/JordanMatrix.md) · [`LowerTriangularMatrix`](../j-l/LowerTriangularMatrix.md) · [`OrthogonalMatrix`](../o/OrthogonalMatrix.md) · [`PermutationMatrix`](../p-1/PermutationMatrix.md) · [`ReflectionMatrix`](../q-r/ReflectionMatrix.md)
<!-- END GENERATED -->

Build a Cauchy matrix `1 / (x[i] + y[j])` from two vectors.

## Details

- `CauchyMatrix(x, y?)` returns the `m × n` matrix with entry `1 / (x[i] + y[j])`; omitting `y` reuses `x` for both vectors.
- A zero denominator `x[i] + y[j] = 0` throws; any complex entry promotes the whole result to `Complex` entries.
- Both vectors must hold finite numbers.

## Options

- None.

## Examples

### Basic Examples

```ts
CauchyMatrix([1, 2], [3, 4]); // => [[0.25, 0.2], [0.2, 0.16666666666666666]]
```

### Scope

```ts
CauchyMatrix([1, 2]); // => [[0.5, 0.3333333333333333], [0.3333333333333333, 0.25]]
```

## See Also

[`toeplitz`](../t-u/toeplitz.md) builds the other classic structured matrix, and [`sparseBmat`](../s-1/sparseBmat.md) builds a sparse Cauchy-like basis matrix.
