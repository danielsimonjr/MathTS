# MaxFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/wolfram-neighborhood-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/wolfram-neighborhood-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
MaxFilter(data: readonly number[] | Float64Array, r: NeighborhoodRadius): number[]
MaxFilter(data: readonly (readonly number[])[], r: NeighborhoodRadius): number[][]
MaxFilter(data: unknown, r: NeighborhoodRadius): unknown
MaxFilter(data: unknown, r: NeighborhoodRadius): unknown
```

**See Also:** [`CornerFilter`](../c-1/CornerFilter.md) · [`EntropyFilter`](../e/EntropyFilter.md) · [`KuwaharaFilter`](../k/KuwaharaFilter.md) · [`MinFilter`](MinFilter.md) · [`RidgeFilter`](../r-1/RidgeFilter.md)
<!-- END GENERATED -->

Maximum filter of a neighborhood.

## Details

- `MaxFilter(data, r)` replaces each element by the maximum of its neighborhood of `2r + 1` elements in each dimension, smaller at the edges (Wolfram `MaxFilter`).
- A neighborhood that holds `NaN` gives `NaN`.

## Examples

### Basic Examples

```ts
MaxFilter([1, 5, 2, 8, 3], 1); // => [5, 5, 8, 8, 8]
```

## See Also

[`MinFilter`](MinFilter.md) takes the minimum of the same neighborhood.
