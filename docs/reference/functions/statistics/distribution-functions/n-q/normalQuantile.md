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

- Delegates to the normal distribution's `quantile`.

## Examples

### Basic Examples

```ts
normalQuantile(0.975); // => 1.9599639845400538
normalQuantile(0.5, 2, 3); // => 2
```

## See Also

[`studentTQuantile`](../r-w/studentTQuantile.md) adds heavy tails, and `normalDist().quantile` the object form.
