# skewNormalPDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/specialized-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/specialized-families.ts)

**Surfaces:** functions export

**Usage**

```ts
skewNormalPDF(x: number, alpha: number, loc?: number, scale?: number): number
```

**See Also:** [`gevCDF`](../f-k/gevCDF.md) · [`gevPDF`](../f-k/gevPDF.md) · [`inverseGammaCDF`](../f-k/inverseGammaCDF.md) · [`inverseGammaPDF`](../f-k/inverseGammaPDF.md) · [`nakagamiPDF`](../n-q/nakagamiPDF.md) · [`owensT`](../n-q/owensT.md) · [`ricePDF`](ricePDF.md) · [`skellamPMF`](skellamPMF.md)
<!-- END GENERATED -->

Skew-normal density with shape `alpha`, location `loc` (default `0`), and scale `scale` (default `1`).

## Details

- Computes `2φ(z)Φ(αz)/scale` with `z = (x − loc)/scale`.
- A non-positive scale returns NaN.

## Examples

### Basic Examples

```ts
skewNormalPDF(1, 3); // => 0.48328817742880575
```

## See Also

[`skewNormalCDF`](skewNormalCDF.md).
