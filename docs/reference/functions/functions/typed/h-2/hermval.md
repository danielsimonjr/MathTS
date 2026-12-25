# hermval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermval(x: number, c: RealSeriesOperand, options?: boolean | SeriesEvalOptions): number
hermval(x: readonly number[] | Float64Array, c: RealSeriesOperand, options?: boolean | SeriesEvalOptions): number[]
hermval(x: SeriesOperand, c: SeriesOperand, options?: boolean | SeriesEvalOptions): SeriesValue | import("@danielsimonjr/mathts-geom...
```

**See Also:** [`herm2poly`](../h-1/herm2poly.md) · [`hermadd`](../h-1/hermadd.md) · [`hermcompanion`](../h-1/hermcompanion.md) · [`hermder`](../h-1/hermder.md) · [`hermdiv`](../h-1/hermdiv.md) · [`hermfit`](hermfit.md) · [`hermfromroots`](hermfromroots.md) · [`hermgrid2d`](hermgrid2d.md)
<!-- END GENERATED -->

Value of a Hermite series at the points `x` by Clenshaw summation, as `numpy.polynomial.hermite.hermval`. For coefficients of rank 2 or more, the first axis is the degree. By default every series is evaluated at every point (`[...c.shape.slice(1), ...x.shape]`); `tensor: false` (or `false`) broadcasts the points against the series. The `domain` option maps the points to the window of the family first.

## Details

- `x` — Real or complex point, (nested) array or Matrix of points.
- `c` — Coefficients of `H_0, H_1, ...`, real or complex, in ascending degree.
- `options` — `tensor` flag, or `{ tensor, domain, window }`.
- Returns the values, with the shape of `x` for one series.

## Examples

### Basic Examples

```ts
hermval(0.5, [1, 2, 3]); // => 0
```

## See Also

[[`hermadd`](../h-1/hermadd.md)](../h-1/hermadd.md), [[`hermsub`](hermsub.md)](hermsub.md), [[`hermmulx`](hermmulx.md)](hermmulx.md), [[`hermmul`](hermmul.md)](hermmul.md) of the same series family.
