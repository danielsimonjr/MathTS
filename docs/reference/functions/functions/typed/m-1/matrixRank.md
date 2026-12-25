# matrixRank

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/polynomial-rank.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/polynomial-rank.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
matrixRank(AInput: NativeMatrixInput<number[][]>, tol?: f64): i32
```

**See Also:** [`characteristicPolynomial`](../c-1/characteristicPolynomial.md) · [`rowReduce`](../r-2/rowReduce.md)
<!-- END GENERATED -->

Matrix rank by reduced row echelon form, or by singular values above `S.max() * max(m,n) * eps`.

## Details

- `A` — Coordinate matrix.

## Examples

### Basic Examples

```ts
matrixRank([
  [1, 2],
  [2, 4],
]); // => 1
matrixRank([
  [1, 0],
  [0, 1],
]); // => 2
```

## See Also

[`rowReduce`](../r-2/rowReduce.md) shows the pivots.
