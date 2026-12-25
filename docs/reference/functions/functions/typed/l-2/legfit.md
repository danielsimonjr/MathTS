# legfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/legendre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/legendre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
legfit(x: RealVectorInput, y: readonly number[] | Float64Array, deg: number | readonly number[], options: SeriesFitOptions & { full: true; }): SeriesFitResul...
legfit(x: RealVectorInput, y: SeriesOperand, deg: number | readonly number[], options: SeriesFitOptions & { full: true; }): Series...
legfit(x: readonly number[] | Float64Array, y: readonly number[] | Float64Array, deg: number | readonly number[], options?: SeriesFitOptions & { full?: false; }): number[]
legfit(x: RealVectorInput, y: SeriesOperand, deg: number | readonly number[], options?: SeriesFitOptions): SeriesValue | import("@dani...
```

**See Also:** [`leg2poly`](leg2poly.md) · [`legadd`](legadd.md) · [`legcompanion`](legcompanion.md) · [`legder`](legder.md) · [`legdiv`](legdiv.md) · [`legfromroots`](legfromroots.md) · [`leggrid2d`](leggrid2d.md) · [`leggrid3d`](leggrid3d.md)
<!-- END GENERATED -->

Least-squares fit of a Legendre series to data, as `numpy.polynomial.legendre.legfit`. The solve uses the SVD of the Vandermonde matrix with columns of unit norm. NumPy warns about a rank-deficient system; here, read [`rank`](../r-1/rank.md) from the result with `full: true`.

## Details

- `x` — Real sample points.
- `y` — Real or complex data, a vector or one column for each data set.
- `deg` — Largest degree, or a list of the degrees to include.
- `options` — `{ w, rcond, full, domain, window }`; `domain` maps `x` to the window of the family first.
- Returns the coefficients, or a `SeriesFitResult` with `full: true`.

## Examples

### Basic Examples

```ts
legfit([0, 1, 2], [1, 3, 5], 1); // => [1.0000000000000002, 1.9999999999999991]
```

## See Also

[[`legadd`](legadd.md)](legadd.md), [[`legsub`](legsub.md)](legsub.md), [[`legmulx`](legmulx.md)](legmulx.md), [[`legmul`](legmul.md)](legmul.md) of the same series family.
