# SeriesNormal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/series/series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/series/series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
SeriesNormal(series: SeriesData): string
```

**See Also:** [`BigO`](../b/BigO.md) · [`ComposeSeries`](../c-1/ComposeSeries.md) · [`InverseSeries`](../i-1/InverseSeries.md) · [`Series`](Series.md) · [`SeriesCoefficient`](SeriesCoefficient.md)
<!-- END GENERATED -->

A series without its error term.

## Details

- `SeriesNormal(series)` returns the known terms of a SeriesData object as text, without `O(...)`.

## Examples

### Basic Examples

```ts
SeriesNormal(Series('exp(x)', ['x', 0, 2])); // => '1 + x + x^2/2'
```

## See Also

[`Series`](Series.md), [`BigO`](../b/BigO.md), [`SeriesCoefficient`](SeriesCoefficient.md).
