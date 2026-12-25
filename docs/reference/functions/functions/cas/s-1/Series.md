# Series

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/series/series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/series/series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
Series(expr: string | number, specs: | readonly [string, SeriesCenter, number] | ReadonlyArray<readonly [string, SeriesCenter, number]>, options: SeriesOptions = {}): SeriesData
```

**See Also:** [`BigO`](../b/BigO.md) · [`ComposeSeries`](../c-1/ComposeSeries.md) · [`InverseSeries`](../i-1/InverseSeries.md) · [`SeriesCoefficient`](SeriesCoefficient.md) · [`SeriesNormal`](SeriesNormal.md)
<!-- END GENERATED -->

The exact power series of an expression.

## Details

- `Series(expr, [variable, center, order], options?)` builds a SeriesData: a Taylor, Laurent or Puiseux series at a finite center, and powers of `1/x` at an infinite center. With several specs the series expands in the last variable first, and the outer coefficients hold the known terms of the inner series.
- Coefficients are exact; a logarithm of the base can be part of a coefficient (as for `x^x` at 0).
- `.toString()` reads the series as text with its error term, `.normal()` without it.
- Throws a RangeError when the expression has an essential singularity at the center.

## Examples

### Basic Examples

```ts
Series('1/sin(x)', ['x', 0, 3]).toString(); // => '1/x + x/6 + 7*x^3/360 + O(x^4)'
Series('sqrt(x)*exp(x)', ['x', 0, 2]).normal(); // => 'sqrt(x) + x^(3/2)'
```

## See Also

[`SeriesCoefficient`](SeriesCoefficient.md), [`SeriesNormal`](SeriesNormal.md), [`BigO`](../b/BigO.md), [`ComposeSeries`](../c-1/ComposeSeries.md).
