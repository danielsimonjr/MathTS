# lagdiv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
lagdiv(c1: RealSeriesOperand, c2: RealSeriesOperand): SeriesDivisionResult<number[]>
lagdiv(c1: SeriesOperand, c2: SeriesOperand): SeriesDivisionResult
```

**See Also:** [`lag2poly`](lag2poly.md) · [`lagadd`](lagadd.md) · [`lagcompanion`](lagcompanion.md) · [`lagder`](lagder.md) · [`lagfit`](lagfit.md) · [`lagfromroots`](lagfromroots.md) · [`laggrid2d`](laggrid2d.md) · [`laggrid3d`](laggrid3d.md)
<!-- END GENERATED -->

Quotient and remainder of two Laguerre series, as `numpy.polynomial.laguerre.lagdiv`: `c1 = quotient * c2 + remainder`. A zero divisor throws a `RangeError`.

## Details

- `c1` — Coefficients of the dividend, in ascending degree.
- `c2` — Coefficients of the divisor, in ascending degree.
- Returns `{ quotient, remainder }`; the degree of the remainder is below the degree of `c2`.

## Examples

### Basic Examples

```ts
lagdiv([1, 2, 3], [0, 1]); // => {quotient: [5, 1.5], remainder: [-0.5]}
```

## See Also

[[`lagadd`](lagadd.md)](lagadd.md), [[`lagsub`](lagsub.md)](lagsub.md), [[`lagmulx`](lagmulx.md)](lagmulx.md), [[`lagmul`](lagmul.md)](lagmul.md) of the same series family.
