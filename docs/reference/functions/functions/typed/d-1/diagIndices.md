# diagIndices

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/index-arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/index-arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
diagIndices(n: number, ndim = 2): number[][]
```

**See Also:** [`diagIndicesFrom`](diagIndicesFrom.md) · [`ind2sub`](../i-1/ind2sub.md) · [`ix`](../i-2/ix.md) · [`maskIndices`](../m-1/maskIndices.md) · [`ravelMultiIndex`](../r-1/ravelMultiIndex.md) · [`sub2ind`](../s-3/sub2ind.md) · [`trilIndices`](../t-1/trilIndices.md) · [`trilIndicesFrom`](../t-1/trilIndicesFrom.md)
<!-- END GENERATED -->

`k`-th diagonal indices of an `n × n` array (`numpy.diag_indices`).

## Details

- `n` — Side length.
- `k` — Diagonal offset (default 0).

## Examples

### Basic Examples

```ts
diagIndices(2); // => [[0, 1], [0, 1]]
```

## See Also

[`diagIndicesFrom`](diagIndicesFrom.md) reads the shape from an array.
