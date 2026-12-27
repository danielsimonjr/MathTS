# OrthogonalMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/mathematica-builders.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/mathematica-builders.ts)

**Surfaces:** functions export

**Usage**

```ts
OrthogonalMatrix(input: number | ComplexOrRealMatrixInput, seed?: number): number[][]
```

**See Also:** [`BlockLowerTriangularMatrix`](../a-b/BlockLowerTriangularMatrix.md) · [`BlockUpperTriangularMatrix`](../a-b/BlockUpperTriangularMatrix.md) · [`CauchyMatrix`](../c-1/CauchyMatrix.md) · [`HermitianMatrix`](../f-h/HermitianMatrix.md) · [`JordanMatrix`](../i-j/JordanMatrix.md) · [`LowerTriangularMatrix`](../l/LowerTriangularMatrix.md) · [`PermutationMatrix`](../p-1/PermutationMatrix.md) · [`ReflectionMatrix`](../q-r/ReflectionMatrix.md)
<!-- END GENERATED -->

Build a random orthogonal matrix or the orthogonal factor of one.

## Details

- `OrthogonalMatrix(n, seed?)` returns a random `n × n` orthogonal matrix from a seeded Gaussian generator and QR (a fixed default seed makes runs reproducible); `OrthogonalMatrix(A)` returns the nearest orthogonal matrix of `A` in the Frobenius norm for a square input, or the reduced-QR orthonormal columns for a tall input.
- Complex inputs are rejected; a `rows < cols` input throws.

## Options

- `seed` — seed for the random construction (default a fixed function of `n`).

## Examples

### Basic Examples

```ts
OrthogonalMatrix(0, 1); // => []
```

### Scope

```ts
OrthogonalMatrix([
  [3, 0],
  [0, 4],
]); // => [[1, 0], [0, 1]]
```

## See Also

[`OrthogonalMatrixQ`](OrthogonalMatrixQ.md) tests the property, and [`qr`](../../../functions/factories/m-r/qr.md) exposes the factorization itself.
