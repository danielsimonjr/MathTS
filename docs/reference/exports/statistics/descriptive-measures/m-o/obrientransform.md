# obrientransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-p2-moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-p2-moments.ts)

**Surfaces:** functions export

**Usage**

```ts
obrientransform(...samples: NumericSeq[]): number[][]
```

**See Also:** [`ContraharmonicMean`](../_-c/ContraharmonicMean.md) · [`FactorialMoment`](../d-h/FactorialMoment.md) · [`MomentEvaluate`](MomentEvaluate.md) · [`PowerSymmetricPolynomial`](../p-r/PowerSymmetricPolynomial.md) · [`QnDispersion`](../p-r/QnDispersion.md) · [`QuartileDeviation`](../p-r/QuartileDeviation.md) · [`QuartileSkewness`](../p-r/QuartileSkewness.md) · [`SnDispersion`](../s/SnDispersion.md)
<!-- END GENERATED -->

O'Brien transform of one or more samples for testing homogeneity of variance (`scipy.stats.obrientransform` parity).

## Details

- Transforms each sample so the mean of the transformed values equals the sample variance (`ddof = 1`) of the original.
- Each sample needs at least 3 observations; at least one sample is required.
- A NaN in a sample fills that transformed sample with NaN.

## Examples

### Basic Examples

```ts
obrientransform([1, 2, 3, 4])[0]; // => [3.3333333333333335, 0, 0, 3.3333333333333335]
obrientransform([1, 2, 3, 4], [5, 6, 7, 8])[1]; // => [3.3333333333333335, 0, 0, 3.3333333333333335]
```

## See Also

Apply an ANOVA to the transformed samples: see [`variance`](../../../arithmetic/arith-dispatch/t-v/variance.md) and the inference functions of the statistics package.
