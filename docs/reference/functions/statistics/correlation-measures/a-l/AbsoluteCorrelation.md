# AbsoluteCorrelation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
AbsoluteCorrelation(a: NumericSequence, b: NumericSequence): number
AbsoluteCorrelation(a: NumericMatrix2D, b?: NumericMatrix2D): number[][]
```

**See Also:** [`BlomqvistBeta`](BlomqvistBeta.md) · [`cholcov`](cholcov.md) · [`corrcov`](corrcov.md) · [`mldivide`](../m-w/mldivide.md) · [`mrdivide`](../m-w/mrdivide.md) · [`nearcorr`](../m-w/nearcorr.md) · [`partialcorr`](../m-w/partialcorr.md) · [`partialcorri`](../m-w/partialcorri.md)
<!-- END GENERATED -->

Uncentered second cross-moment (Wolfram `AbsoluteCorrelation`).

## Details

- `AbsoluteCorrelation(a, b)` is `(1/n) sum(a_i b_i)` for two vectors, `(1/n) A^T A` for one matrix and `(1/n) A^T B` for two matrices of equal rows.

## Examples

### Basic Examples

```ts
AbsoluteCorrelation([1, 2], [3, 4]); // => 5.5
AbsoluteCorrelation([
  [1, 2],
  [3, 4],
]); // => [[5, 7], [7, 10]]
```

## See Also

[`cov`](cov.md) centers the same products.
