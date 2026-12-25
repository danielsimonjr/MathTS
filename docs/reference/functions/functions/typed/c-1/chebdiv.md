# chebdiv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
chebdiv(c1: RealSeriesOperand, c2: RealSeriesOperand): SeriesDivisionResult<number[]>
chebdiv(c1: SeriesOperand, c2: SeriesOperand): SeriesDivisionResult
```

**See Also:** [`cheb2poly`](cheb2poly.md) · [`chebadd`](chebadd.md) · [`chebcompanion`](chebcompanion.md) · [`chebder`](chebder.md) · [`chebfit`](chebfit.md) · [`chebfromroots`](chebfromroots.md) · [`chebgrid2d`](chebgrid2d.md) · [`chebgrid3d`](chebgrid3d.md)
<!-- END GENERATED -->

Quotient and remainder of two Chebyshev series, as `numpy.polynomial.chebyshev.chebdiv`: `c1 = quotient * c2 + remainder`. A zero divisor throws a `RangeError`.

## Details

- `c1` — Coefficients of the dividend, in ascending degree.
- `c2` — Coefficients of the divisor, in ascending degree.
- Returns `{ quotient, remainder }`; the degree of the remainder is below the degree of `c2`.

## Examples

### Basic Examples

```ts
chebdiv([1, 2, 3], [0, 1]); // => {quotient: [2, 6], remainder: [-2]}
```

## See Also

[[`chebadd`](chebadd.md)](chebadd.md), [[`chebsub`](../c-2/chebsub.md)](../c-2/chebsub.md), [[`chebmulx`](../c-2/chebmulx.md)](../c-2/chebmulx.md), [[`chebmul`](../c-2/chebmul.md)](../c-2/chebmul.md) of the same series family.
