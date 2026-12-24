# skewNormalCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/specialized-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/specialized-families.ts)

**Surfaces:** functions export

**Usage**

```ts
skewNormalCDF(x: number, alpha: number, loc?: number, scale?: number): number
```

**See Also:** [`gevCDF`](../f-k/gevCDF.md) · [`gevPDF`](../f-k/gevPDF.md) · [`inverseGammaCDF`](../f-k/inverseGammaCDF.md) · [`inverseGammaPDF`](../f-k/inverseGammaPDF.md) · [`nakagamiPDF`](../n-q/nakagamiPDF.md) · [`owensT`](../n-q/owensT.md) · [`ricePDF`](ricePDF.md) · [`skellamPMF`](skellamPMF.md)
<!-- END GENERATED -->

Skew-normal CDF with shape `alpha`, location `loc` (default `0`), and scale `scale` (default `1`).

## Details

- Computed as `Φ(z) − 2T(z, α)` with Owen's T, evaluated through its log-space parts so the tail opposite the skew keeps digits.
- An infinite shape is the half-normal law on the side of its sign.
- A non-positive scale returns NaN.

## Examples

### Basic Examples

```ts
skewNormalCDF(1, 3); // => 0.6827457365707977
```

## See Also

[`owensT`](../n-q/owensT.md).
