# betaQuantile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdf-quantile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdf-quantile.ts)

**Surfaces:** functions export

**Usage**

```ts
betaQuantile(p: number, a: number, b: number) => number
```

**See Also:** [`betaCDF`](betaCDF.md) · [`cauchyCDF`](../c-e/cauchyCDF.md) · [`cauchyPDF`](../c-e/cauchyPDF.md) · [`cauchyQuantile`](../c-e/cauchyQuantile.md) · [`chiSquaredCDF`](../c-e/chiSquaredCDF.md) · [`chiSquaredQuantile`](../c-e/chiSquaredQuantile.md) · [`chiSquaredSF`](../c-e/chiSquaredSF.md) · [`fCDF`](../f-k/fCDF.md)
<!-- END GENERATED -->

Beta distribution quantile (inverse CDF) with shape parameters `a` and `b`.

## Details

- A probability outside `[0, 1]` and an invalid shape parameter give NaN or throw under the beta distribution's contract.

## Examples

### Basic Examples

```ts
betaQuantile(0.5, 2, 3); // => 0.38572756813239045
```

## See Also

[`betaCDF`](betaCDF.md).
