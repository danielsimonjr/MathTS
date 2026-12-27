# ContraharmonicMean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-p2-moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-p2-moments.ts)

**Surfaces:** functions export

**Usage**

```ts
ContraharmonicMean(x: NumericSeq, opts?: ContraharmonicMeanOptions): number
```

**See Also:** [`FactorialMoment`](../d-h/FactorialMoment.md) · [`MomentEvaluate`](../m-o/MomentEvaluate.md) · [`PowerSymmetricPolynomial`](../p-r/PowerSymmetricPolynomial.md) · [`QnDispersion`](../p-r/QnDispersion.md) · [`QuartileDeviation`](../p-r/QuartileDeviation.md) · [`QuartileSkewness`](../p-r/QuartileSkewness.md) · [`SnDispersion`](../s/SnDispersion.md) · [`cumfreq`](cumfreq.md)
<!-- END GENERATED -->

Contraharmonic mean of a sample: `Σx²/Σx` (Wolfram `ContraharmonicMean` parity).

## Details

- A zero denominator or a NaN in the input returns NaN; an empty input throws.
- `{ order: p }` evaluates the generalized Lehmer mean `Σw x^p / Σw x^(p−1)`; order 1 is the arithmetic mean, order 2 the contraharmonic. The default order is `2`.
- `weights` must be finite, non-negative, and of the input length.

## Examples

### Basic Examples

```ts
ContraharmonicMean([1, 2, 3, 4]); // => 3
ContraharmonicMean([1, 2, 3, 4], { order: 1 }); // => 2.5
```

## See Also

[`gmean`](../d-h/gmean.md) and [`hmean`](../d-h/hmean.md) are the other Lᵖ means.
