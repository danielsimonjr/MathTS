# FactorialMoment

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-p2-moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-p2-moments.ts)

**Surfaces:** functions export

**Usage**

```ts
FactorialMoment(input: NumericSeq | Distribution, r: number): number
```

**See Also:** [`ContraharmonicMean`](../_-c/ContraharmonicMean.md) · [`MomentEvaluate`](../m-o/MomentEvaluate.md) · [`PowerSymmetricPolynomial`](../p-r/PowerSymmetricPolynomial.md) · [`QnDispersion`](../p-r/QnDispersion.md) · [`QuartileDeviation`](../p-r/QuartileDeviation.md) · [`QuartileSkewness`](../p-r/QuartileSkewness.md) · [`SnDispersion`](../s/SnDispersion.md) · [`cumfreq`](../_-c/cumfreq.md)
<!-- END GENERATED -->

The r-th falling factorial moment of a sample or distribution: `E[X(X−1)···(X−r+1)]` (Wolfram `FactorialMoment` parity).

## Details

- `r` is a non-negative integer; order 0 is 1.
- Over a distribution object the expectation is evaluated by quadrature.
- A NaN in the sample returns NaN; an empty sample throws.

## Examples

### Basic Examples

```ts
FactorialMoment([1, 2, 3], 2); // => 2.6666666666666665
```

## See Also

[`MomentEvaluate`](../m-o/MomentEvaluate.md) evaluates raw, central, factorial, and cumulant specs together.
