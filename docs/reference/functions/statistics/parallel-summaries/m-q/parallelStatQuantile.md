# parallelStatQuantile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/cumulative-and-quantiles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/cumulative-and-quantiles.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
parallelStatQuantile(args_0: Float64Array<ArrayBufferLike>, args_1: number): number
parallelStatQuantile(...args: unknown[]): number | number[]
```

**See Also:** [`parallelStatCumsum`](parallelStatCumsum.md) · [`parallelStatHistogram`](parallelStatHistogram.md) · [`parallelStatPercentile`](parallelStatPercentile.md)
<!-- END GENERATED -->

Quantile of a sample by sorted interpolation, or a list of quantiles.

## Details

- `parallelStatQuantile(data, q)` sorts a copy and interpolates; `q` must lie in [0, 1], a list of quantiles sorts the data once and interpolates each.
- An empty sample gives NaN; a one-element sample repeats its value.

## Examples

### Basic Examples

```ts
parallelStatQuantile([1, 2, 3, 4], 0.5); // => 2.5
```

## See Also

[`parallelStatMedian`](parallelStatMedian.md) selects the 0.5 order statistic without a full sort; [`parallelStatPercentile`](parallelStatPercentile.md) takes the 0-100 scale.
