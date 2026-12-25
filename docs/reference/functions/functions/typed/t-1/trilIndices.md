# trilIndices

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/index-arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/index-arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
trilIndices(n: number, k = 0, m?: number): [rows: number[], columns: number[]]
```

**See Also:** [`diagIndices`](../d-1/diagIndices.md) · [`diagIndicesFrom`](../d-1/diagIndicesFrom.md) · [`ind2sub`](../i-1/ind2sub.md) · [`ix`](../i-2/ix.md) · [`maskIndices`](../m-1/maskIndices.md) · [`ravelMultiIndex`](../r-1/ravelMultiIndex.md) · [`sub2ind`](../s-3/sub2ind.md) · [`trilIndicesFrom`](trilIndicesFrom.md)
<!-- END GENERATED -->

Lower-triangle indices of an `n × m` array (`numpy.tril_indices`).

## Details

- `n`, `m` — Row and column counts (`m` defaults to `n`).
- `k` — Diagonal offset (default 0).

## Examples

### Basic Examples

```ts
trilIndices(2); // => [[0, 1, 1], [0, 0, 1]]
```

## See Also

[`triuIndices`](../t-2/triuIndices.md) is the upper triangle.
