# dotDivide

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-05.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-05.ts)

**Surfaces:** functions export · expression scope

**Usage** (registered argument types)

```text
dotDivide(DenseMatrix, DenseMatrix)
dotDivide(Array, Array)
dotDivide(Array, DenseMatrix)
dotDivide(DenseMatrix, Array)
dotDivide(SparseMatrix, SparseMatrix)
dotDivide(DenseMatrix, SparseMatrix)
dotDivide(Array, SparseMatrix)
dotDivide(SparseMatrix, DenseMatrix)
dotDivide(SparseMatrix, Array)
dotDivide(DenseMatrix, any)
dotDivide(any, DenseMatrix)
dotDivide(Array, any)
dotDivide(any, Array)
dotDivide(SparseMatrix, any)
dotDivide(any, SparseMatrix)
dotDivide(number, number)
dotDivide(Complex, Complex)
dotDivide(BigNumber, BigNumber)
dotDivide(bigint, bigint)
dotDivide(Fraction, Fraction)
dotDivide(Unit, number)
dotDivide(Unit, Complex)
dotDivide(Unit, Fraction)
dotDivide(Unit, BigNumber)
dotDivide(Unit, Unit)
dotDivide(number, Unit)
dotDivide(Fraction, Unit)
dotDivide(Complex, Unit)
dotDivide(BigNumber, Unit)
```

**See Also:** [`dotMultiply`](dotMultiply.md)
<!-- END GENERATED -->

Element-wise division of two collections of the same shape.

## Details

- `dotDivide(A, B)` divides entry by entry; scalars broadcast against an array, so `dotDivide(6, [1, 2, 3])` divides the scalar by every entry.
- A division by zero follows the IEEE rule entry-wise, so a zero denominator yields `Infinity` at that position while the rest of the array computes normally.

## Examples

### Basic Examples

```ts
dotDivide([1, 2, 3], [2, 1, 3]); // => [0.5,2,1]
dotDivide(6, [1, 2, 3]); // => [6,3,2]
```

## See Also

[`dotMultiply`](dotMultiply.md) is the product twin, and [`divideScalar`](divideScalar.md) is the scalar-only divider.
