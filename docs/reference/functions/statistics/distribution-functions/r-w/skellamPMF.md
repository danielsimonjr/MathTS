# skellamPMF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/specialized-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/specialized-families.ts)

**Surfaces:** functions export

**Usage**

```ts
skellamPMF(k: number, mu1: number, mu2: number): number
```

**See Also:** [`gevCDF`](../f-k/gevCDF.md) · [`gevPDF`](../f-k/gevPDF.md) · [`inverseGammaCDF`](../f-k/inverseGammaCDF.md) · [`inverseGammaPDF`](../f-k/inverseGammaPDF.md) · [`nakagamiPDF`](../n-q/nakagamiPDF.md) · [`owensT`](../n-q/owensT.md) · [`ricePDF`](ricePDF.md) · [`skewNormalCDF`](skewNormalCDF.md)
<!-- END GENERATED -->

Skellam probability mass: the difference of two independent Poissons (`skellamPMF` parity).

## Details

- `e^(−(μ₁+μ₂))·(μ₁/μ₂)^(k/2)·I_{|k|}(2√(μ₁μ₂))`, evaluated through the noncentral chi-squared density of Johnson (1959) so large means do not overflow.
- Requires `μ₁, μ₂ > 0` (throws otherwise): a NaN `k` gives NaN and a non-integer `k` gives 0.

## Examples

### Basic Examples

```ts
skellamPMF(1, 2, 3); // => 0.1220155629699651
```

## See Also

[`pdtr`](../n-q/pdtr.md) is the Poisson CDF of each arm.
