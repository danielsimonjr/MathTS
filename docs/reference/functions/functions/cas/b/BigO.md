# BigO

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/series/series-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/series/series-data.ts)

**Surfaces:** functions export

**Usage**

```ts
BigO(variable: string, n: number, center: SeriesCenter = 0): SeriesData
```

**See Also:** [`ComposeSeries`](../c-1/ComposeSeries.md) · [`InverseSeries`](../i-1/InverseSeries.md) · [`Series`](../s-1/Series.md) · [`SeriesCoefficient`](../s-1/SeriesCoefficient.md) · [`SeriesNormal`](../s-1/SeriesNormal.md)
<!-- END GENERATED -->

A series object that carries only the error term O((variable - center)^n).

## Details

- `BigO(variable, n, center?)` returns a SeriesData without known terms whose error term is `O((variable - center)^n)`.
- Add it to an expression with `.add(expr)` to expand that expression to the same order.
- `n` must be a safe integer.

## Examples

### Basic Examples

```ts
BigO('x', 3).add('exp(x)').toString(); // => '1 + x + x^2/2 + O(x^3)'
```

### See Also

[`Series`](../s-1/Series.md) builds a series from an expression, and [`SeriesCoefficient`](../s-1/SeriesCoefficient.md) reads one coefficient.

```

```
