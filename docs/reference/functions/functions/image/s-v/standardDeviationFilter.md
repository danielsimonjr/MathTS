# standardDeviationFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/neighborhood-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/neighborhood-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
standardDeviationFilter<T extends FilterableData>(data: T, radius: number = 1): T
```

**See Also:** [`commonestFilter`](../c/commonestFilter.md) · [`harmonicMeanFilter`](../h/harmonicMeanFilter.md) · [`imageFilter`](../i-2/imageFilter.md) · [`rangeFilter`](../r/rangeFilter.md)
<!-- END GENERATED -->

Local sample standard deviation (Wolfram `StandardDeviationFilter`).

## Details

- `standardDeviationFilter(data, radius?)` writes the `N - 1`-denominator deviation of each window (default radius `1`), plane-wise on rasters.

## Examples

### Basic Examples

A two-step list.

```ts
standardDeviationFilter([2, 2, 4], 1); // => [0,1.1547005383792515,1.4142135623730951]
```

## See Also

[`stdfilt`](../s-v/stdfilt.md) is the MATLAB 2-D surface.
