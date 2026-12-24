# chiSquaredSF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdf-quantile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdf-quantile.ts)

**Surfaces:** functions export

**Usage**

```ts
chiSquaredSF(x: number, df: number) => number
```

**See Also:** [`betaCDF`](../a-b/betaCDF.md) · [`betaQuantile`](../a-b/betaQuantile.md) · [`cauchyCDF`](cauchyCDF.md) · [`cauchyPDF`](cauchyPDF.md) · [`cauchyQuantile`](cauchyQuantile.md) · [`chiSquaredCDF`](chiSquaredCDF.md) · [`chiSquaredQuantile`](chiSquaredQuantile.md) · [`fCDF`](../f-k/fCDF.md)
<!-- END GENERATED -->

Chi-squared survival function `P(X > x)` with `df` degrees of freedom.

## Details

- Computed directly in the tail as the regularized upper incomplete gamma `Q(df/2, x/2)`, so a far tail keeps digits where `1 − chiSquaredCDF` rounds to 0.
- `x <= 0` returns 1; a non-finite input or non-positive `df` returns NaN.

## Examples

### Basic Examples

```ts
chiSquaredSF(20, 1); // => 0.000007744216431044098
```

## See Also

[`chiSquaredCDF`](chiSquaredCDF.md).
