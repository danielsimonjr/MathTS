# taylor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/series.ts)

**Surfaces:** functions export

**Usage**

```ts
taylor(expr: string, varName: string, x0: f64 | SeriesCenter = 0, n: number = 5, options: SeriesTextOptions = {}): string
```

**See Also:** [`multivariateTaylor`](../m/multivariateTaylor.md) · [`series`](../s-1/series-2.md) · [`seriesCoefficient`](../s-1/seriesCoefficient-2.md)
<!-- END GENERATED -->

The Taylor polynomial in one variable.

## Details

- `taylor(expr, x, point?, order?, options?)` expands at the point (default 0, Maclaurin) to the order (default 5); `options.exact: true` gives exact coefficients in place of 10-digit decimals. A BigNumber or Fraction is accepted for the point.
- Throws a RangeError for `exact` when the expression has no Taylor series at the point.

## Examples

### Basic Examples

```ts
taylor('exp(x)', 'x', 0, 4); // => '1 + x + 0.5*x^2 + 0.1666666667*x^3 + 0.04166666667*x^4'
```

### Scope

```ts
taylor('exp(x)', 'x', 0, 4, { exact: true }); // => '1 + x + x^2/2 + x^3/6 + x^4/24'
```

## See Also

[`series`](../s-1/series-2.md), [`multivariateTaylor`](../m/multivariateTaylor.md), [`Series`](../s-1/Series.md)
