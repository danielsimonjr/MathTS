# ricePDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/specialized-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/specialized-families.ts)

**Surfaces:** functions export

**Usage**

```ts
ricePDF(x: number, nu: number, sigma: number): number
```

**See Also:** [`gevCDF`](../f-k/gevCDF.md) · [`gevPDF`](../f-k/gevPDF.md) · [`inverseGammaCDF`](../f-k/inverseGammaCDF.md) · [`inverseGammaPDF`](../f-k/inverseGammaPDF.md) · [`nakagamiPDF`](../n-q/nakagamiPDF.md) · [`owensT`](../n-q/owensT.md) · [`skellamPMF`](skellamPMF.md) · [`skewNormalCDF`](skewNormalCDF.md)
<!-- END GENERATED -->

Rice fading density with noncentrality `nu` and scale `sigma`.

## Details

- Computes `(x/σ²)·e^(−(x²+ν²)/(2σ²))·I₀(xν/σ²)` for `x ≥ 0`; zero below.
- The scaled Bessel `I₀` keeps `exp(−(x−ν)²/(2σ²))·I₀e` from overflowing at large `xν/σ²`.
- A NaN input, a negative `nu`, or a non-positive `sigma` gives NaN.

## Examples

### Basic Examples

```ts
ricePDF(1, 1, 1); // => 0.4657596075936404
```

## See Also

[`nakagamiPDF`](../n-q/nakagamiPDF.md).
