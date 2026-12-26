# boxplot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
boxplot(data: NumericSequence, opts?: BoxplotOptions): BoxplotSummary
boxplot(data: NumericMatrix2D, opts?: BoxplotOptions): BoxplotSummary[]
```

**See Also:** [`AugmentedSymmetricPolynomial`](AugmentedSymmetricPolynomial.md) · [`BiweightLocation`](BiweightLocation.md) · [`BiweightMidvariance`](BiweightMidvariance.md) · [`Counts`](Counts.md) · [`Cumulant`](Cumulant.md) · [`MinMax`](../m-o/MinMax.md) · [`RootMeanSquare`](../p-r/RootMeanSquare.md) · [`bayes_mvs`](bayes_mvs.md)
<!-- END GENERATED -->

Box-and-whisker summary of one or more series (Mathcad `boxplot` parity).

## Details

- A single series gives one summary. An array of series gives one summary per series.
- The summary holds `label, count, min, q1, median, q3, max, mean, iqr, lowerWhisker, upperWhisker, notch, outliers`. The quartiles use linear interpolation, and the notch is `median ± 1.57·iqr/√n`.
- `whis` is the whisker reach in IQR multiples (default `1.5`) or `'range'` to span min/max; whiskers stop at the most extreme datum inside the fences `q1 − whis·iqr` and `q3 + whis·iqr`.
- Non-finite observations are ignored; a series with none throws.

## Examples

### Basic Examples

```ts
const b = boxplot([1, 2, 3, 4, 5, 100]);
b.q1; // => 2.25
b.median; // => 3.5
b.q3; // => 4.75
b.lowerWhisker; // => 1
b.outliers; // => [100]
```

### Options

Extending the whiskers to the full range changes which observations are flagged. The quartiles stay fixed.

```ts
const full = boxplot([1, 2, 3, 4, 5, 100], { whis: 'range' });
full.upperWhisker; // => 100
full.outliers; // => []
full.q3; // => 4.75
```

## See Also

[`boxplotgraph`](boxplotgraph.md) renders the summary as an SVG.
