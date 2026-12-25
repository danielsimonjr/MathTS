# ComposeSeries

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/series/series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/series/series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
ComposeSeries(...series: SeriesData[]): SeriesData
```

**See Also:** [`BigO`](../b/BigO.md) · [`InverseSeries`](../i-1/InverseSeries.md) · [`Series`](../s-1/Series.md) · [`SeriesCoefficient`](../s-1/SeriesCoefficient.md) · [`SeriesNormal`](../s-1/SeriesNormal.md)
<!-- END GENERATED -->

The composition of power series.

## Details

- `ComposeSeries(s1, s2, ...)` gives the series of the composition; the constant term of each series must be the center of the series before it.
- The result holds the variable of the last series.

## Examples

### Basic Examples

```ts
ComposeSeries(Series('exp(x)', ['x', 0, 3]), Series('sin(x)', ['x', 0, 3])).toString(); // => '1 + x + x^2/2 + O(x^4)'
```

## See Also

[`InverseSeries`](../i-1/InverseSeries.md), [`Series`](../s-1/Series.md), [`BigO`](../b/BigO.md).
