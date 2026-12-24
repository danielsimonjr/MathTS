# chiSquaredCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdf-quantile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdf-quantile.ts)

**Surfaces:** functions export

**Usage**

```ts
chiSquaredCDF(x: number, df: number) => number
```

**See Also:** [`betaCDF`](../a-b/betaCDF.md) · [`betaQuantile`](../a-b/betaQuantile.md) · [`cauchyCDF`](cauchyCDF.md) · [`cauchyPDF`](cauchyPDF.md) · [`cauchyQuantile`](cauchyQuantile.md) · [`chiSquaredQuantile`](chiSquaredQuantile.md) · [`chiSquaredSF`](chiSquaredSF.md) · [`fCDF`](../f-k/fCDF.md)
<!-- END GENERATED -->

Chi-squared CDF with `df` degrees of freedom.

## Details

- Delegates to the chi-squared distribution's `cdf`.
- A non-finite evaluation point gives NaN; an invalid `df` throws under the constructor contract.

## Examples

### Basic Examples

```ts
chiSquaredCDF(3, 1); // => 0.9167354833364509
```

## See Also

[`chiSquaredQuantile`](chiSquaredQuantile.md) and [`chiSquaredSF`](chiSquaredSF.md).
