# GradientFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/image-spatial-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/image-spatial-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
GradientFilter(data: readonly number[] | Float64Array, r: GaussianScaleSpec, opts?: GradientFilterOptions): number[]
GradientFilter(data: readonly (readonly number[])[], r: GaussianScaleSpec, opts?: GradientFilterOptions): number[][]
GradientFilter(data: SpatialData, r: GaussianScaleSpec, opts?: GradientFilterOptions): number[] | number[][]
```

**See Also:** [`BilateralFilter`](../b-1/BilateralFilter.md) · [`LaplacianFilter`](../l/LaplacianFilter.md) · [`MeanShiftFilter`](../m-1/MeanShiftFilter.md) · [`TotalVariationFilter`](../t/TotalVariationFilter.md)
<!-- END GENERATED -->

Gaussian-derivative gradient magnitude.

## Details

- `GradientFilter(data, r, opts?)` filters the data with normalized first-order Gaussian derivative kernels of scale `sigma = r / 2` and radius `ceil(r)` (or an explicit `[radius, sigma]`), matching Wolfram `GradientFilter`.
- A vector gives the magnitude of the derivative (signed with `{ signed: true }`), and a 2-D array the magnitude `sqrt((du/dx)² + (du/dy)²)`.

## Examples

### Basic Examples

```ts
GradientFilter([0, 1, 4, 1, 0], 2); // => [0.7358020888780686, 1.1746926889267595, 0, 1.1746926889267595, 0.7358020888780686]
```

## See Also

[`LaplacianFilter`](../l/laplacianFilter.md) takes the second derivative.
