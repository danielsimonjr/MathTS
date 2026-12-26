# fCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdf-quantile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdf-quantile.ts)

**Surfaces:** functions export

**Usage**

```ts
fCDF(x: number, d1: number, d2: number) => number
```

**See Also:** [`betaCDF`](../a-b/betaCDF.md) · [`betaQuantile`](../a-b/betaQuantile.md) · [`cauchyCDF`](../c-e/cauchyCDF.md) · [`cauchyPDF`](../c-e/cauchyPDF.md) · [`cauchyQuantile`](../c-e/cauchyQuantile.md) · [`chiSquaredCDF`](../c-e/chiSquaredCDF.md) · [`chiSquaredQuantile`](../c-e/chiSquaredQuantile.md) · [`chiSquaredSF`](../c-e/chiSquaredSF.md)
<!-- END GENERATED -->

F-distribution CDF with `d1` and `d2` degrees of freedom.

## Details

- For a ratio of independent chi-square variables each divided by its degrees of freedom, `d1` belongs to the numerator and `d2` to the denominator. Both must be positive.

## Examples

### Basic Examples

```ts
fCDF(1, 3, 10); // => 0.5676627969783062
```

## See Also

[`fQuantile`](fQuantile.md) and [`fSF`](fSF.md).
