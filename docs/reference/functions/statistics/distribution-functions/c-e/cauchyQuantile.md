# cauchyQuantile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdf-quantile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdf-quantile.ts)

**Surfaces:** functions export

**Usage**

```ts
cauchyQuantile(p: number, x0?: number, gamma?: number) => number
```

**See Also:** [`betaCDF`](../a-b/betaCDF.md) · [`betaQuantile`](../a-b/betaQuantile.md) · [`cauchyCDF`](cauchyCDF.md) · [`cauchyPDF`](cauchyPDF.md) · [`chiSquaredCDF`](chiSquaredCDF.md) · [`chiSquaredQuantile`](chiSquaredQuantile.md) · [`chiSquaredSF`](chiSquaredSF.md) · [`fCDF`](../f-k/fCDF.md)
<!-- END GENERATED -->

Cauchy distribution quantile (inverse CDF) with location `x0` (default `0`) and scale `gamma` (default `1`).

## Details

- Near `p = 0` and `p = 1` the quantile is the cotangent of the small tail angle; only the middle band uses the tangent.
- A probability outside `[0, 1]` or a non-positive scale returns NaN.

## Examples

### Basic Examples

```ts
cauchyQuantile(0.75); // => 1
```

## See Also

[`cauchyCDF`](cauchyCDF.md).
