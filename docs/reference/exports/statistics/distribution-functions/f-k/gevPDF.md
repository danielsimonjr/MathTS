# gevPDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/specialized-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/specialized-families.ts)

**Surfaces:** functions export

**Usage**

```ts
gevPDF(x: number, xi: number, mu?: number, sigma?: number): number
```

**See Also:** [`gevCDF`](gevCDF.md) · [`inverseGammaCDF`](inverseGammaCDF.md) · [`inverseGammaPDF`](inverseGammaPDF.md) · [`nakagamiPDF`](../n-q/nakagamiPDF.md) · [`owensT`](../n-q/owensT.md) · [`ricePDF`](../r-w/ricePDF.md) · [`skellamPMF`](../r-w/skellamPMF.md) · [`skewNormalCDF`](../r-w/skewNormalCDF.md)
<!-- END GENERATED -->

Generalized extreme value density with shape `xi`, location `mu` (default `0`), and scale `sigma` (default `1`).

## Details

- `t^(ξ+1)·e^(−t)/σ` over the support, with `t` as in [`gevCDF`](gevCDF.md); zero outside.
- A non-positive scale returns NaN.

## Examples

### Basic Examples

```ts
gevPDF(1, 0.5); // => 0.18997937434961618
```

## See Also

[`gevCDF`](gevCDF.md).
