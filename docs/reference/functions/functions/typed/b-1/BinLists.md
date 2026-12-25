# BinLists

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/binning.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/binning.ts)

**Surfaces:** functions export

**Usage**

```ts
BinLists(data: readonly number[], ...specs: readonly BinSpecification[]): number[][]
BinLists(data: readonly (readonly number[])[], ...specs: readonly BinSpecification[]): BinnedLists<number[]>
BinLists(data: readonly number[] | readonly (readonly number[])[], ...specs: readonly BinSpecification[]): BinnedLists<number | number[]>
```

**See Also:** [`bincount`](bincount.md) · [`digitize`](../d-1/digitize.md) · [`histogram2d`](../h-3/histogram2d.md) · [`histogramBinEdges`](../h-3/histogramBinEdges.md) · [`histogramdd`](../h-3/histogramdd.md)
<!-- END GENERATED -->

Group elements of a list into bins over one or more data axes.

## Details

- `data` — Flat data array.
- `bins` — One bin specification per data axis: a `width`, a `[min, max, width]` triple, or an explicit `[[b1, b2, ...]]` edge list.

## Examples

### Basic Examples

```ts
BinLists([1, 2, 3, 4, 5], [0, 6, 2]); // => [[1], [2, 3], [4, 5]]
```

## See Also

[[`digitize`](../d-1/digitize.md)](../d-1/digitize.md) classifies, [[`bincount`](bincount.md)](bincount.md) counts integer labels.
