# histogramdd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/binning.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/binning.ts)

**Surfaces:** functions export

**Usage**

```ts
histogramdd(sample: ArrayOpsInput, bins: number | readonly AxisBins[] = 10, options?: HistogramNdOptions): HistogramNdResult
```

**See Also:** [`BinLists`](../b-1/BinLists.md) · [`bincount`](../b-1/bincount.md) · [`digitize`](../d-1/digitize.md) · [`histogram2d`](histogram2d.md) · [`histogramBinEdges`](histogramBinEdges.md)
<!-- END GENERATED -->

N-D histogram of paired samples (`numpy.histogramdd`).

## Details

- `sample` — N rows of one N-D coordinate each.
- `bins` — Bin count or per-axis spec list.
- Returns the counts and the edges of every axis.

## Examples

### Basic Examples

```ts
histogramdd(
  [
    [0, 0],
    [1, 1],
  ],
  1
).counts; // => [[2]]
```

## See Also

[[`histogram2d`](histogram2d.md)](histogram2d.md) is the 2-D special case.
