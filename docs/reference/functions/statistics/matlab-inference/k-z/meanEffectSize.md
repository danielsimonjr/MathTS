# meanEffectSize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-inference/effect-size-intervals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-inference/effect-size-intervals.ts)

**Surfaces:** functions export

**Usage**

```ts
meanEffectSize(x: Sample, y?: Sample, options?: MeanEffectSizeOptions): EffectSizeResult[]
```

<!-- END GENERATED -->

Effect sizes of one sample against a mean, or between two samples, with confidence intervals.

## Details

- `effect` picks the measure: 'meandiff' or 'mediandiff' (differences), 'cohen' (pooled standard deviation, times the Hedges factor), 'glass' (standard deviation of `y`, times the same factor), 'robustcohen' (0.6419 times the trimmed-mean difference over the winsorized standard deviation), 'cliff' (`P(x > y) - P(x < y)`) or 'kstest' (the two-sample Kolmogorov-Smirnov distance).
- The exact intervals of 'cohen' and 'glass' come from the noncentral t distribution and describe the population value; those of 'glass' assume equal variances. `paired` reduces both samples to their differences; NaN values drop with their pair.
- `alpha` (default 0.05) and `confidenceIntervalType` ('exact', 'bootstrap' with `numBootstraps`, or 'none') shape the interval; each effect gives one row of the result.

## Examples

### Basic Examples

```ts
const [d] = meanEffectSize([5, 6, 7, 8], [1, 2, 3, 4], { effect: 'cliff', seed: 1 });
d.value; // => 1
const [g] = meanEffectSize([5, 6, 7, 8], [1, 2, 3, 4], { effect: 'cohen' });
g.value; // => 2.691341356821502
```

## See Also

[`cohensD`](../../statistical-inference/a-e/cohensD.md) without the Hedges factor is a different name without a page; [`somersd`](../../correlation-measures/p-x/somersd.md) reads ordinal association; [`bootstrapCI`](../../tests-of-significance/a-p/bootstrapCI.md) resamples the interval.
