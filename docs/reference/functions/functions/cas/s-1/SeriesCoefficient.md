# SeriesCoefficient

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/series/series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/series/series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
SeriesCoefficient(expr: string | number | SeriesData, spec: readonly [string, SeriesCenter, number | string] | number | string, options: SeriesOptions = {}): string
```

**See Also:** [`BigO`](../b/BigO.md) · [`ComposeSeries`](../c-1/ComposeSeries.md) · [`InverseSeries`](../i-1/InverseSeries.md) · [`Series`](Series.md) · [`SeriesNormal`](SeriesNormal.md)
<!-- END GENERATED -->

The coefficient of one power in a series.

## Details

- `SeriesCoefficient(expr, [variable, center, power], options?)` returns the exact coefficient as text; a negative power reads the Laurent series.
- `SeriesCoefficient(series, power)` reads the coefficient of a SeriesData object.

## Examples

### Basic Examples

```ts
SeriesCoefficient('exp(x)', ['x', 0, 3]); // => '1/6'
SeriesCoefficient('1/sin(x)', ['x', 0, -1]); // => '1'
```

## See Also

[`Series`](Series.md), [`Coefficient`](../c-1/Coefficient.md), [`BigO`](../b/BigO.md).
