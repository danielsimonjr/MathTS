# hermediv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermediv(c1: RealSeriesOperand, c2: RealSeriesOperand): SeriesDivisionResult<number[]>
hermediv(c1: SeriesOperand, c2: SeriesOperand): SeriesDivisionResult
```

**See Also:** [`herme2poly`](herme2poly.md) · [`hermeadd`](hermeadd.md) · [`hermecompanion`](hermecompanion.md) · [`hermeder`](hermeder.md) · [`hermefit`](hermefit.md) · [`hermefromroots`](hermefromroots.md) · [`hermegauss`](hermegauss.md) · [`hermegrid2d`](hermegrid2d.md)
<!-- END GENERATED -->

Quotient and remainder of two HermiteE series, as `numpy.polynomial.hermite_e.hermediv`: `c1 = quotient * c2 + remainder`. A zero divisor throws a `RangeError`.

## Details

- `c1` — Coefficients of the dividend, in ascending degree.
- `c2` — Coefficients of the divisor, in ascending degree.
- Returns `{ quotient, remainder }`; the degree of the remainder is below the degree of `c2`.

## Examples

### Basic Examples

```ts
hermediv([1, 2, 3], [0, 1]); // => {quotient: [2, 3], remainder: [-2]}
```

## See Also

[[`hermeadd`](hermeadd.md)](hermeadd.md), [[`hermesub`](hermesub.md)](hermesub.md), [[`hermemulx`](hermemulx.md)](hermemulx.md), [[`hermemul`](hermemul.md)](hermemul.md) of the same series family.
