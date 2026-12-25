# TotalVariationFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/image-spatial-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/image-spatial-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
TotalVariationFilter(data: readonly number[] | Float64Array, reg?: number, opts?: TotalVariationFilterOptions): number[]
TotalVariationFilter(data: readonly (readonly number[])[], reg?: number, opts?: TotalVariationFilterOptions): number[][]
TotalVariationFilter(data: SpatialData, reg = 0.25, opts?: TotalVariationFilterOptions): number[] | number[][]
```

**See Also:** [`BilateralFilter`](../b-1/BilateralFilter.md) · [`GradientFilter`](../g-h/GradientFilter.md) · [`LaplacianFilter`](../l/LaplacianFilter.md) · [`MeanShiftFilter`](../m-1/MeanShiftFilter.md)
<!-- END GENERATED -->

Total-variation denoising filter.

## Details

- `TotalVariationFilter(data, reg?, opts?)` solves `min_u 0.5 ||u - f||² + reg · TV(u)` by Chambolle's dual projection, preserving the mean and sharp jumps of the signal while suppressing noise (Wolfram `TotalVariationFilter`).
- `reg` is the regularization weight (default 1).

## Examples

### Basic Examples

```ts
TotalVariationFilter([0, 10, 10, 0], 1); // => [0.9999999814155415, 9.000000018584458, 9.000000018584458, 0.9999999814155415]
```

## See Also

[`BilateralFilter`](../b-1/BilateralFilter.md) preserves edges through weights instead of a penalty.
