# noncentralChi2CDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/noncentral-circular-categorical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/noncentral-circular-categorical.ts)

**Surfaces:** functions export

**Usage**

```ts
noncentralChi2CDF(x: number, df: number, nc: number): number
```

**See Also:** [`circmean`](../a-e/circmean.md) · [`circstd`](../a-e/circstd.md) · [`circvar`](../a-e/circvar.md) · [`cochranQ`](../a-e/cochranQ.md) · [`mcnemar`](mcnemar.md) · [`noncentralFCDF`](noncentralFCDF.md) · [`noncentralTCDF`](noncentralTCDF.md) · [`vonMisesPDF`](../r-w/vonMisesPDF.md)
<!-- END GENERATED -->

Noncentral chi-squared CDF `P(X <= x; df, nc)`.

## Details

- `noncentralChi2CDF(x, df, nc)` integrates the noncentral density by quadrature on the side of `x` where the probability is smaller, so both tails keep about 13 digits for any noncentrality.
- The shape parameter `df` must be positive and `nc` non-negative; violations throw a domain error.
- `x <= 0` gives `0`, `x = Infinity` gives `1`, and `nc = 0` falls back to the central [`chiSquaredCDF`](../../distribution-functions/c-e/chiSquaredCDF.md).
- `noncentralChiSquaredDist` exposes the other functions of the law.

## Examples

### Basic Examples

```ts
noncentralChi2CDF(10, 3, 2); // => 0.898564963514
noncentralChi2CDF(5, 3, 0); // => 0.828202855703
```

## See Also

[`noncentralFCDF`](noncentralFCDF.md) divides a noncentral chi-squared by its degrees of freedom pair; [`noncentralTCDF`](noncentralTCDF.md) is the t form.
