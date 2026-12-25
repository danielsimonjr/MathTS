# cumfreq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-p2-moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-p2-moments.ts)

**Surfaces:** functions export

**Usage**

```ts
cumfreq(a: NumericSeq, numbinsOrOpts?: number | FreqHistogramOptions, defaultreallimits?: readonly [number, number] | null, weights?: readonly number[] | Float64Array | null): CumfreqResult
```

**See Also:** [`ContraharmonicMean`](ContraharmonicMean.md) · [`FactorialMoment`](../d-h/FactorialMoment.md) · [`MomentEvaluate`](../m-o/MomentEvaluate.md) · [`PowerSymmetricPolynomial`](../p-r/PowerSymmetricPolynomial.md) · [`QnDispersion`](../p-r/QnDispersion.md) · [`QuartileDeviation`](../p-r/QuartileDeviation.md) · [`QuartileSkewness`](../p-r/QuartileSkewness.md) · [`SnDispersion`](../s/SnDispersion.md)
<!-- END GENERATED -->

Cumulative frequency histogram of a sample (`scipy.stats.cumfreq` parity).

## Details

- Returns `{ cumcount, lowerlimit, binsize, extrapoints }`; `cumcount` is the running sum of the bin counts.
- `numbins` defaults to `10`; pass it positionally or inside `{ numbins, defaultreallimits, weights }`.
- With no limits, the range auto-expands by half a bin width per side (SciPy behavior): `lo = min − 0.5(vmax−vmin)/(numbins−1)`.
- Values outside `[lowerlimit, upperlimit]` count into `extrapoints`; the last bin is inclusive of the upper limit.
- The input must be non-empty and, without limits, finite.

## Examples

### Basic Examples

```ts
const c = cumfreq([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 4);
c.cumcount; // => [2, 5, 8, 10]
c.lowerlimit; // => -0.5
c.binsize; // => 3
```

## See Also

[`relfreq`](../p-r/relfreq.md) is the per-bin frequency version, and [`histogram`](../d-h/histogram.md) the NumPy-style binning.
