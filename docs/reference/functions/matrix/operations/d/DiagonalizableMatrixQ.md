# DiagonalizableMatrixQ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
DiagonalizableMatrixQ(A: ComplexOrRealMatrixInput, tol?: number): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](DiagonalMatrixQ.md) · [`HermitianMatrixQ`](../g-i/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](../g-i/IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../j-l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](../m-n/NegativeDefiniteMatrixQ.md) · [`NegativeSemidefiniteMatrixQ`](../m-n/NegativeSemidefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether a matrix is diagonalizable over the complex numbers.

## Details

- `DiagonalizableMatrixQ(A, tol?)` returns `true` when `A` has a full eigenbasis: for each eigenvalue, the geometric multiplicity (kernel dimension of `A - λI`) equals its algebraic multiplicity.
- The test reads the complex eigenstructure; the input must be square and finite.

## Options

- `tol` — comparison tolerance for the kernel-rank test.

## Examples

### Basic Examples

```ts
DiagonalizableMatrixQ([
  [2, 1],
  [1, 2],
]); // => true
DiagonalizableMatrixQ([
  [2, 1],
  [0, 2],
]); // => false
```

## See Also

[`JordanDecomposition`](../j-l/JordanDecomposition.md) produces the Jordan form that makes the defect visible, and [`eigvals`](../e-f/eigvals.md) lists the eigenvalues.
