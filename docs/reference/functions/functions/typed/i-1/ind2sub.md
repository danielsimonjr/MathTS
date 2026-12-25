# ind2sub

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/index-arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/index-arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
ind2sub(dims: readonly number[], indices: ArrayOpsInput, outputs?: number): NestedValues<number>[]
```

**See Also:** [`diagIndices`](../d-1/diagIndices.md) · [`diagIndicesFrom`](../d-1/diagIndicesFrom.md) · [`ix`](../i-2/ix.md) · [`maskIndices`](../m-1/maskIndices.md) · [`ravelMultiIndex`](../r-1/ravelMultiIndex.md) · [`sub2ind`](../s-3/sub2ind.md) · [`trilIndices`](../t-1/trilIndices.md) · [`trilIndicesFrom`](../t-1/trilIndicesFrom.md)
<!-- END GENERATED -->

Linear index to subscripts, 1-based on every axis (MATLAB [`ind2sub`](ind2sub.md)).

## Details

- `shape` — Array dimensions.
- `ind` — 1-based linear index.

## Examples

### Basic Examples

```ts
ind2sub([2, 2], 2); // => [2, 1]
```

## See Also

[[`sub2ind`](../s-3/sub2ind.md)](../s-3/sub2ind.md) inverts it.
