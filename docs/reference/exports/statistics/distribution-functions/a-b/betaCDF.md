# betaCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdf-quantile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdf-quantile.ts)

**Surfaces:** functions export

**Usage**

```ts
betaCDF(x: number, a: number, b: number) => number
```

**See Also:** [`betaQuantile`](betaQuantile.md) · [`cauchyCDF`](../c-e/cauchyCDF.md) · [`cauchyPDF`](../c-e/cauchyPDF.md) · [`cauchyQuantile`](../c-e/cauchyQuantile.md) · [`chiSquaredCDF`](../c-e/chiSquaredCDF.md) · [`chiSquaredQuantile`](../c-e/chiSquaredQuantile.md) · [`chiSquaredSF`](../c-e/chiSquaredSF.md) · [`fCDF`](../f-k/fCDF.md)
<!-- END GENERATED -->

Beta distribution CDF with shape parameters `a` and `b`.

## Details

- Delegates to the beta distribution object's `cdf`.
- Invalid shape parameters throw (the distribution constructor's contract), while a non-finite evaluation point gives NaN.

## Examples

### Basic Examples

```ts
betaCDF(0.5, 2, 3); // => 0.6875000000000008
```

## See Also

[`betaQuantile`](betaQuantile.md) inverts the CDF.
