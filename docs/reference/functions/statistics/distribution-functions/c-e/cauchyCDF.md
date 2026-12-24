# cauchyCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdf-quantile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdf-quantile.ts)

**Surfaces:** functions export

**Usage**

```ts
cauchyCDF(x: number, x0?: number, gamma?: number) => number
```

**See Also:** [`betaCDF`](../a-b/betaCDF.md) · [`betaQuantile`](../a-b/betaQuantile.md) · [`cauchyPDF`](cauchyPDF.md) · [`cauchyQuantile`](cauchyQuantile.md) · [`chiSquaredCDF`](chiSquaredCDF.md) · [`chiSquaredQuantile`](chiSquaredQuantile.md) · [`chiSquaredSF`](chiSquaredSF.md) · [`fCDF`](../f-k/fCDF.md)
<!-- END GENERATED -->

Cauchy distribution CDF with location `x0` (default `0`) and scale `gamma` (default `1`).

## Details

- Computed with `atan2`, which keeps the relative precision of the lower tail.
- A scale that is not positive returns NaN.

## Examples

### Basic Examples

```ts
cauchyCDF(1); // => 0.75
```

## See Also

[`cauchyQuantile`](cauchyQuantile.md) and [`cauchyPDF`](cauchyPDF.md).
