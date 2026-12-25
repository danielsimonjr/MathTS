# hermdiv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermdiv(c1: RealSeriesOperand, c2: RealSeriesOperand): SeriesDivisionResult<number[]>
hermdiv(c1: SeriesOperand, c2: SeriesOperand): SeriesDivisionResult
```

**See Also:** [`herm2poly`](herm2poly.md) · [`hermadd`](hermadd.md) · [`hermcompanion`](hermcompanion.md) · [`hermder`](hermder.md) · [`hermfit`](../h-2/hermfit.md) · [`hermfromroots`](../h-2/hermfromroots.md) · [`hermgrid2d`](../h-2/hermgrid2d.md) · [`hermgrid3d`](../h-2/hermgrid3d.md)
<!-- END GENERATED -->

Quotient and remainder of two Hermite series, as `numpy.polynomial.hermite.hermdiv`: `c1 = quotient * c2 + remainder`. A zero divisor throws a `RangeError`.

## Details

- `c1` — Coefficients of the dividend, in ascending degree.
- `c2` — Coefficients of the divisor, in ascending degree.
- Returns `{ quotient, remainder }`; the degree of the remainder is below the degree of `c2`.

## Examples

### Basic Examples

```ts
hermdiv([1, 2, 3], [0, 1]); // => {quotient: [2, 3], remainder: [-5]}
```

## See Also

[[`hermadd`](hermadd.md)](hermadd.md), [[`hermsub`](../h-2/hermsub.md)](../h-2/hermsub.md), [[`hermmulx`](../h-2/hermmulx.md)](../h-2/hermmulx.md), [[`hermmul`](../h-2/hermmul.md)](../h-2/hermmul.md) of the same series family.
