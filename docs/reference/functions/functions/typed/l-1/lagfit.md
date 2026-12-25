# lagfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
lagfit(x: RealVectorInput, y: readonly number[] | Float64Array, deg: number | readonly number[], options: SeriesFitOptions & { full: true; }): SeriesFitResul...
lagfit(x: RealVectorInput, y: SeriesOperand, deg: number | readonly number[], options: SeriesFitOptions & { full: true; }): Series...
lagfit(x: readonly number[] | Float64Array, y: readonly number[] | Float64Array, deg: number | readonly number[], options?: SeriesFitOptions & { full?: false; }): number[]
lagfit(x: RealVectorInput, y: SeriesOperand, deg: number | readonly number[], options?: SeriesFitOptions): SeriesValue | import("@dani...
```

**See Also:** [`lag2poly`](lag2poly.md) · [`lagadd`](lagadd.md) · [`lagcompanion`](lagcompanion.md) · [`lagder`](lagder.md) · [`lagdiv`](lagdiv.md) · [`lagfromroots`](lagfromroots.md) · [`laggrid2d`](laggrid2d.md) · [`laggrid3d`](laggrid3d.md)
<!-- END GENERATED -->

Least-squares fit of a Laguerre series to data, as `numpy.polynomial.laguerre.lagfit`. The solve uses the SVD of the Vandermonde matrix with columns of unit norm. NumPy warns about a rank-deficient system; here, read [`rank`](../r-1/rank.md) from the result with `full: true`.

## Details

- `x` — Real sample points.
- `y` — Real or complex data, a vector or one column for each data set.
- `deg` — Largest degree, or a list of the degrees to include.
- `options` — `{ w, rcond, full, domain, window }`; `domain` maps `x` to the window of the family first.
- Returns the coefficients, or a `SeriesFitResult` with `full: true`.

## Examples

### Basic Examples

```ts
lagfit([0, 1, 2], [3, 1, -1], 1); // => [0.9999999999999994, 2.0000000000000004]
```

## See Also

[[`lagadd`](lagadd.md)](lagadd.md), [[`lagsub`](lagsub.md)](lagsub.md), [[`lagmulx`](lagmulx.md)](lagmulx.md), [[`lagmul`](lagmul.md)](lagmul.md) of the same series family.
