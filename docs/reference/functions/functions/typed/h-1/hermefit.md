# hermefit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermefit(x: RealVectorInput, y: readonly number[] | Float64Array, deg: number | readonly number[], options: SeriesFitOptions & { full: true; }): SeriesFitResul...
hermefit(x: RealVectorInput, y: SeriesOperand, deg: number | readonly number[], options: SeriesFitOptions & { full: true; }): Series...
hermefit(x: readonly number[] | Float64Array, y: readonly number[] | Float64Array, deg: number | readonly number[], options?: SeriesFitOptions & { full?: false; }): number[]
hermefit(x: RealVectorInput, y: SeriesOperand, deg: number | readonly number[], options?: SeriesFitOptions): SeriesValue | import("@dani...
```

**See Also:** [`herme2poly`](herme2poly.md) · [`hermeadd`](hermeadd.md) · [`hermecompanion`](hermecompanion.md) · [`hermeder`](hermeder.md) · [`hermediv`](hermediv.md) · [`hermefromroots`](hermefromroots.md) · [`hermegauss`](hermegauss.md) · [`hermegrid2d`](hermegrid2d.md)
<!-- END GENERATED -->

Least-squares fit of a HermiteE series to data, as `numpy.polynomial.hermite_e.hermefit`. The solve uses the SVD of the Vandermonde matrix with columns of unit norm. NumPy warns about a rank-deficient system; here, read [`rank`](../r-1/rank.md) from the result with `full: true`.

## Details

- `x` — Real sample points.
- `y` — Real or complex data, a vector or one column for each data set.
- `deg` — Largest degree, or a list of the degrees to include.
- `options` — `{ w, rcond, full, domain, window }`; `domain` maps `x` to the window of the family first.
- Returns the coefficients, or a `SeriesFitResult` with `full: true`.

## Examples

### Basic Examples

```ts
hermefit([0, 1, 2], [1, 3, 5], 1); // => [1.0000000000000002, 1.9999999999999991]
```

## See Also

[[`hermeadd`](hermeadd.md)](hermeadd.md), [[`hermesub`](hermesub.md)](hermesub.md), [[`hermemulx`](hermemulx.md)](hermemulx.md), [[`hermemul`](hermemul.md)](hermemul.md) of the same series family.
