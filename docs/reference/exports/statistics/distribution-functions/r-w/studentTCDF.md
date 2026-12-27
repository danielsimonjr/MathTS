# studentTCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdf-quantile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdf-quantile.ts)

**Surfaces:** functions export

**Usage**

```ts
studentTCDF(x: number, df: number) => number
```

**See Also:** [`betaCDF`](../a-b/betaCDF.md) · [`betaQuantile`](../a-b/betaQuantile.md) · [`cauchyCDF`](../c-e/cauchyCDF.md) · [`cauchyPDF`](../c-e/cauchyPDF.md) · [`cauchyQuantile`](../c-e/cauchyQuantile.md) · [`chiSquaredCDF`](../c-e/chiSquaredCDF.md) · [`chiSquaredQuantile`](../c-e/chiSquaredQuantile.md) · [`chiSquaredSF`](../c-e/chiSquaredSF.md)
<!-- END GENERATED -->

Student-t CDF with `df` degrees of freedom.

## Details

- The degrees of freedom `df` must be positive. The law is symmetric about zero, so the CDF there is one half. As `df` grows the CDF approaches the standard normal CDF.

## Examples

### Basic Examples

```ts
studentTCDF(1.5, 5); // => 0.9030481598787635
```

## See Also

[`studentTQuantile`](studentTQuantile.md) and [`studentTTwoSidedP`](studentTTwoSidedP.md).
