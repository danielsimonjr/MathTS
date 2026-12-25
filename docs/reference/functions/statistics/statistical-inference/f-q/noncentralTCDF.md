# noncentralTCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/noncentral-circular-categorical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/noncentral-circular-categorical.ts)

**Surfaces:** functions export

**Usage**

```ts
noncentralTCDF(t: number, df: number, nc: number): number
```

**See Also:** [`circmean`](../a-e/circmean.md) · [`circstd`](../a-e/circstd.md) · [`circvar`](../a-e/circvar.md) · [`cochranQ`](../a-e/cochranQ.md) · [`mcnemar`](mcnemar.md) · [`noncentralChi2CDF`](noncentralChi2CDF.md) · [`noncentralFCDF`](noncentralFCDF.md) · [`vonMisesPDF`](../r-w/vonMisesPDF.md)
<!-- END GENERATED -->

Noncentral Student-t CDF `P(T <= t; df, nc)` via the normal-mixture representation.

## Details

- `noncentralTCDF(t, df, nc)` writes `T = (Z + nc) / sqrt(V/df)` with `Z ~ N(0,1)` and `V ~ chi-squared_df` independent, and evaluates `E[Phi(t*sqrt(V/df) - nc)]` by adaptive quadrature in `ln sqrt(V/df)`, keeping about 13 digits for any `df > 0`.
- The mixture form covers both tails without a subtraction, so no cancellation appears at the center or the edges.
- `t = 0` with `nc = 0` gives `0.5`, the central median.

## Examples

### Basic Examples

```ts
noncentralTCDF(1.5, 10, 2); // => 0.304785447376
noncentralTCDF(0, 10, 0); // => 0.5
```

## See Also

[`tTestPower`](../r-w/tTestPower.md) uses this law for the power of a t-test; [`noncentralChi2CDF`](noncentralChi2CDF.md) and [`noncentralFCDF`](noncentralFCDF.md) are the square forms.
