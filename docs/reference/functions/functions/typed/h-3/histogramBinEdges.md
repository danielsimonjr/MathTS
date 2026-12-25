# histogramBinEdges

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/binning.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/binning.ts)

**Surfaces:** functions export

**Usage**

```ts
histogramBinEdges(a: ArrayOpsInput, bins: AxisBins | BinEstimator = 10, options?: { range?: readonly [number, number] }): number[]
```

**See Also:** [`BinLists`](../b-1/BinLists.md) · [`bincount`](../b-1/bincount.md) · [`digitize`](../d-1/digitize.md) · [`histogram2d`](histogram2d.md) · [`histogramdd`](histogramdd.md)
<!-- END GENERATED -->

Bin edges of a histogram over data (`numpy.histogram_bin_edges`).

## Details

- `a` — Data values; a scalar range input pairs with `bins`.
- `bins` — Edge count, edge array, or range; the default is 10 equal bins over the data range.

## Examples

### Basic Examples

```ts
histogramBinEdges([1, 2, 3, 4], 3); // => [1, 2, 3, 4]
```

## See Also

[[`histogram2d`](histogram2d.md)](histogram2d.md) and [[`histogramdd`](histogramdd.md)](histogramdd.md) count into bins.
