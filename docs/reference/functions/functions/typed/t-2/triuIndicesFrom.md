# triuIndicesFrom

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/index-arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/index-arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
triuIndicesFrom(a: ArrayOpsInput, k = 0): [rows: number[], columns: number[]]
```

**See Also:** [`diagIndices`](../d-1/diagIndices.md) · [`diagIndicesFrom`](../d-1/diagIndicesFrom.md) · [`ind2sub`](../i-1/ind2sub.md) · [`ix`](../i-2/ix.md) · [`maskIndices`](../m-1/maskIndices.md) · [`ravelMultiIndex`](../r-1/ravelMultiIndex.md) · [`sub2ind`](../s-3/sub2ind.md) · [`trilIndices`](../t-1/trilIndices.md)
<!-- END GENERATED -->

Upper-triangle indices from the shape of an array (`numpy.triu_indices_from`).

## Details

- The result is a pair of zero-based row and column index arrays for entries on or above the chosen diagonal. The offset `k` is zero on the main diagonal, positive above it and negative below it.

## Examples

### Basic Examples

```ts
triuIndicesFrom([
  [1, 2],
  [3, 4],
]); // => [[0, 0, 1], [0, 1, 1]]
```

### Options

Exclude the main diagonal.

```ts
triuIndicesFrom(
  [
    [1, 2],
    [3, 4],
  ],
  1
); // => [[0], [1]]
```

## See Also

[`triuIndices`](triuIndices.md) takes the sizes directly.
