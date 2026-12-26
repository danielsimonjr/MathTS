# laplaceCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdf-quantile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdf-quantile.ts)

**Surfaces:** functions export

**Usage**

```ts
laplaceCDF(x: number, mu?: number, b?: number) => number
```

**See Also:** [`betaCDF`](../a-b/betaCDF.md) · [`betaQuantile`](../a-b/betaQuantile.md) · [`cauchyCDF`](../c-e/cauchyCDF.md) · [`cauchyPDF`](../c-e/cauchyPDF.md) · [`cauchyQuantile`](../c-e/cauchyQuantile.md) · [`chiSquaredCDF`](../c-e/chiSquaredCDF.md) · [`chiSquaredQuantile`](../c-e/chiSquaredQuantile.md) · [`chiSquaredSF`](../c-e/chiSquaredSF.md)
<!-- END GENERATED -->

Laplace (double-exponential) CDF with location `mu` (default `0`) and scale `b` (default `1`).

## Details

- The law is symmetric about `mu`, so the probability there is one half. The positive scale `b` gives standard deviation `sqrt(2) * b`. A nonpositive scale gives NaN.

## Examples

### Basic Examples

```ts
laplaceCDF(1); // => 0.8160602794142788
```

## See Also

[`laplaceQuantile`](laplaceQuantile.md) and [`laplacePDF`](laplacePDF.md).
