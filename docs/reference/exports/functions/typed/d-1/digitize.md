# digitize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/binning.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/binning.ts)

**Surfaces:** functions export

**Usage**

```ts
digitize(x: ArrayOpsInput, bins: readonly number[] | Float64Array, options: boolean | { right?: boolean } = false): NestedValues<number>
```

**See Also:** [`BinLists`](../b-1/BinLists.md) · [`bincount`](../b-1/bincount.md) · [`histogram2d`](../h-3/histogram2d.md) · [`histogramBinEdges`](../h-3/histogramBinEdges.md) · [`histogramdd`](../h-3/histogramdd.md)
<!-- END GENERATED -->

Bin index of each element against an edge list (`numpy.digitize`).

## Details

- `x` — Data values.
- `bins` — Sorted 1-D edge array; the result counts the edges a value exceeds.

## Examples

### Basic Examples

```ts
digitize([0.5, 2.5], [1, 2]); // => [0, 2]
```

## See Also

[`BinLists`](../b-1/BinLists.md) groups, [`histogramBinEdges`](../h-3/histogramBinEdges.md) gives edges.
