# expectile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-p2-moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-p2-moments.ts)

**Surfaces:** functions export

**Usage**

```ts
expectile(a: NumericSeq, alpha?: number, opts?: ExpectileOptions): number
```

**See Also:** [`ContraharmonicMean`](../_-c/ContraharmonicMean.md) · [`FactorialMoment`](FactorialMoment.md) · [`MomentEvaluate`](../m-o/MomentEvaluate.md) · [`PowerSymmetricPolynomial`](../p-r/PowerSymmetricPolynomial.md) · [`QnDispersion`](../p-r/QnDispersion.md) · [`QuartileDeviation`](../p-r/QuartileDeviation.md) · [`QuartileSkewness`](../p-r/QuartileSkewness.md) · [`SnDispersion`](../s/SnDispersion.md)
<!-- END GENERATED -->

Asymmetric least-squares expectile of a sample at level `alpha` (`scipy.stats.expectile` parity).

## Details

- Solves `Σ wᵢ |alpha − 1_{xᵢ < t}| (xᵢ − t) = 0` exactly in `O(n log n)`.
- `alpha` is in `(0, 1)`; at `alpha = 0.5` the expectile is the mean.
- `{ weights }` must be finite, non-negative, of the input length, and sum positive.
- A NaN in the input returns NaN; an empty input throws.

## Examples

### Basic Examples

```ts
expectile([1, 2, 3, 4, 5], 0.5); // => 3
expectile([1, 2, 3, 4, 5], 0.9); // => 4.230769230769232
```

### Properties and Relations

An `alpha` above 0.5 pulls the expectile above the mean, like an upper quantile does.

## See Also

[`scoreatpercentile`](../s/scoreatpercentile.md) is the quantile analogue.
