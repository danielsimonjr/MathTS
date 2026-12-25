# hermeval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermeval(x: number, c: RealSeriesOperand, options?: boolean | SeriesEvalOptions): number
hermeval(x: readonly number[] | Float64Array, c: RealSeriesOperand, options?: boolean | SeriesEvalOptions): number[]
hermeval(x: SeriesOperand, c: SeriesOperand, options?: boolean | SeriesEvalOptions): SeriesValue | import("@danielsimonjr/mathts-geom...
```

**See Also:** [`herme2poly`](../h-1/herme2poly.md) · [`hermeadd`](../h-1/hermeadd.md) · [`hermecompanion`](../h-1/hermecompanion.md) · [`hermeder`](../h-1/hermeder.md) · [`hermediv`](../h-1/hermediv.md) · [`hermefit`](../h-1/hermefit.md) · [`hermefromroots`](../h-1/hermefromroots.md) · [`hermegauss`](../h-1/hermegauss.md)
<!-- END GENERATED -->

Value of a HermiteE series at the points `x` by Clenshaw summation, as `numpy.polynomial.hermite_e.hermeval`. For coefficients of rank 2 or more, the first axis is the degree. By default every series is evaluated at every point (`[...c.shape.slice(1), ...x.shape]`); `tensor: false` (or `false`) broadcasts the points against the series. The `domain` option maps the points to the window of the family first.

## Details

- `x` — Real or complex point, (nested) array or Matrix of points.
- `c` — Coefficients of `He_0, He_1, ...`, real or complex, in ascending degree.
- `options` — `tensor` flag, or `{ tensor, domain, window }`.
- Returns the values, with the shape of `x` for one series.

## Examples

### Basic Examples

```ts
hermeval(0.5, [1, 2, 3]); // => -0.25
```

## See Also

[[`hermeadd`](../h-1/hermeadd.md)](../h-1/hermeadd.md), [[`hermesub`](../h-1/hermesub.md)](../h-1/hermesub.md), [[`hermemulx`](../h-1/hermemulx.md)](../h-1/hermemulx.md), [[`hermemul`](../h-1/hermemul.md)](../h-1/hermemul.md) of the same series family.
