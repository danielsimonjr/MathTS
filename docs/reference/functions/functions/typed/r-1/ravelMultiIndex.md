# ravelMultiIndex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/index-arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/index-arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
ravelMultiIndex(multiIndex: readonly ArrayOpsInput[], dims: number | readonly number[], options?: RavelMultiIndexOptions): NestedValues<number>
```

**See Also:** [`diagIndices`](../d-1/diagIndices.md) · [`diagIndicesFrom`](../d-1/diagIndicesFrom.md) · [`ind2sub`](../i-1/ind2sub.md) · [`ix`](../i-2/ix.md) · [`maskIndices`](../m-1/maskIndices.md) · [`sub2ind`](../s-3/sub2ind.md) · [`trilIndices`](../t-1/trilIndices.md) · [`trilIndicesFrom`](../t-1/trilIndicesFrom.md)
<!-- END GENERATED -->

Multi-index tuple to flat index (`numpy.ravel_multi_index`).

## Details

- `multiIndex` — One index array per axis (NumPy 0-based).

## Examples

### Basic Examples

```ts
ravelMultiIndex([0, 1], [2, 2]); // => 1
```

## See Also

[`unravelIndex`](../u-v/unravelIndex.md) inverts it.
