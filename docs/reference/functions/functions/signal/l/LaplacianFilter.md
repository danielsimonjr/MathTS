# LaplacianFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/image-spatial-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/image-spatial-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
LaplacianFilter(data: readonly number[] | Float64Array, r: GaussianScaleSpec): number[]
LaplacianFilter(data: readonly (readonly number[])[], r: GaussianScaleSpec): number[][]
LaplacianFilter(data: SpatialData, r: GaussianScaleSpec): number[] | number[][]
```

**See Also:** [`BilateralFilter`](../b-1/BilateralFilter.md) · [`GradientFilter`](../g-h/GradientFilter.md) · [`MeanShiftFilter`](../m-1/MeanShiftFilter.md) · [`TotalVariationFilter`](../t/TotalVariationFilter.md)
<!-- END GENERATED -->

Laplacian-of-Gaussian filter.

## Details

- `LaplacianFilter(data, r)` computes the second Gaussian derivative of the data, zero-mean and normalized so a constant or a linear field evaluates to 0 (Wolfram `LaplacianFilter`).
- A vector gives `d²(G * u)/dx²`; a 2-D array adds the terms of the two dimensions.

## Examples

### Basic Examples

```ts
LaplacianFilter([0, 1, 0, 1, 0], 2); // => [0.02074912658020143, -0.28631097151535245, 0.04149825316040286, -0.28631097151535245, 0.02074912658020143]
```

## See Also

[`GradientFilter`](../g-h/GradientFilter.md) is the first derivative.
