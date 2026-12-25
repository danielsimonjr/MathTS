# KuwaharaFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/wolfram-neighborhood-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/wolfram-neighborhood-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
KuwaharaFilter(data: readonly number[] | Float64Array, r: number): number[]
KuwaharaFilter(data: readonly (readonly number[])[], r: number): number[][]
KuwaharaFilter(data: SpatialData, r: number): number[] | number[][]
```

**See Also:** [`CornerFilter`](../c-1/CornerFilter.md) · [`EntropyFilter`](../e/EntropyFilter.md) · [`MaxFilter`](../m-1/MaxFilter.md) · [`MinFilter`](../m-1/MinFilter.md) · [`RidgeFilter`](../r-1/RidgeFilter.md)
<!-- END GENERATED -->

Edge-preserving Kuwahara filter.

## Details

- `KuwaharaFilter(data, r)` splits the `(2r + 1)` neighborhood into four overlapping squares of side `r + 1` that share the center element and returns the mean of the square with the smallest variance; the first one wins a tie, in the order top left, top right, bottom left, bottom right (Wolfram `KuwaharaFilter`).
- A 1-D array uses the left and the right segment.

## Examples

### Basic Examples

```ts
KuwaharaFilter([1, 5, 2, 8, 3], 1); // => [1, 3.5, 3.5, 5.5, 3]
```

## See Also

[`BilateralFilter`](../b-1/BilateralFilter.md) and [`MeanShiftFilter`](../m-1/MeanShiftFilter.md) are the other edge-preserving filters.
