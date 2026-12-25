# histogram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
histogram(x: Vec | VectorMatrix, bins?: number | readonly number[] | Float64Array | HistCountsOptions, opts?: HistogramOptions & HistCountsOptions): HistogramResult
```

**See Also:** [`_kendallTauCore`](../_-c/_kendallTauCore.md) · [`describe`](describe.md) · [`gmean`](gmean.md) · [`hmean`](hmean.md) · [`iqr`](../i-l/iqr.md) · [`kendallTau`](../i-l/kendallTau.md) · [`ptp`](../p-r/ptp.md) · [`sem`](../s/sem.md)
<!-- END GENERATED -->

Histogram counts and bin edges of a sample (`numpy.histogram` parity).

## Details

- Returns `{ counts, edges }`; `edges` has one entry more than `counts`.
- A positive-integer `bins` yields equal-width bins over the observed range `[min, max]`; an array `bins` gives explicit edges (at least 2, finite, non-decreasing).
- The last bin includes the upper edge; values outside `[edges[0], edges[last]]` are not counted.
- With a count and no `range`, an all-equal input uses the range `[v − 0.5, v + 0.5]`.
- The options are `{ range, density, weights, skipNaN }`. `density` normalizes so the counts integrate to `1`; `weights` must have the same length as the input.
- A NaN in the input throws unless `{ skipNaN: true }` omits it; weights are skipped in lockstep.

## Examples

### Basic Examples

```ts
const h = histogram([1, 2, 3, 4, 5], 5);
h.counts; // => [1, 1, 1, 1, 1]
h.edges; // => [1, 1.8, 2.6, 3.4, 4.2, 5]
```

### Scope

```ts
const w = histogram([0.9, 1.1, 3.9], [0, 2, 4]);
w.counts; // => [2, 1]
```

### Possible Issues

- A NaN in the input throws unless `{ skipNaN: true }` is passed.

## See Also

[`describe`](describe.md) and [`histcounts`](histcounts.md).
