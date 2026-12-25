# kde

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/spatial-and-clustering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/spatial-and-clustering.ts)

**Surfaces:** functions export

**Usage**

```ts
kde(data: NumericSequence, opts?: KdeOptions): KdeResult
```

**See Also:** [`AnomalyDetection`](../a-c/AnomalyDetection.md) · [`BesagL`](../a-c/BesagL.md) · [`BinnedVariogramList`](../a-c/BinnedVariogramList.md) · [`CentralFeature`](../a-c/CentralFeature.md) · [`ClusterDissimilarityFunction`](../a-c/ClusterDissimilarityFunction.md) · [`ClusteringMeasurements`](../a-c/ClusteringMeasurements.md) · [`ComponentMeasurements`](../a-c/ComponentMeasurements.md) · [`Dendrogram`](../d-e/Dendrogram.md)
<!-- END GENERATED -->

Kernel density estimate of a sample.

## Details

- `kde(data, opts?)` builds the kernel density estimate over the flat sample `data`, returning `{ x, density, bandwidth, evaluate, cdf }`: the evaluation grid `x` (its default size over `opts.min`/`max` or the data range), the matched `density` values, the bandwidth (Sheather-Jones or the rule-of-thumb of `opts.algorithm`), and continuous `evaluate(x)` and `cdf(x)` readers.

## Examples

### Basic Examples

```ts
const r = kde([1, 2, 3, 4]);
[Math.round(r.x[0] * 1e12) / 1e12, Math.round(r.bandwidth * 1e12) / 1e12]; // => [-1.275294803436, 0.7584316011452285]
```

## See Also

[`MeanPointDensity`](../m-o/MeanPointDensity.md) reduces to one number per region.
