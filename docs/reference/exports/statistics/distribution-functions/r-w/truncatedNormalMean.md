# truncatedNormalMean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/specialized-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/specialized-families.ts)

**Surfaces:** functions export

**Usage**

```ts
truncatedNormalMean(a: number, b: number, mu?: number, sigma?: number): number
```

**See Also:** [`gevCDF`](../f-k/gevCDF.md) · [`gevPDF`](../f-k/gevPDF.md) · [`inverseGammaCDF`](../f-k/inverseGammaCDF.md) · [`inverseGammaPDF`](../f-k/inverseGammaPDF.md) · [`nakagamiPDF`](../n-q/nakagamiPDF.md) · [`owensT`](../n-q/owensT.md) · [`ricePDF`](ricePDF.md) · [`skellamPMF`](skellamPMF.md)
<!-- END GENERATED -->

Mean of the normal law restricted to `[a, b]`.

## Details

- Defaults `mu = 0`, `sigma = 1`; computed tail-stably as `μ + σ(φ(α) − φ(β))/(Φ(β) − Φ(α))`, or by quadrature for narrow intervals where that difference cancels.
- A `sigma` that is not positive returns NaN and `a >= b` throws.

## Examples

### Basic Examples

```ts
truncatedNormalMean(-1, 2); // => 0.22963717909132905
```

## See Also

[`truncatedNormalCDF`](truncatedNormalCDF.md).
