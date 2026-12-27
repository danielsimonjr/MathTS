# inverseGammaCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/specialized-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/specialized-families.ts)

**Surfaces:** functions export

**Usage**

```ts
inverseGammaCDF(x: number, alpha: number, beta: number): number
```

**See Also:** [`gevCDF`](gevCDF.md) · [`gevPDF`](gevPDF.md) · [`inverseGammaPDF`](inverseGammaPDF.md) · [`nakagamiPDF`](../n-q/nakagamiPDF.md) · [`owensT`](../n-q/owensT.md) · [`ricePDF`](../r-w/ricePDF.md) · [`skellamPMF`](../r-w/skellamPMF.md) · [`skewNormalCDF`](../r-w/skewNormalCDF.md)
<!-- END GENERATED -->

Inverse-gamma CDF with shape `alpha` and scale `beta`: `Q(α, β/x)`.

## Details

- The regularized upper incomplete gamma, so far tails keep digits.
- Requires positive `alpha`, `beta`; `x <= 0` gives 0 and a NaN input gives NaN.

## Examples

### Basic Examples

```ts
inverseGammaCDF(2, 2, 1); // => 0.9097959895689501
```

## See Also

[`inverseGammaPDF`](inverseGammaPDF.md) and [`gammainccinv`](gammainccinv.md) inverts this form.
