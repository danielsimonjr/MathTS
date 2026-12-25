# BilateralFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/image-spatial-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/image-spatial-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
BilateralFilter(data: readonly number[] | Float64Array, r: number, mu: number, opts?: BilateralFilterOptions): number[]
BilateralFilter(data: readonly (readonly number[])[], r: number, mu: number, opts?: BilateralFilterOptions): number[][]
BilateralFilter(data: SpatialData, r: number, mu: number, opts?: BilateralFilterOptions): number[] | number[][]
```

**See Also:** [`GradientFilter`](../g-h/GradientFilter.md) · [`LaplacianFilter`](../l/LaplacianFilter.md) · [`MeanShiftFilter`](../m-1/MeanShiftFilter.md) · [`TotalVariationFilter`](../t/TotalVariationFilter.md)
<!-- END GENERATED -->

Edge-preserving bilateral filter.

## Details

- `BilateralFilter(data, r, mu, opts?)` weights each neighbor by `exp(-dist² / (2 r²)) · exp(-(v_q - v_p)² / (2 mu²))`, so flat regions smooth while sharp edges keep their height (Wolfram `BilateralFilter`).
- `r` is the spatial radius and `mu` the range width; a vector, a 2-D array or a higher-rank array works.

## Examples

### Basic Examples

```ts
BilateralFilter([0, 0, 10, 10, 0, 0], 1, 2); // => [0.0000023129714704259057, 0.00001567200222328933, 9.999979136305472, 9.999979136305472, 0.00001567200222328933, 0.0000023129714704259057]
```

## See Also

[`MeanShiftFilter`](../m-1/MeanShiftFilter.md) and [`TotalVariationFilter`](../t/TotalVariationFilter.md) preserve edges by other means.
