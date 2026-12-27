# logisticQuantile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdf-quantile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdf-quantile.ts)

**Surfaces:** functions export

**Usage**

```ts
logisticQuantile(p: number, mu?: number, s?: number) => number
```

**See Also:** [`betaCDF`](../a-b/betaCDF.md) · [`betaQuantile`](../a-b/betaQuantile.md) · [`cauchyCDF`](../c-e/cauchyCDF.md) · [`cauchyPDF`](../c-e/cauchyPDF.md) · [`cauchyQuantile`](../c-e/cauchyQuantile.md) · [`chiSquaredCDF`](../c-e/chiSquaredCDF.md) · [`chiSquaredQuantile`](../c-e/chiSquaredQuantile.md) · [`chiSquaredSF`](../c-e/chiSquaredSF.md)
<!-- END GENERATED -->

Logistic quantile (scaled logit) with location `mu` (default `0`) and scale `s` (default `1`).

## Details

- Near `p = 1/2` the logit is `2·atanh(2p − 1)`, which does not cancel digits; the outer band uses `ln(p/(1 − p))`.
- A probability outside `[0, 1]` or a non-positive scale returns NaN.

## Examples

### Basic Examples

```ts
logisticQuantile(0.9); // => 2.1972245773362196
```

## See Also

[`logisticCDF`](logisticCDF.md).
