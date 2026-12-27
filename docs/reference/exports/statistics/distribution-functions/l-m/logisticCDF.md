# logisticCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdf-quantile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdf-quantile.ts)

**Surfaces:** functions export

**Usage**

```ts
logisticCDF(x: number, mu?: number, s?: number) => number
```

**See Also:** [`betaCDF`](../a-b/betaCDF.md) · [`betaQuantile`](../a-b/betaQuantile.md) · [`cauchyCDF`](../c-e/cauchyCDF.md) · [`cauchyPDF`](../c-e/cauchyPDF.md) · [`cauchyQuantile`](../c-e/cauchyQuantile.md) · [`chiSquaredCDF`](../c-e/chiSquaredCDF.md) · [`chiSquaredQuantile`](../c-e/chiSquaredQuantile.md) · [`chiSquaredSF`](../c-e/chiSquaredSF.md)
<!-- END GENERATED -->

Logistic CDF with location `mu` (default `0`) and scale `s` (default `1`).

## Details

- The log odds of the cumulative probability are `(x - mu) / s`. Thus `mu` is the median, and increasing `s` flattens the curve. A nonpositive scale gives NaN.

## Examples

### Basic Examples

```ts
logisticCDF(0); // => 0.5
```

## See Also

[`logisticQuantile`](logisticQuantile.md) and [`logisticPDF`](logisticPDF.md).
