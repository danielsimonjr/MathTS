# RidgeFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/wolfram-neighborhood-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/wolfram-neighborhood-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
RidgeFilter(data: readonly number[] | Float64Array, sigma?: number): number[]
RidgeFilter(data: readonly (readonly number[])[], sigma?: number): number[][]
RidgeFilter(data: SpatialData, sigma: number = 1): number[] | number[][]
```

**See Also:** [`CornerFilter`](../c-1/CornerFilter.md) · [`EntropyFilter`](../e/EntropyFilter.md) · [`KuwaharaFilter`](../k/KuwaharaFilter.md) · [`MaxFilter`](../m-1/MaxFilter.md) · [`MinFilter`](../m-1/MinFilter.md)
<!-- END GENERATED -->

Ridge measure of a bright line.

## Details

- `RidgeFilter(data, sigma?)` measures `max(0, -l)`, where `l` is the smallest eigenvalue of the Hessian of the data smoothed with a Gaussian of standard deviation `sigma`; 1-D data uses the second derivative.
- A bright line gives a positive value; dark lines and flat areas give 0.

## Examples

### Basic Examples

```ts
RidgeFilter([0, 0, 1, 0, 0]); // => [0, 0, 0.3991961779038055, 0, 0]
```

## See Also

[`GradientFilter`](../g-h/GradientFilter.md) and [`LaplacianFilter`](../l/laplacianFilter.md) are the other derivative filters.
