# chebval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
chebval(x: number, c: RealSeriesOperand, options?: boolean | SeriesEvalOptions): number
chebval(x: readonly number[] | Float64Array, c: RealSeriesOperand, options?: boolean | SeriesEvalOptions): number[]
chebval(x: SeriesOperand, c: SeriesOperand, options?: boolean | SeriesEvalOptions): SeriesValue | import("@danielsimonjr/mathts-geom...
```

**See Also:** [`cheb2poly`](../c-1/cheb2poly.md) · [`chebadd`](../c-1/chebadd.md) · [`chebcompanion`](../c-1/chebcompanion.md) · [`chebder`](../c-1/chebder.md) · [`chebdiv`](../c-1/chebdiv.md) · [`chebfit`](../c-1/chebfit.md) · [`chebfromroots`](../c-1/chebfromroots.md) · [`chebgrid2d`](../c-1/chebgrid2d.md)
<!-- END GENERATED -->

Value of a Chebyshev series at the points `x` by Clenshaw summation, as `numpy.polynomial.chebyshev.chebval`. For coefficients of rank 2 or more, the first axis is the degree. By default every series is evaluated at every point (`[...c.shape.slice(1), ...x.shape]`); `tensor: false` (or `false`) broadcasts the points against the series. The `domain` option maps the points to the window of the family first.

## Details

- `x` — Real or complex point, (nested) array or Matrix of points.
- `c` — Coefficients of `T_0, T_1, ...`, real or complex, in ascending degree.
- `options` — `tensor` flag, or `{ tensor, domain, window }`.
- Returns the values, with the shape of `x` for one series.

## Examples

### Basic Examples

```ts
chebval(0.5, [1, 2, 3]); // => 0.5
```

## See Also

[[`chebadd`](../c-1/chebadd.md)](../c-1/chebadd.md), [[`chebsub`](chebsub.md)](chebsub.md), [[`chebmulx`](chebmulx.md)](chebmulx.md), [[`chebmul`](chebmul.md)](chebmul.md) of the same series family.
