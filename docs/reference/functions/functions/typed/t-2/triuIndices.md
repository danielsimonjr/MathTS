# triuIndices

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/index-arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/index-arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
triuIndices(n: number, k = 0, m?: number): [rows: number[], columns: number[]]
```

**See Also:** [`diagIndices`](../d-1/diagIndices.md) · [`diagIndicesFrom`](../d-1/diagIndicesFrom.md) · [`ind2sub`](../i-1/ind2sub.md) · [`ix`](../i-2/ix.md) · [`maskIndices`](../m-1/maskIndices.md) · [`ravelMultiIndex`](../r-1/ravelMultiIndex.md) · [`sub2ind`](../s-3/sub2ind.md) · [`trilIndices`](../t-1/trilIndices.md)
<!-- END GENERATED -->

Upper-triangle indices of an `n × m` array (`numpy.triu_indices`).

## Details

- `n`, `m` — Row and column counts.
- `k` — Diagonal offset (default 0).

## Examples

### Basic Examples

```ts
triuIndices(2); // => [[0, 0, 1], [0, 1, 1]]
```

## See Also

[`trilIndices`](../t-1/trilIndices.md) is the lower triangle.
