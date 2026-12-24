# laplaceQuantile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdf-quantile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdf-quantile.ts)

**Surfaces:** functions export

**Usage**

```ts
laplaceQuantile(p: number, mu?: number, b?: number) => number
```

**See Also:** [`betaCDF`](../a-b/betaCDF.md) · [`betaQuantile`](../a-b/betaQuantile.md) · [`cauchyCDF`](../c-e/cauchyCDF.md) · [`cauchyPDF`](../c-e/cauchyPDF.md) · [`cauchyQuantile`](../c-e/cauchyQuantile.md) · [`chiSquaredCDF`](../c-e/chiSquaredCDF.md) · [`chiSquaredQuantile`](../c-e/chiSquaredQuantile.md) · [`chiSquaredSF`](../c-e/chiSquaredSF.md)
<!-- END GENERATED -->

Laplace quantile (inverse CDF) with location `mu` (default `0`) and scale `b` (default `1`).

## Details

- Below the median `mu + b·ln(2p)`, above `mu − b·ln(2 − 2p)`.
- A probability outside `[0, 1]` or a non-positive scale returns NaN.

## Examples

### Basic Examples

```ts
laplaceQuantile(0.9); // => 1.6094379124341005
```

## See Also

[`laplaceCDF`](laplaceCDF.md).
