# characteristicPolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/polynomial-rank.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/polynomial-rank.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
characteristicPolynomial(AInput: NativeMatrixInput<number[][]>): number[]
```

**See Also:** [`matrixRank`](../m-1/matrixRank.md) · [`rowReduce`](../r-2/rowReduce.md)
<!-- END GENERATED -->

Characteristic polynomial coefficients of a square matrix (ascending power), by Faddeev-LeVerrier.

## Details

- `A` — Square matrix.
- The result is `det(A - lambda*I)` written ascending: `[c0, c1, ..., cn]`.

## Examples

### Basic Examples

```ts
characteristicPolynomial([
  [2, 1],
  [1, 2],
]); // => [3, -4, 1]
```

## See Also

[`matrixRank`](../m-1/matrixRank.md) and [`rowReduce`](../r-2/rowReduce.md) analyze the matrix.
