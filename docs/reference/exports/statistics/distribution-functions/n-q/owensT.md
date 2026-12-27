# owensT

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/specialized-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/specialized-families.ts)

**Surfaces:** functions export

**Usage**

```ts
owensT(h: number, a: number): number
```

**See Also:** [`gevCDF`](../f-k/gevCDF.md) · [`gevPDF`](../f-k/gevPDF.md) · [`inverseGammaCDF`](../f-k/inverseGammaCDF.md) · [`inverseGammaPDF`](../f-k/inverseGammaPDF.md) · [`nakagamiPDF`](nakagamiPDF.md) · [`ricePDF`](../r-w/ricePDF.md) · [`skellamPMF`](../r-w/skellamPMF.md) · [`skewNormalCDF`](../r-w/skewNormalCDF.md)
<!-- END GENERATED -->

Owen's T function, the bivariate-normal integral `T(h, a) = ∫₀ᵃ exp(−h²(1+x²)/2)/(2π(1+x²)) dx`.

## Details

- `T` is even in `h` and odd in `a`; `a = 0` returns 0.
- For `a > 1` the value comes from Owen's 1956 reflection identity, so a peaked integrand of width `1/h` is not missed by the quadrature.
- Closed form at an infinite `a`: `±(1 − Φ(|h|))/2`.

## Examples

### Basic Examples

```ts
owensT(1, 1); // => 0.06674188216570076
owensT(2, 3); // => 0.011375065971545096
```

## See Also

[`skewNormalCDF`](../r-w/skewNormalCDF.md) uses this integral in its tail form.
