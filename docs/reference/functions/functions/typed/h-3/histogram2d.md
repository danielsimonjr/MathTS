# histogram2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/binning.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/binning.ts)

**Surfaces:** functions export

**Usage**

```ts
histogram2d(x: ArrayOpsInput, y: ArrayOpsInput, bins: AxisBins | readonly [AxisBins, AxisBins] = 10, options?: HistogramNdOptions): Histogram2dResult
```

**See Also:** [`BinLists`](../b-1/BinLists.md) · [`bincount`](../b-1/bincount.md) · [`digitize`](../d-1/digitize.md) · [`histogramBinEdges`](histogramBinEdges.md) · [`histogramdd`](histogramdd.md)
<!-- END GENERATED -->

2-D histogram of paired samples (`numpy.histogram2d`).

## Details

- `x`, `y` — Sample coordinate lists.
- `bins` — Bin count or per-axis spec pair (default 10).
- Returns `{ counts, xEdges, yEdges }`.

## Examples

### Basic Examples

```ts
histogram2d([1, 2, 3, 4], [4, 3, 2, 1], 2).counts; // => [[0, 2], [2, 0]]
```

## See Also

[`histogramBinEdges`](histogramBinEdges.md) for one axis, [[`histogramdd`](histogramdd.md)](histogramdd.md) for N-D.
