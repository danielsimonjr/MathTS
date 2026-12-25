# hermfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermfit(x: RealVectorInput, y: readonly number[] | Float64Array, deg: number | readonly number[], options: SeriesFitOptions & { full: true; }): SeriesFitResul...
hermfit(x: RealVectorInput, y: SeriesOperand, deg: number | readonly number[], options: SeriesFitOptions & { full: true; }): Series...
hermfit(x: readonly number[] | Float64Array, y: readonly number[] | Float64Array, deg: number | readonly number[], options?: SeriesFitOptions & { full?: false; }): number[]
hermfit(x: RealVectorInput, y: SeriesOperand, deg: number | readonly number[], options?: SeriesFitOptions): SeriesValue | import("@dani...
```

**See Also:** [`herm2poly`](../h-1/herm2poly.md) · [`hermadd`](../h-1/hermadd.md) · [`hermcompanion`](../h-1/hermcompanion.md) · [`hermder`](../h-1/hermder.md) · [`hermdiv`](../h-1/hermdiv.md) · [`hermfromroots`](hermfromroots.md) · [`hermgrid2d`](hermgrid2d.md) · [`hermgrid3d`](hermgrid3d.md)
<!-- END GENERATED -->

Least-squares fit of a Hermite series to data, as `numpy.polynomial.hermite.hermfit`. The solve uses the SVD of the Vandermonde matrix with columns of unit norm. NumPy warns about a rank-deficient system; here, read [`rank`](../r-1/rank.md) from the result with `full: true`.

## Details

- `x` — Real sample points.
- `y` — Real or complex data, a vector or one column for each data set.
- `deg` — Largest degree, or a list of the degrees to include.
- `options` — `{ w, rcond, full, domain, window }`; `domain` maps `x` to the window of the family first.
- Returns the coefficients, or a `SeriesFitResult` with `full: true`.

## Examples

### Basic Examples

```ts
hermfit([0, 1, 2], [1, 5, 9], 1); // => [1.0000000000000002, 1.9999999999999996]
```

## See Also

[[`hermadd`](../h-1/hermadd.md)](../h-1/hermadd.md), [[`hermsub`](hermsub.md)](hermsub.md), [[`hermmulx`](hermmulx.md)](hermmulx.md), [[`hermmul`](hermmul.md)](hermmul.md) of the same series family.
