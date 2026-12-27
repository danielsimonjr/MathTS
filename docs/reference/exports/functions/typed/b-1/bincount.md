# bincount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/binning.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/binning.ts)

**Surfaces:** functions export

**Usage**

```ts
bincount(x: ArrayOpsInput, options?: BincountOptions): number[]
```

**See Also:** [`BinLists`](BinLists.md) · [`digitize`](../d-1/digitize.md) · [`histogram2d`](../h-3/histogram2d.md) · [`histogramBinEdges`](../h-3/histogramBinEdges.md) · [`histogramdd`](../h-3/histogramdd.md)
<!-- END GENERATED -->

Count the occurrences of each non-negative integer label (`numpy.bincount`).

## Details

- `x` — Integer labels; the result has length one past the maximum label.
- `options` — `{ weights }` sums weights per bin instead of counting.

## Examples

### Basic Examples

```ts
bincount([0, 1, 1, 3]); // => [1, 2, 0, 1]
```

## See Also

[`BinLists`](BinLists.md) groups the values themselves.
