# gammaCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdf-quantile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdf-quantile.ts)

**Surfaces:** functions export

**Usage**

```ts
gammaCDF(x: number, shape: number, rate?: number | GammaDistOptions) => number
```

**See Also:** [`betaCDF`](../a-b/betaCDF.md) · [`betaQuantile`](../a-b/betaQuantile.md) · [`cauchyCDF`](../c-e/cauchyCDF.md) · [`cauchyPDF`](../c-e/cauchyPDF.md) · [`cauchyQuantile`](../c-e/cauchyQuantile.md) · [`chiSquaredCDF`](../c-e/chiSquaredCDF.md) · [`chiSquaredQuantile`](../c-e/chiSquaredQuantile.md) · [`chiSquaredSF`](../c-e/chiSquaredSF.md)
<!-- END GENERATED -->

Gamma CDF with shape `k` and rate `rate` (the scale's inverse; default `1`).

## Details

- The third argument also accepts the gamma distribution options object in place of a plain rate.
- The NaN contract is plain-scalar: a non-finite argument returns NaN, unlike the distribution constructor that throws.

## Examples

### Basic Examples

```ts
gammaCDF(2, 2, 1); // => 0.5939941502901617
```

## See Also

[`gammaQuantile`](gammaQuantile.md).
