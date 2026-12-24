# cauchyPDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdf-quantile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdf-quantile.ts)

**Surfaces:** functions export

**Usage**

```ts
cauchyPDF(x: number, x0?: number, gamma?: number) => number
```

**See Also:** [`betaCDF`](../a-b/betaCDF.md) · [`betaQuantile`](../a-b/betaQuantile.md) · [`cauchyCDF`](cauchyCDF.md) · [`cauchyQuantile`](cauchyQuantile.md) · [`chiSquaredCDF`](chiSquaredCDF.md) · [`chiSquaredQuantile`](chiSquaredQuantile.md) · [`chiSquaredSF`](chiSquaredSF.md) · [`fCDF`](../f-k/fCDF.md)
<!-- END GENERATED -->

Cauchy (Lorentz) density with location `x0` (default `0`) and scale `gamma` (default `1`).

## Details

- Peak height `1/(π·gamma)` at the location.
- A scale that is not positive returns NaN.

## Examples

### Basic Examples

```ts
cauchyPDF(0); // => 0.3183098861837907
```

## See Also

[`cauchyCDF`](cauchyCDF.md).
