# relfreq

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-p2-moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-p2-moments.ts)

**Surfaces:** functions export

**Usage**

```ts
relfreq(a: NumericSeq, numbinsOrOpts?: number | FreqHistogramOptions, defaultreallimits?: readonly [number, number] | null, weights?: readonly number[] | Float64Array | null): RelfreqResult
```

**See Also:** [`ContraharmonicMean`](../_-c/ContraharmonicMean.md) · [`FactorialMoment`](../d-h/FactorialMoment.md) · [`MomentEvaluate`](../m-o/MomentEvaluate.md) · [`PowerSymmetricPolynomial`](PowerSymmetricPolynomial.md) · [`QnDispersion`](QnDispersion.md) · [`QuartileDeviation`](QuartileDeviation.md) · [`QuartileSkewness`](QuartileSkewness.md) · [`SnDispersion`](../s/SnDispersion.md)
<!-- END GENERATED -->

Relative frequency histogram of a sample (`scipy.stats.relfreq` parity).

## Details

- Returns `{ frequency, lowerlimit, binsize, extrapoints }`; `frequency` divides each bin count by the total weight.
- Shares the `numbins`, `defaultreallimits`, and `weights` options of [`cumfreq`](../a-c/cumfreq.md), with the same auto-expanded limits and `extrapoints` behavior.

## Examples

### Basic Examples

```ts
const r = relfreq([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 4);
r.frequency; // => [0.2, 0.3, 0.3, 0.2]
r.lowerlimit; // => -0.5
```

## See Also

[`cumfreq`](../a-c/cumfreq.md) cumulates the same counts.
