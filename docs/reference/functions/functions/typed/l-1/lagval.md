# lagval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
lagval(x: number, c: RealSeriesOperand, options?: boolean | SeriesEvalOptions): number
lagval(x: readonly number[] | Float64Array, c: RealSeriesOperand, options?: boolean | SeriesEvalOptions): number[]
lagval(x: SeriesOperand, c: SeriesOperand, options?: boolean | SeriesEvalOptions): SeriesValue | import("@danielsimonjr/mathts-geom...
```

**See Also:** [`lag2poly`](lag2poly.md) · [`lagadd`](lagadd.md) · [`lagcompanion`](lagcompanion.md) · [`lagder`](lagder.md) · [`lagdiv`](lagdiv.md) · [`lagfit`](lagfit.md) · [`lagfromroots`](lagfromroots.md) · [`laggrid2d`](laggrid2d.md)
<!-- END GENERATED -->

Value of a Laguerre series at the points `x` by Clenshaw summation, as `numpy.polynomial.laguerre.lagval`. For coefficients of rank 2 or more, the first axis is the degree. By default every series is evaluated at every point (`[...c.shape.slice(1), ...x.shape]`); `tensor: false` (or `false`) broadcasts the points against the series. The `domain` option maps the points to the window of the family first.

## Details

- `x` — Real or complex point, (nested) array or Matrix of points.
- `c` — Coefficients of `L_0, L_1, ...`, real or complex, in ascending degree.
- `options` — `tensor` flag, or `{ tensor, domain, window }`.
- Returns the values, with the shape of `x` for one series.

## Examples

### Basic Examples

```ts
lagval(0.5, [1, 2, 3]); // => 2.375
```

## See Also

[[`lagadd`](lagadd.md)](lagadd.md), [[`lagsub`](lagsub.md)](lagsub.md), [[`lagmulx`](lagmulx.md)](lagmulx.md), [[`lagmul`](lagmul.md)](lagmul.md) of the same series family.
