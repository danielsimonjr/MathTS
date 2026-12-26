# seriesCoefficient

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/series.ts)

**Surfaces:** functions export

**Usage**

```ts
seriesCoefficient(expr: string, varName: string, x0: f64, k: number): f64
seriesCoefficient(expr: string, varName: string, x0: f64 | SeriesCenter, k: number | string, options: SeriesTextOptions & { exact: true }): string
seriesCoefficient(expr: string, varName: string, x0: f64 | SeriesCenter, k: number | string, options: SeriesTextOptions = {}): f64 | string
```

**See Also:** [`multivariateTaylor`](../m/multivariateTaylor.md) · [`series`](series-2.md) · [`taylor`](../t-z/taylor.md)
<!-- END GENERATED -->

One coefficient of a power series (lowercase name).

## Details

- `seriesCoefficient(expr, variable, center, power, options?)` reads the Taylor coefficient of the power; `options.exact: true` returns the exact coefficient as text (`'1/6'`), and a negative or fractional power needs `exact`.

## Examples

### Basic Examples

```ts
seriesCoefficient('exp(x)', 'x', 0, 2); // => 0.5
```

## See Also

[`SeriesCoefficient`](SeriesCoefficient.md), [`series`](series-2.md), [`taylor`](../t-z/taylor.md)
