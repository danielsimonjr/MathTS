# chebfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
chebfit(x: RealVectorInput, y: readonly number[] | Float64Array, deg: number | readonly number[], options: SeriesFitOptions & { full: true; }): SeriesFitResul...
chebfit(x: RealVectorInput, y: SeriesOperand, deg: number | readonly number[], options: SeriesFitOptions & { full: true; }): Series...
chebfit(x: readonly number[] | Float64Array, y: readonly number[] | Float64Array, deg: number | readonly number[], options?: SeriesFitOptions & { full?: false; }): number[]
chebfit(x: RealVectorInput, y: SeriesOperand, deg: number | readonly number[], options?: SeriesFitOptions): SeriesValue | import("@dani...
```

**See Also:** [`cheb2poly`](cheb2poly.md) · [`chebadd`](chebadd.md) · [`chebcompanion`](chebcompanion.md) · [`chebder`](chebder.md) · [`chebdiv`](chebdiv.md) · [`chebfromroots`](chebfromroots.md) · [`chebgrid2d`](chebgrid2d.md) · [`chebgrid3d`](chebgrid3d.md)
<!-- END GENERATED -->

Least-squares fit of a Chebyshev series to data, as `numpy.polynomial.chebyshev.chebfit`. The solve uses the SVD of the Vandermonde matrix with columns of unit norm. NumPy warns about a rank-deficient system; here, read [`rank`](../r-1/rank.md) from the result with `full: true`.

## Details

- `x` — Real sample points.
- `y` — Real or complex data, a vector or one column for each data set.
- `deg` — Largest degree, or a list of the degrees to include.
- `options` — `{ w, rcond, full, domain, window }`; `domain` maps `x` to the window of the family first.
- Returns the coefficients, or a `SeriesFitResult` with `full: true`.

## Examples

### Basic Examples

```ts
chebfit([0, 1, 2], [1, 3, 5], 1); // => [1.0000000000000002, 1.9999999999999991]
```

## See Also

[[`chebadd`](chebadd.md)](chebadd.md), [[`chebsub`](../c-2/chebsub.md)](../c-2/chebsub.md), [[`chebmulx`](../c-2/chebmulx.md)](../c-2/chebmulx.md), [[`chebmul`](../c-2/chebmul.md)](../c-2/chebmul.md) of the same series family.
