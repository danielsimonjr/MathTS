# histogramDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/sample-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/sample-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
histogramDist(data: ArrayLike<number>, options?: HistogramDistOptions): HistogramDistribution
```

**See Also:** [`categoricalDist`](../c-d/categoricalDist.md) · [`dataDist`](../c-d/dataDist.md) · [`jointCategoricalDist`](jointCategoricalDist.md)
<!-- END GENERATED -->

Histogram distribution of a sample.

## Details

- `data` is finite and non-empty; `options.bins` and `options.weights` are optional.
- The density is constant on each bin, proportional to the total weight of its observations.
- A bin holds its left edge; the last bin also holds its right edge.

## Examples

### Basic Examples

```ts
histogramDist([1, 2, 2, 4], { bins: [0, 2, 4] }).cdf(2); // => 0.25
histogramDist([1, 2, 2, 4], { bins: [0, 2, 4] }).mean; // => 2.5
```

## See Also

[`empiricalDist`](../e-f/empiricalDist.md), [`rvHistogram`](../r/rvHistogram.md), [`smoothKernelDistribution`](../s/smoothKernelDistribution.md), and [`kernelMixtureDist`](../k-l/kernelMixtureDist.md).
