# zipfPMF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/specialized-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/specialized-families.ts)

**Surfaces:** functions export

**Usage**

```ts
zipfPMF(k: number, s: number, n: number): number
```

**See Also:** [`gevCDF`](../f-k/gevCDF.md) · [`gevPDF`](../f-k/gevPDF.md) · [`inverseGammaCDF`](../f-k/inverseGammaCDF.md) · [`inverseGammaPDF`](../f-k/inverseGammaPDF.md) · [`nakagamiPDF`](../n-q/nakagamiPDF.md) · [`owensT`](../n-q/owensT.md) · [`ricePDF`](../r-w/ricePDF.md) · [`skellamPMF`](../r-w/skellamPMF.md)
<!-- END GENERATED -->

Zipf probability mass on `{1..n}` with exponent `s`: `k^(−s)/H_{n,s}`.

## Details

- Zero for a non-integer or out-of-range `k`; `n` must be finite.
- The normalizing generalized harmonic number sums directly up to 100,000,000 terms and uses a compensated Euler-Maclaurin tail beyond, giving about `1e-13` relative accuracy for huge `n`.

## Examples

### Basic Examples

```ts
zipfPMF(2, 1.07, 10); // => 0.17316364035162465
```

## See Also

[`zipfianDist`](../../families/w-z/zipfianDist.md) builds the finite law. [`zipfDist`](../../families/w-z/zipfDist.md) uses infinitely many ranks and requires an exponent above 1.
