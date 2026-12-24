# inverseGammaPDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/specialized-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/specialized-families.ts)

**Surfaces:** functions export

**Usage**

```ts
inverseGammaPDF(x: number, alpha: number, beta: number): number
```

**See Also:** [`gevCDF`](gevCDF.md) · [`gevPDF`](gevPDF.md) · [`inverseGammaCDF`](inverseGammaCDF.md) · [`nakagamiPDF`](../n-q/nakagamiPDF.md) · [`owensT`](../n-q/owensT.md) · [`ricePDF`](../r-w/ricePDF.md) · [`skellamPMF`](../r-w/skellamPMF.md) · [`skewNormalCDF`](../r-w/skewNormalCDF.md)
<!-- END GENERATED -->

Inverse-gamma density with shape `alpha` and scale `beta`: `β^α x^(−α−1) e^(−β/x)/Γ(α)`.

## Details

- Requires positive `alpha`, `beta`; a NaN input gives NaN and `x <= 0` gives 0.
- The Poisson-weight saddle-point form keeps large-`alpha` values from cancelling.

## Examples

### Basic Examples

```ts
inverseGammaPDF(1.5, 2, 1); // => 0.15212359082447205
```

## See Also

[`inverseGammaCDF`](inverseGammaCDF.md).
