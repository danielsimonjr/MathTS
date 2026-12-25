# commonestFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/neighborhood-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/neighborhood-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
commonestFilter<T extends FilterableData>(data: T, radius: number = 1): T
```

**See Also:** [`harmonicMeanFilter`](../h/harmonicMeanFilter.md) · [`imageFilter`](../i-2/imageFilter.md) · [`rangeFilter`](../r/rangeFilter.md) · [`standardDeviationFilter`](../s-v/standardDeviationFilter.md)
<!-- END GENERATED -->

Local mode (most common value) of a window (Wolfram `CommonestFilter`).

## Details

- `commonestFilter(data, radius?)` writes the most frequent value of each window (default radius `1`); ties pick the smallest value. Lists and rasters both work.

## Examples

### Basic Examples

Ones dominate every window.

```ts
commonestFilter([1, 1, 5, 1, 1], 1); // => [1,1,1,1,1]
```

## See Also

[`modefilt`](../m/modefilt.md) is the Mathcad surface, and [`standardDeviationFilter`](../s-v/standardDeviationFilter.md) the spread measure.
