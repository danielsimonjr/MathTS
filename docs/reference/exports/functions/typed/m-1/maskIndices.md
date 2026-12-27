# maskIndices

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/indexing-binning/index-arithmetic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/indexing-binning/index-arithmetic.ts)

**Surfaces:** functions export

**Usage**

```ts
maskIndices(n: number, maskFunction: (ones: number[][], k: number) => unknown, k = 0): number[][]
```

**See Also:** [`diagIndices`](../d-1/diagIndices.md) · [`diagIndicesFrom`](../d-1/diagIndicesFrom.md) · [`ind2sub`](../i-1/ind2sub.md) · [`ix`](../i-2/ix.md) · [`ravelMultiIndex`](../r-1/ravelMultiIndex.md) · [`sub2ind`](../s-3/sub2ind.md) · [`trilIndices`](../t-1/trilIndices.md) · [`trilIndicesFrom`](../t-1/trilIndicesFrom.md)
<!-- END GENERATED -->

Indices of the entries a mask function keeps (`numpy.mask_indices`).

## Details

- `n` — Side length of the implicit ones matrix.
- `maskFunction` — Called as `maskFunction(ones, k)`; `tril` and `triu` fit.
- `k` — Second argument of the mask function (default 0).

## Examples

### Basic Examples

```ts
maskIndices(2, (ones) => ones.map((row, i) => row.map((x, j) => (i === j ? x : 0)))); // => [[0, 1], [0, 1]]
```

## See Also

[`trilIndices`](../t-1/trilIndices.md) and [`triuIndices`](../t-2/triuIndices.md) are the fixed triangle forms.
