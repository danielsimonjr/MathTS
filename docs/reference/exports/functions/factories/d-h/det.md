# det

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-03.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-03.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
det(A: number[][]): number
det(A: readonly number[][]): number
det(a: number[] | Matrix): number | BigNumber | Complex
det(a: unknown): number | BigNumber | Complex
```

**See Also:** [`count`](../a-c/count.md) · [`diag`](diag.md) · [`identity`](../i-l/identity.md) · [`kron`](../i-l/kron.md) · [`matrixFromColumns`](../m-r/matrixFromColumns.md) · [`matrixFromFunction`](../m-r/matrixFromFunction.md) · [`matrixFromRows`](../m-r/matrixFromRows.md) · [`ones`](../m-r/ones.md)
<!-- END GENERATED -->

Determinant of a square matrix.

## Details

- The result carries the datatype of the entries: a `number[][]` gives a `number`, a `BigNumber` matrix a `BigNumber`, and a `Complex` matrix a `Complex` (the determinant of a singular real matrix is `0`).
- Large numeric square matrices take an accelerated native `Float64Array` LU path; small, non-numeric and non-square-shaped-but-typed inputs run the pure factory path. A non-square input throws `RangeError` with the measured size.
- An empty first row throws (`Matrix must be square (size: [1, 0])`), matching the square check.

## Examples

### Basic Examples

```ts
det([
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 10],
]); // => -3
det([[5]]); // => 5
det([
  [1, 2],
  [2, 4],
]); // => 0
det(
  matrix([
    [bignumber(2), bignumber(1)],
    [bignumber(0), bignumber(3)],
  ])
).toString(); // => "6"
```

## See Also

[`inv`](../i-l/inv.md) inverts the matrix this function weighs, and [`diag`](diag.md) reads the diagonal whose product is the determinant of a triangular matrix.
