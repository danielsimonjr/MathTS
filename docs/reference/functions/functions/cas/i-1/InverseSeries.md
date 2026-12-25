# InverseSeries

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/series/series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/series/series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseSeries(series: SeriesData, variable?: string): SeriesData
```

**See Also:** [`BigO`](../b/BigO.md) · [`ComposeSeries`](../c-1/ComposeSeries.md) · [`Series`](../s-1/Series.md) · [`SeriesCoefficient`](../s-1/SeriesCoefficient.md) · [`SeriesNormal`](../s-1/SeriesNormal.md)
<!-- END GENERATED -->

The compositional inverse of a power series.

## Details

- `InverseSeries(series, variable?)` returns the series that composes with the given one to the variable; the series must have a non-zero coefficient of the first positive power.
- The result carries the same order.

## Examples

### Basic Examples

```ts
InverseSeries(Series('exp(x) - 1', ['x', 0, 4])).toString(); // => 'x - x^2/2 + x^3/3 - x^4/4 + O(x^5)'
```

## See Also

[`ComposeSeries`](../c-1/ComposeSeries.md), [`Series`](../s-1/Series.md), [`SeriesNormal`](../s-1/SeriesNormal.md).
