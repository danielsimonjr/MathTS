# gevCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/specialized-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/specialized-families.ts)

**Surfaces:** functions export

**Usage**

```ts
gevCDF(x: number, xi: number, mu?: number, sigma?: number): number
```

**See Also:** [`gevPDF`](gevPDF.md) · [`inverseGammaCDF`](inverseGammaCDF.md) · [`inverseGammaPDF`](inverseGammaPDF.md) · [`nakagamiPDF`](../n-q/nakagamiPDF.md) · [`owensT`](../n-q/owensT.md) · [`ricePDF`](../r-w/ricePDF.md) · [`skellamPMF`](../r-w/skellamPMF.md) · [`skewNormalCDF`](../r-w/skewNormalCDF.md)
<!-- END GENERATED -->

Generalized extreme value CDF with shape `xi`, location `mu` (default `0`), and scale `sigma` (default `1`).

## Details

- `exp(−t)` with `t = (1 + ξz)^(−1/ξ)`; at `ξ = 0` the Gumbel limit `e^(−e^(−z))` applies.
- Outside the support the value is 0 (bounded above, `ξ > 0`) or 1 (bounded below, `ξ < 0`).
- A non-positive scale returns NaN.

## Examples

### Basic Examples

```ts
gevCDF(1, 0.5); // => 0.6411803884299546
```

## See Also

[`gevPDF`](gevPDF.md).
