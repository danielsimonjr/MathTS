# QuartileDeviation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-p2-moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-p2-moments.ts)

**Surfaces:** functions export

**Usage**

```ts
QuartileDeviation(input: NumericSeq | Distribution, paramsOrOpts?: P2WolframQuantileParams | QuartileMetricOptions): number
```

**See Also:** [`ContraharmonicMean`](../_-c/ContraharmonicMean.md) · [`FactorialMoment`](../d-h/FactorialMoment.md) · [`MomentEvaluate`](../m-o/MomentEvaluate.md) · [`PowerSymmetricPolynomial`](PowerSymmetricPolynomial.md) · [`QnDispersion`](QnDispersion.md) · [`QuartileSkewness`](QuartileSkewness.md) · [`SnDispersion`](../s/SnDispersion.md) · [`cumfreq`](../_-c/cumfreq.md)
<!-- END GENERATED -->

Semi-interquartile range of a sample: `(Q₃ − Q₁)/2` (Wolfram `QuartileDeviation` parity).

## Details

- Accepts a sample or a distribution object; a distribution uses its `quantile`.
- The quartiles use Wolfram's default quantile matrix `[[0.5, 0], [0, 1]]` unless `{ params }` overrides it.
- A empty or NaN-holding sample returns NaN quartiles.

## Examples

### Basic Examples

```ts
QuartileDeviation([1, 2, 3, 4, 5]); // => 1.25
```

## See Also

[`QuartileSkewness`](QuartileSkewness.md), [`Quartiles`](Quartiles.md), and [`InterquartileRange`](../i-l/InterquartileRange.md).
