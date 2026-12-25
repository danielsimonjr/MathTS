# MeanShiftFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/image-spatial-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/image-spatial-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
MeanShiftFilter(data: readonly number[] | Float64Array, r: number, d: number, opts?: MeanShiftFilterOptions): number[]
MeanShiftFilter(data: readonly (readonly number[])[], r: number, d: number, opts?: MeanShiftFilterOptions): number[][]
MeanShiftFilter(data: SpatialData, r: number, d: number, opts?: MeanShiftFilterOptions): number[] | number[][]
```

**See Also:** [`BilateralFilter`](../b-1/BilateralFilter.md) · [`GradientFilter`](../g-h/GradientFilter.md) · [`LaplacianFilter`](../l/LaplacianFilter.md) · [`TotalVariationFilter`](../t/TotalVariationFilter.md)
<!-- END GENERATED -->

Edge-preserving mean-shift filter.

## Details

- `MeanShiftFilter(data, r, d, opts?)` iteratively replaces each sample with the mean of its spatial neighbors within the radius `r` whose values lie within the distance `d` of the current estimate (Wolfram `MeanShiftFilter`).
- The iteration stops when estimates stop moving; the shape of the data is kept.

## Examples

### Basic Examples

```ts
MeanShiftFilter([0, 0, 10, 0, 0], 1, 5); // => [0, 0, 10, 0, 0]
```

## See Also

[`BilateralFilter`](../b-1/BilateralFilter.md) and [`KuwaharaFilter`](../k/KuwaharaFilter.md) are the other edge-preserving filters.
