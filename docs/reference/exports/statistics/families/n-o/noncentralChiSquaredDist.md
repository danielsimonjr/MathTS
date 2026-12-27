# noncentralChiSquaredDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/shape-families/noncentral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/shape-families/noncentral.ts)

**Surfaces:** functions export

**Usage**

```ts
noncentralChiSquaredDist(df: f64, nc: f64): Distribution
```

**See Also:** [`noncentralFDist`](noncentralFDist.md) · [`noncentralTDist`](noncentralTDist.md)
<!-- END GENERATED -->

Noncentral chi-squared distribution with degrees of freedom `df` and noncentrality `nc`.

## Details

- `df` must be positive and `nc` a finite non-negative number.
- It is the law of `sum (Z_i + mu_i)^2` with `nc = sum mu_i^2`; `nc = 0` gives the central law.
- The mean is `df + nc` and the variance is `2(df + 2 nc)`.

## Examples

### Basic Examples

```ts
noncentralChiSquaredDist(4, 2).mean; // => 6
noncentralChiSquaredDist(4, 2).variance; // => 16
noncentralChiSquaredDist(4, 2).cdf(6); // => 0.5844236896634071
```

## See Also

[`chiSquaredDist`](../c-d/chiSquaredDist.md), [`noncentralFDist`](../n-o/noncentralFDist.md), [`noncentralTDist`](../n-o/noncentralTDist.md), and [`noncentralBetaDist`](../n-o/noncentralBetaDist.md).
