# noncentralFCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/noncentral-circular-categorical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/noncentral-circular-categorical.ts)

**Surfaces:** functions export

**Usage**

```ts
noncentralFCDF(x: number, dfn: number, dfd: number, nc: number): number
```

**See Also:** [`circmean`](../a-e/circmean.md) · [`circstd`](../a-e/circstd.md) · [`circvar`](../a-e/circvar.md) · [`cochranQ`](../a-e/cochranQ.md) · [`mcnemar`](mcnemar.md) · [`noncentralChi2CDF`](noncentralChi2CDF.md) · [`noncentralTCDF`](noncentralTCDF.md) · [`vonMisesPDF`](../r-w/vonMisesPDF.md)
<!-- END GENERATED -->

Noncentral F CDF `P(X <= x; dfn, dfd, nc)`.

## Details

- `noncentralFCDF(x, dfn, dfd, nc)` integrates the noncentral F density on the smaller-probability side, keeping about 13 digits in both tails for any noncentrality.
- An infinite `dfd` reduces the law to a noncentral chi-squared over `dfn`.
- `nc = 0` falls back to the central F CDF; `x <= 0` gives `0` and `x = Infinity` gives `1`.
- Non-positive degrees of freedom or negative `nc` throw a domain error.

## Examples

### Basic Examples

```ts
noncentralFCDF(2, 3, 10, 4); // => 0.466364216048
```

## See Also

[`noncentralChi2CDF`](noncentralChi2CDF.md) is the numerator limit; [`noncentralTCDF`](noncentralTCDF.md) covers the t form.
