# QuartileSkewness

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-p2-moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-p2-moments.ts)

**Surfaces:** functions export

**Usage**

```ts
QuartileSkewness(input: NumericSeq | Distribution, paramsOrOpts?: P2WolframQuantileParams | QuartileMetricOptions): number
```

**See Also:** [`ContraharmonicMean`](../_-c/ContraharmonicMean.md) · [`FactorialMoment`](../d-h/FactorialMoment.md) · [`MomentEvaluate`](../m-o/MomentEvaluate.md) · [`PowerSymmetricPolynomial`](PowerSymmetricPolynomial.md) · [`QnDispersion`](QnDispersion.md) · [`QuartileDeviation`](QuartileDeviation.md) · [`SnDispersion`](../s/SnDispersion.md) · [`cumfreq`](../_-c/cumfreq.md)
<!-- END GENERATED -->

Bowley quartile skewness of a sample: `(Q₁ − 2Q₂ + Q₃)/(Q₃ − Q₁)` (Wolfram `QuartileSkewness` parity).

## Details

- Accepts a sample or a distribution object; the quartiles use Wolfram's default quantile matrix unless `{ params }` overrides it.
- The value is in [−1, 1]; `Q₃ = Q₁` returns NaN.

## Examples

### Basic Examples

```ts
QuartileSkewness([1, 2, 3, 4, 5]); // => 0
QuartileSkewness([1, 2, 3, 9]); // => 0.5555555555555556
```

## See Also

[`QuartileDeviation`](QuartileDeviation.md) is the matching spread measure.
