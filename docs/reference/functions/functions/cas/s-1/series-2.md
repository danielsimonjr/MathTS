# series

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/series.ts)

**Surfaces:** functions export

**Usage**

```ts
series(expr: string, varName: string, x0: f64 | SeriesCenter = 0, n: number = 5, options: SeriesTextOptions = {}): string
```

**See Also:** [`multivariateTaylor`](../m/multivariateTaylor.md) · [`seriesCoefficient`](seriesCoefficient-2.md) · [`taylor`](../t-z/taylor.md)
<!-- END GENERATED -->

The power series of an expression (lowercase name).

## Details

- `series(expr, variable, center?, order?, options?)` expands the expression into a power series at the center (default 0) to the order (default 5) and returns the text; `options.exact: true` gives exact coefficients, Puiseux series and expansions at a singular center.

## Examples

### Basic Examples

```ts
series('exp(x)', 'x'); // => '1 + x + x^2/2 + x^3/6 + x^4/24 + x^5/120'
```

### Scope

```ts
series('1/(1 - x)', 'x', 0, 3, { exact: true }); // => '1 + x + x^2 + x^3'
```

### See Also

`[Series](Series.md)`, `[taylor](../t-z/taylor.md)`, `[SeriesCoefficient](SeriesCoefficient.md)`
