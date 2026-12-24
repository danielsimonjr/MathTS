# scoreatpercentile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-p2-moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-p2-moments.ts)

**Surfaces:** functions export

**Usage**

```ts
scoreatpercentile(a: NumericSeq, per: number, opts?: ScoreAtPercentileOptions): number
scoreatpercentile(a: NumericSeq, per: readonly number[], opts?: ScoreAtPercentileOptions): number[]
```

**See Also:** [`ContraharmonicMean`](../a-c/ContraharmonicMean.md) · [`FactorialMoment`](../d-h/FactorialMoment.md) · [`MomentEvaluate`](../m-o/MomentEvaluate.md) · [`PowerSymmetricPolynomial`](../p-r/PowerSymmetricPolynomial.md) · [`QnDispersion`](../p-r/QnDispersion.md) · [`QuartileDeviation`](../p-r/QuartileDeviation.md) · [`QuartileSkewness`](../p-r/QuartileSkewness.md) · [`SnDispersion`](SnDispersion.md)
<!-- END GENERATED -->

Score at a percentile of a sample (`scipy.stats.scoreatpercentile` parity).

## Details

- `per` is a percentile in `[0, 100]` or an array of them; a scalar `per` returns a scalar, an array returns an array.
- `interpolation_method` (CamelCase alias `interpolationMethod`) is `'fraction'` (linear, default), `'lower'`, or `'higher'`.
- `{ limit }` restricts the sample to `[lower, upper]` before ranking; values outside are ignored, and an empty restricted set throws.
- A NaN in the input propagates NaN.

## Examples

### Basic Examples

```ts
scoreatpercentile([1, 2, 3, 4, 5], 50); // => 3
scoreatpercentile([1, 2, 3, 4, 5], [25, 75]); // => [2, 4]
```

### Scope

```ts
scoreatpercentile([1, 2, 3, 4, 5], 50, { interpolation_method: 'lower' }); // => 3
```

## See Also

[`prctile`](../p-r/prctile.md) and [`sigmaclip`](sigmaclip.md).
