# noncentralFDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/shape-families/noncentral.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/shape-families/noncentral.ts)

**Surfaces:** functions export

**Usage**

```ts
noncentralFDist(dfn: f64, dfd: f64, nc: f64): Distribution
```

**See Also:** [`noncentralChiSquaredDist`](noncentralChiSquaredDist.md) · [`noncentralTDist`](noncentralTDist.md)
<!-- END GENERATED -->

Noncentral F distribution.

## Details

- The numerator `dfn` and denominator `dfd` degrees of freedom must be positive; `nc` non-negative.
- It is the law of `(X/dfn)/(Y/dfd)` for a noncentral chi-squared `X` and central chi-squared `Y`.
- The mean is infinite for `dfd <= 2` and the variance for `dfd <= 4`.

## Examples

### Basic Examples

```ts
noncentralFDist(3, 10, 4).cdf(2); // => 0.4663642160480819
noncentralFDist(3, 10, 4).mean; // => 2.9166666666666665
```

## See Also

[`fDist`](../e-f/fDist.md), [`noncentralChiSquaredDist`](../n-o/noncentralChiSquaredDist.md), [`noncentralTDist`](../n-o/noncentralTDist.md), and [`chiSquaredDist`](../c-d/chiSquaredDist.md).
