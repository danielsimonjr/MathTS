# MinFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/wolfram-neighborhood-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/wolfram-neighborhood-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
MinFilter(data: readonly number[] | Float64Array, r: NeighborhoodRadius): number[]
MinFilter(data: readonly (readonly number[])[], r: NeighborhoodRadius): number[][]
MinFilter(data: unknown, r: NeighborhoodRadius): unknown
MinFilter(data: unknown, r: NeighborhoodRadius): unknown
```

**See Also:** [`CornerFilter`](../c-1/CornerFilter.md) · [`EntropyFilter`](../e/EntropyFilter.md) · [`KuwaharaFilter`](../k/KuwaharaFilter.md) · [`MaxFilter`](MaxFilter.md) · [`RidgeFilter`](../r-1/RidgeFilter.md)
<!-- END GENERATED -->

Minimum filter of a neighborhood.

## Details

- `MinFilter(data, r)` replaces each element by the minimum of its neighborhood of `2r + 1` elements in each dimension, smaller at the edges (Wolfram `MinFilter`).
- A neighborhood that holds `NaN` gives `NaN`; `minimumFilter` is the SciPy form.

## Examples

### Basic Examples

```ts
MinFilter([1, 5, 2, 8, 3], 1); // => [1, 1, 2, 2, 3]
```

## See Also

[`MaxFilter`](MaxFilter.md) takes the maximum, and [`KuwaharaFilter`](../k/KuwaharaFilter.md) the low-variance quarter.
