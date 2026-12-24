# noncentralTDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/shape-families/noncentral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/shape-families/noncentral.ts)

**Surfaces:** functions export

**Usage**

```ts
noncentralTDist(df: f64, nc: f64): Distribution
```

**See Also:** [`noncentralChiSquaredDist`](noncentralChiSquaredDist.md) · [`noncentralFDist`](noncentralFDist.md)
<!-- END GENERATED -->

Noncentral t distribution.

## Details

- The degrees of freedom `df` must be positive and the noncentrality `nc` finite.
- It is the law of `(Z + nc)/sqrt(V/df)` for a standard normal `Z` and chi-squared `V`.
- The mean is `NaN` for `df <= 1`; the variance is infinite for `df <= 2`.

## Examples

### Basic Examples

```ts
noncentralTDist(10, 2).cdf(1.5); // => 0.30478544737604285
noncentralTDist(10, 2).mean; // => 2.167444615878291
```

## See Also

[`tDist`](../t-v/tDist.md), [`noncentralChiSquaredDist`](../n-o/noncentralChiSquaredDist.md), [`noncentralFDist`](../n-o/noncentralFDist.md), and [`normalDist`](../n-o/normalDist.md).
