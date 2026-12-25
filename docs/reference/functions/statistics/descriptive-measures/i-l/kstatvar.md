# kstatvar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-p2-moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-p2-moments.ts)

**Surfaces:** functions export

**Usage**

```ts
kstatvar(data: NumericSeq, n?: number): number
```

**See Also:** [`ContraharmonicMean`](../_-c/ContraharmonicMean.md) · [`FactorialMoment`](../d-h/FactorialMoment.md) · [`MomentEvaluate`](../m-o/MomentEvaluate.md) · [`PowerSymmetricPolynomial`](../p-r/PowerSymmetricPolynomial.md) · [`QnDispersion`](../p-r/QnDispersion.md) · [`QuartileDeviation`](../p-r/QuartileDeviation.md) · [`QuartileSkewness`](../p-r/QuartileSkewness.md) · [`SnDispersion`](../s/SnDispersion.md)
<!-- END GENERATED -->

Unbiased estimate of the variance of a k-statistic (`scipy.stats.kstatvar` parity).

## Details

- Supports orders 1 (`k₂/n`) and 2 (`(2N k₂² + (N−1) k₄)/(N(N+1))`).
- Requires at least 2 observations for order 1 and 4 for order 2.

## Examples

### Basic Examples

```ts
kstatvar([1, 2, 3, 4, 5], 1); // => 0.5
kstatvar([1, 2, 3, 4, 5], 2); // => 1.0833333333333333
```

## See Also

[`kstat`](kstat.md) computes the k-statistics themselves.
