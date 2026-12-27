# nakagamiPDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/specialized-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/specialized-families.ts)

**Surfaces:** functions export

**Usage**

```ts
nakagamiPDF(x: number, m: number, omega: number): number
```

**See Also:** [`gevCDF`](../f-k/gevCDF.md) · [`gevPDF`](../f-k/gevPDF.md) · [`inverseGammaCDF`](../f-k/inverseGammaCDF.md) · [`inverseGammaPDF`](../f-k/inverseGammaPDF.md) · [`owensT`](owensT.md) · [`ricePDF`](../r-w/ricePDF.md) · [`skellamPMF`](../r-w/skellamPMF.md) · [`skewNormalCDF`](../r-w/skewNormalCDF.md)
<!-- END GENERATED -->

Nakagami fading density with shape `m` and spread `omega`.

## Details

- Computes `2 m^m x^(2m−1) e^(−m x²/ω)/(Γ(m) ω^m)` for `x > 0`; zero at `x <= 0`.
- A NaN argument, a non-positive or infinite `m`, or a non-positive or infinite `omega` gives NaN.

## Examples

### Basic Examples

```ts
nakagamiPDF(0.5, 2, 1); // => 0.6065306597126345
```

## See Also

[`ricePDF`](../r-w/ricePDF.md) is the line-of-sight fading counterpart.
