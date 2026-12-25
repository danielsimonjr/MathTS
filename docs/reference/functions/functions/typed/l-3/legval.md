# legval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/legendre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/legendre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
legval(x: number, c: RealSeriesOperand, options?: boolean | SeriesEvalOptions): number
legval(x: readonly number[] | Float64Array, c: RealSeriesOperand, options?: boolean | SeriesEvalOptions): number[]
legval(x: SeriesOperand, c: SeriesOperand, options?: boolean | SeriesEvalOptions): SeriesValue | import("@danielsimonjr/mathts-geom...
```

**See Also:** [`leg2poly`](../l-2/leg2poly.md) · [`legadd`](../l-2/legadd.md) · [`legcompanion`](../l-2/legcompanion.md) · [`legder`](../l-2/legder.md) · [`legdiv`](../l-2/legdiv.md) · [`legfit`](../l-2/legfit.md) · [`legfromroots`](../l-2/legfromroots.md) · [`leggrid2d`](../l-2/leggrid2d.md)
<!-- END GENERATED -->

Value of a Legendre series at the points `x` by Clenshaw summation, as `numpy.polynomial.legendre.legval`. For coefficients of rank 2 or more, the first axis is the degree. By default every series is evaluated at every point (`[...c.shape.slice(1), ...x.shape]`); `tensor: false` (or `false`) broadcasts the points against the series. The `domain` option maps the points to the window of the family first.

## Details

- `x` — Real or complex point, (nested) array or Matrix of points.
- `c` — Coefficients of `P_0, P_1, ...`, real or complex, in ascending degree.
- `options` — `tensor` flag, or `{ tensor, domain, window }`.
- Returns the values, with the shape of `x` for one series.

## Examples

### Basic Examples

```ts
legval(0.5, [1, 2, 3]); // => 1.625
```

## See Also

[[`legadd`](../l-2/legadd.md)](../l-2/legadd.md), [[`legsub`](../l-2/legsub.md)](../l-2/legsub.md), [[`legmulx`](../l-2/legmulx.md)](../l-2/legmulx.md), [[`legmul`](../l-2/legmul.md)](../l-2/legmul.md) of the same series family.
