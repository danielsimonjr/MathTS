# chiSquaredQuantile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdf-quantile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdf-quantile.ts)

**Surfaces:** functions export

**Usage**

```ts
chiSquaredQuantile(p: number, df: number) => number
```

**See Also:** [`betaCDF`](../a-b/betaCDF.md) · [`betaQuantile`](../a-b/betaQuantile.md) · [`cauchyCDF`](cauchyCDF.md) · [`cauchyPDF`](cauchyPDF.md) · [`cauchyQuantile`](cauchyQuantile.md) · [`chiSquaredCDF`](chiSquaredCDF.md) · [`chiSquaredSF`](chiSquaredSF.md) · [`fCDF`](../f-k/fCDF.md)
<!-- END GENERATED -->

Chi-squared quantile (inverse CDF) with `df` degrees of freedom.

## Details

- Delegates to the chi-squared distribution's `quantile`.
- A probability outside `[0, 1]` gives NaN; an invalid `df` throws under the constructor contract.

## Examples

### Basic Examples

```ts
chiSquaredQuantile(0.95, 1); // => 3.8414588206941263
```

## See Also

[`chiSquaredCDF`](chiSquaredCDF.md).
