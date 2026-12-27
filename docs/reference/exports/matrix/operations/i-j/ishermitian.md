# ishermitian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/matrix-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/matrix-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
ishermitian(A: ComplexOrRealMatrixInput, skewOrTol?: SkewFlag | number, tol?: number): boolean
```

**See Also:** [`AntihermitianMatrixQ`](../a-b/AntihermitianMatrixQ.md) · [`AntisymmetricMatrixQ`](../a-b/AntisymmetricMatrixQ.md) · [`DiagonalMatrixQ`](../d/DiagonalMatrixQ.md) · [`DiagonalizableMatrixQ`](../d/DiagonalizableMatrixQ.md) · [`HermitianMatrixQ`](../f-h/HermitianMatrixQ.md) · [`IndefiniteMatrixQ`](IndefiniteMatrixQ.md) · [`LowerTriangularMatrixQ`](../l/LowerTriangularMatrixQ.md) · [`NegativeDefiniteMatrixQ`](../n-o/NegativeDefiniteMatrixQ.md)
<!-- END GENERATED -->

Test whether a matrix equals its conjugate transpose.

## Details

- `ishermitian(A, skewOrTol?, tol?)` returns `true` for `A = A†` within the tolerance; `skewOrTol: 'skew'` runs the skew-Hermitian check `A = -A†` instead.
- The default tolerance `0` is exact; a number argument sets it absolutely.

## Options

- `skewOrTol` — `'skew'` flag or numeric tolerance.
- `tol` — tolerance when the second argument carried the skew flag.

## Examples

### Basic Examples

```ts
ishermitian([
  [2, 2],
  [2, 4],
]); // => true
ishermitian(
  [
    [0, 2],
    [-2, 0],
  ],
  'skew'
); // => true
```

## See Also

[`HermitianMatrixQ`](../f-h/HermitianMatrixQ.md) is the Mathematica spelling, and [`issymmetric`](issymmetric.md) drops the conjugation.
