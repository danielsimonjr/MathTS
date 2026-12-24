# kstat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-p2-moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-p2-moments.ts)

**Surfaces:** functions export

**Usage**

```ts
kstat(data: NumericSeq, n?: number): number
```

**See Also:** [`ContraharmonicMean`](../a-c/ContraharmonicMean.md) · [`FactorialMoment`](../d-h/FactorialMoment.md) · [`MomentEvaluate`](../m-o/MomentEvaluate.md) · [`PowerSymmetricPolynomial`](../p-r/PowerSymmetricPolynomial.md) · [`QnDispersion`](../p-r/QnDispersion.md) · [`QuartileDeviation`](../p-r/QuartileDeviation.md) · [`QuartileSkewness`](../p-r/QuartileSkewness.md) · [`SnDispersion`](../s/SnDispersion.md)
<!-- END GENERATED -->

Unbiased n-th k-statistic — the unbiased cumulant estimator — for orders 1 to 4 (`scipy.stats.kstat` parity).

## Details

- Order 1 is the mean and order 2 the sample variance (`ddof = 1`); orders 3 and 4 use the standard unbiased cumulant formulas.
- Requires at least `n` observations.
- A NaN in the input returns NaN.

## Examples

### Basic Examples

```ts
kstat([1, 2, 3, 4, 5], 1); // => 3
kstat([1, 2, 3, 4, 5], 2); // => 2.5
kstat([1, 2, 3, 4, 5], 4); // => -7.5
```

## See Also

[`kstatvar`](kstatvar.md) estimates the variance of a k-statistic, and [`Cumulant`](../a-c/Cumulant.md) the plain sample cumulants.
