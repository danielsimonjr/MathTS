# sub2ind

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/index-arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/index-arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
sub2ind(dims: readonly number[], ...subscripts: readonly ArrayOpsInput[]): NestedValues<number>
```

**See Also:** [`diagIndices`](../d-1/diagIndices.md) · [`diagIndicesFrom`](../d-1/diagIndicesFrom.md) · [`ind2sub`](../i-1/ind2sub.md) · [`ix`](../i-2/ix.md) · [`maskIndices`](../m-1/maskIndices.md) · [`ravelMultiIndex`](../r-1/ravelMultiIndex.md) · [`trilIndices`](../t-1/trilIndices.md) · [`trilIndicesFrom`](../t-1/trilIndicesFrom.md)
<!-- END GENERATED -->

Subscripts to a 1-based linear index (MATLAB [`sub2ind`](sub2ind.md)).

## Details

- `shape` — Array dimensions.
- `...subs` — One 1-based subscript per axis.

## Examples

### Basic Examples

```ts
sub2ind([2, 2], 2, 1); // => 2
```

## See Also

[[`ind2sub`](../i-1/ind2sub.md)](../i-1/ind2sub.md) inverts it.
