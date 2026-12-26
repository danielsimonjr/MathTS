# dotPow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-06.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-06.ts)

**Surfaces:** functions export · expression scope

**Usage** (registered argument types)

```text
dotPow(DenseMatrix, DenseMatrix)
dotPow(Array, Array)
dotPow(Array, DenseMatrix)
dotPow(DenseMatrix, Array)
dotPow(SparseMatrix, SparseMatrix)
dotPow(DenseMatrix, SparseMatrix)
dotPow(Array, SparseMatrix)
dotPow(SparseMatrix, DenseMatrix)
dotPow(SparseMatrix, Array)
dotPow(DenseMatrix, any)
dotPow(any, DenseMatrix)
dotPow(Array, any)
dotPow(any, Array)
dotPow(SparseMatrix, any)
dotPow(any, SparseMatrix)
dotPow(number, number)
dotPow(Complex, Complex)
dotPow(BigNumber, BigNumber)
dotPow(bigint, bigint)
dotPow(Fraction, Fraction)
dotPow(Unit, number)
dotPow(Unit, BigNumber)
```

**See Also:** [`distance`](distance.md) · [`partitionSelect`](../m-r/partitionSelect.md) · [`qr`](../m-r/qr.md) · [`range`](../m-r/range.md)
<!-- END GENERATED -->

Element-wise power of two collections.

## Details

- `dotPow(A, B)` raises each entry to the power of the entry at the same position; a scalar on either side broadcasts against the other operand.
- The dispatch covers the numeric types, so complex bases compute through the complex power.

## Examples

### Basic Examples

```ts
dotPow([1, 2, 3], 2); // => [1,4,9]
dotPow(2, [1, 2, 3]); // => [2,4,8]
```

## See Also

[`pow`](../../../arithmetic/arith-dispatch/m-s/pow.md) is the scalar power of the dispatch layer, and [`distance`](distance.md) squares coordinate differences before summing them.
