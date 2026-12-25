# unravelIndex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/index-arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/index-arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
unravelIndex(indices: ArrayOpsInput, shape: number | readonly number[], options?: UnravelIndexOptions): NestedValues<number>[]
```

**See Also:** [`diagIndices`](../d-1/diagIndices.md) · [`diagIndicesFrom`](../d-1/diagIndicesFrom.md) · [`ind2sub`](../i-1/ind2sub.md) · [`ix`](../i-2/ix.md) · [`maskIndices`](../m-1/maskIndices.md) · [`ravelMultiIndex`](../r-1/ravelMultiIndex.md) · [`sub2ind`](../s-3/sub2ind.md) · [`trilIndices`](../t-1/trilIndices.md)
<!-- END GENERATED -->

Flat index to a per-axis index tuple (`numpy.unravel_index`).

## Details

- [`indices`](../i-1/indices.md) — Flat 0-based indices.
- `shape` — Array dimensions.

## Examples

### Basic Examples

```ts
unravelIndex(2, [2, 2]); // => [1, 0]
```

## See Also

[`ravelMultiIndex`](../r-1/ravelMultiIndex.md) inverts it.
