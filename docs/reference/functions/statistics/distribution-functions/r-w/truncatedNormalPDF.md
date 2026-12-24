# truncatedNormalPDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/specialized-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/specialized-families.ts)

**Surfaces:** functions export

**Usage**

```ts
truncatedNormalPDF(x: number, a: number, b: number, mu?: number, sigma?: number): number
```

**See Also:** [`gevCDF`](../f-k/gevCDF.md) · [`gevPDF`](../f-k/gevPDF.md) · [`inverseGammaCDF`](../f-k/inverseGammaCDF.md) · [`inverseGammaPDF`](../f-k/inverseGammaPDF.md) · [`nakagamiPDF`](../n-q/nakagamiPDF.md) · [`owensT`](../n-q/owensT.md) · [`ricePDF`](ricePDF.md) · [`skellamPMF`](skellamPMF.md)
<!-- END GENERATED -->

Density of the normal law restricted to `[a, b]` (`truncated normal` parity).

## Details

- Defaults `mu = 0`, `sigma = 1`; a `sigma` that is not positive returns NaN and `a >= b` throws.
- Returns `0` outside the interval.
- The computation scales every mass by `exp(ref²/2)` at the point `ref` nearest the mean, so a far interval does not underflow.

## Examples

### Basic Examples

```ts
truncatedNormalPDF(0, -1, 2); // => 0.4873502384695308
```

## See Also

[`truncatedNormalCDF`](truncatedNormalCDF.md) and [`truncatedNormalMean`](truncatedNormalMean.md).
