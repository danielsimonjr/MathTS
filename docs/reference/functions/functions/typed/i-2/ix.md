# ix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/index-arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/index-arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
ix(...sequences: readonly ArrayOpsInput[]): NestedValues<number>[]
```

**See Also:** [`diagIndices`](../d-1/diagIndices.md) · [`diagIndicesFrom`](../d-1/diagIndicesFrom.md) · [`ind2sub`](../i-1/ind2sub.md) · [`maskIndices`](../m-1/maskIndices.md) · [`ravelMultiIndex`](../r-1/ravelMultiIndex.md) · [`sub2ind`](../s-3/sub2ind.md) · [`trilIndices`](../t-1/trilIndices.md) · [`trilIndicesFrom`](../t-1/trilIndicesFrom.md)
<!-- END GENERATED -->

Open mesh from several sequences (`numpy.ix_`).

## Details

- `...sequences` — One 1-D sequence per axis.

## Examples

### Basic Examples

```ts
ix([0, 1], [0, 1]); // => [[[0], [1]], [[0, 1]]]
[`ix`](ix.md) builds an open mesh; sub-scripts index the mesh.
```

## See Also

[`meshgrid`](../m-1/meshgrid.md) spreads coordinates instead.
