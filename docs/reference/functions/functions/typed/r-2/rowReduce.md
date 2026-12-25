# rowReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/polynomial-rank.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/polynomial-rank.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rowReduce(AInput: NativeMatrixInput<number[][]>, tol?: f64): number[][]
rowReduce(AInput: ReadonlyArray<ReadonlyArray<number | Fraction>>): Fraction[][]
rowReduce(AInput: NativeMatrixInput<number[][]> | ReadonlyArray<ReadonlyArray<number | Fraction>>, tol?: f64): number[][] | Fraction[][]
```

**See Also:** [`characteristicPolynomial`](../c-1/characteristicPolynomial.md) · [`matrixRank`](../m-1/matrixRank.md)
<!-- END GENERATED -->

Reduced row echelon form over the rational numbers (exact `Fraction` arithmetic).

## Details

- `A` — Coordinate matrix.
- The reduction is exact, so integer-valued results return as decimal doubles of exact rationals.

## Examples

### Basic Examples

```ts
rowReduce([
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
]); // => [[1, 0, -1], [0, 1, 2], [0, 0, 0]]
```

## See Also

[`matrixRank`](../m-1/matrixRank.md) counts the pivots.
