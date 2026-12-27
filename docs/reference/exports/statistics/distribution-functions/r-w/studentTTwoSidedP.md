# studentTTwoSidedP

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdf-quantile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdf-quantile.ts)

**Surfaces:** functions export

**Usage**

```ts
studentTTwoSidedP(t: number, df: number): number
```

**See Also:** [`betaCDF`](../a-b/betaCDF.md) · [`betaQuantile`](../a-b/betaQuantile.md) · [`cauchyCDF`](../c-e/cauchyCDF.md) · [`cauchyPDF`](../c-e/cauchyPDF.md) · [`cauchyQuantile`](../c-e/cauchyQuantile.md) · [`chiSquaredCDF`](../c-e/chiSquaredCDF.md) · [`chiSquaredQuantile`](../c-e/chiSquaredQuantile.md) · [`chiSquaredSF`](../c-e/chiSquaredSF.md)
<!-- END GENERATED -->

Two-sided p-value of a Student-t statistic (`scipy.stats.t.sf` two-sided parity).

## Details

- Computed directly in the tail as the regularized incomplete beta `I_{df/(df+t²)}(df/2, 1/2)`, so a steep regression's far-tail p-value keeps digits where `2·(1 − studentTCDF(|t|, df))` rounds to 0.
- A non-positive `df` or a NaN `t` returns NaN; an infinite `t` returns 0.

## Examples

### Basic Examples

```ts
studentTTwoSidedP(2, 10); // => 0.07338803477074037
```

## See Also

[`studentTCDF`](studentTCDF.md) is the one-sided CDF.
