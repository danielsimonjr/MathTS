# truncatedNormalCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/specialized-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/specialized-families.ts)

**Surfaces:** functions export

**Usage**

```ts
truncatedNormalCDF(x: number, a: number, b: number, mu?: number, sigma?: number): number
```

**See Also:** [`gevCDF`](../f-k/gevCDF.md) · [`gevPDF`](../f-k/gevPDF.md) · [`inverseGammaCDF`](../f-k/inverseGammaCDF.md) · [`inverseGammaPDF`](../f-k/inverseGammaPDF.md) · [`nakagamiPDF`](../n-q/nakagamiPDF.md) · [`owensT`](../n-q/owensT.md) · [`ricePDF`](ricePDF.md) · [`skellamPMF`](skellamPMF.md)
<!-- END GENERATED -->

CDF of the normal law restricted to `[a, b]`.

## Details

- Defaults `mu = 0`, `sigma = 1`; `x <= a` gives 0 and `x >= b` gives 1.
- An interval below the mean is mirrored internally, so the tail form is always on the more precise side.
- A `sigma` that is not positive returns NaN and `a >= b` throws.

## Examples

### Basic Examples

```ts
truncatedNormalCDF(1, -1, 2); // => 0.8339775028579717
```

## See Also

[`truncatedNormalPDF`](truncatedNormalPDF.md).
