# normalQuantile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdf-quantile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdf-quantile.ts)

**Surfaces:** functions export

**Usage**

```ts
normalQuantile(p: number, mu?: number, sigma?: number) => number
```

**See Also:** [`betaCDF`](../a-b/betaCDF.md) · [`betaQuantile`](../a-b/betaQuantile.md) · [`cauchyCDF`](../c-e/cauchyCDF.md) · [`cauchyPDF`](../c-e/cauchyPDF.md) · [`cauchyQuantile`](../c-e/cauchyQuantile.md) · [`chiSquaredCDF`](../c-e/chiSquaredCDF.md) · [`chiSquaredQuantile`](../c-e/chiSquaredQuantile.md) · [`chiSquaredSF`](../c-e/chiSquaredSF.md)
<!-- END GENERATED -->

Standard (or general) normal quantile (inverse CDF) with location `mu` (default `0`) and scale `sigma` (default `1`).

## Details

- For an interior probability `p`, multiply the standard normal quantile by `sigma` and add `mu`. The median is always `mu`, regardless of the positive standard deviation.

## Examples

### Basic Examples

```ts
normalQuantile(0.975); // => 1.9599639845400538
normalQuantile(0.5, 2, 3); // => 2
```

## See Also

[`studentTQuantile`](../r-w/studentTQuantile.md) adds heavy tails. [`normalDist`](../../families/n-o/normalDist.md) provides a quantile method on the distribution object.
