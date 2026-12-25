# legdiv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/legendre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/legendre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
legdiv(c1: RealSeriesOperand, c2: RealSeriesOperand): SeriesDivisionResult<number[]>
legdiv(c1: SeriesOperand, c2: SeriesOperand): SeriesDivisionResult
```

**See Also:** [`leg2poly`](leg2poly.md) · [`legadd`](legadd.md) · [`legcompanion`](legcompanion.md) · [`legder`](legder.md) · [`legfit`](legfit.md) · [`legfromroots`](legfromroots.md) · [`leggrid2d`](leggrid2d.md) · [`leggrid3d`](leggrid3d.md)
<!-- END GENERATED -->

Quotient and remainder of two Legendre series, as `numpy.polynomial.legendre.legdiv`: `c1 = quotient * c2 + remainder`. A zero divisor throws a `RangeError`.

## Details

- `c1` — Coefficients of the dividend, in ascending degree.
- `c2` — Coefficients of the divisor, in ascending degree.
- Returns `{ quotient, remainder }`; the degree of the remainder is below the degree of `c2`.

## Examples

### Basic Examples

```ts
legdiv([1, 2, 3], [0, 1]); // => {quotient: [2, 4.5], remainder: [-0.5]}
```

## See Also

[[`legadd`](legadd.md)](legadd.md), [[`legsub`](legsub.md)](legsub.md), [[`legmulx`](legmulx.md)](legmulx.md), [[`legmul`](legmul.md)](legmul.md) of the same series family.
