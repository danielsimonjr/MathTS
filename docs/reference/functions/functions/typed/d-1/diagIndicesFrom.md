# diagIndicesFrom

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/index-arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/index-arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
diagIndicesFrom(a: ArrayOpsInput): number[][]
```

**See Also:** [`diagIndices`](diagIndices.md) · [`ind2sub`](../i-1/ind2sub.md) · [`ix`](../i-2/ix.md) · [`maskIndices`](../m-1/maskIndices.md) · [`ravelMultiIndex`](../r-1/ravelMultiIndex.md) · [`sub2ind`](../s-3/sub2ind.md) · [`trilIndices`](../t-1/trilIndices.md) · [`trilIndicesFrom`](../t-1/trilIndicesFrom.md)
<!-- END GENERATED -->

Main-diagonal indices from the shape of an array (`numpy.diag_indices_from`).

## Details

- `a` — 2-D square array.

## Examples

### Basic Examples

```ts
diagIndicesFrom([
  [1, 0],
  [0, 4],
]); // => [[0, 1], [0, 1]]
```

## See Also

[`diagIndices`](diagIndices.md) takes the size directly.
