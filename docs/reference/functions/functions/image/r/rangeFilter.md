# rangeFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-objects/neighborhood-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-objects/neighborhood-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
rangeFilter<T extends FilterableData>(data: T, radius: number = 1): T
```

**See Also:** [`commonestFilter`](../c/commonestFilter.md) · [`harmonicMeanFilter`](../h/harmonicMeanFilter.md) · [`imageFilter`](../i-2/imageFilter.md) · [`standardDeviationFilter`](../s-v/standardDeviationFilter.md)
<!-- END GENERATED -->

Local range over a box window (Wolfram ` min`/`max`-difference filter).

## Details

- `rangeFilter(data, radius?)` writes `max - min` over each `(2 * radius + 1)`-wide window (default radius `1`), plane-wise; non-numeric windows with `NaN` propagate it.

## Examples

### Basic Examples

Every 3x3 window of this gradient contains `0` and `3`.

```ts
rangeFilter(
  [
    [0, 1],
    [2, 3],
  ],
  1
); // => [[3,3],[3,3]]
```

## See Also

[`rangefilt`](../r/rangefilt.md) is the MATLAB surface, and [`standardDeviationFilter`](../s-v/standardDeviationFilter.md) the linear spread measure.
