# chebvander

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
chebvander(x: number | readonly number[] | Float64Array, deg: number, options?: SeriesMapOptions): number[][]
chebvander(x: SeriesOperand, deg: number, options?: SeriesMapOptions): SeriesValue[] | OutputMatrix
```

**See Also:** [`cheb2poly`](../c-1/cheb2poly.md) · [`chebadd`](../c-1/chebadd.md) · [`chebcompanion`](../c-1/chebcompanion.md) · [`chebder`](../c-1/chebder.md) · [`chebdiv`](../c-1/chebdiv.md) · [`chebfit`](../c-1/chebfit.md) · [`chebfromroots`](../c-1/chebfromroots.md) · [`chebgrid2d`](../c-1/chebgrid2d.md)
<!-- END GENERATED -->

Vandermonde matrix with the columns `T_0(x), ..., T_deg(x)`, as `numpy.polynomial.chebyshev.chebvander`.

## Details

- `x` — Sample points; a scalar gives one row.
- `deg` — Largest degree.
- `options` — `{ domain, window }` to map the points first.
- Returns matrix of the shape `[...x.shape, deg + 1]`.

## Examples

### Basic Examples

```ts
chebvander([0, 2], 2); // => [[1, 0, -1], [1, 2, 7]]
```

## See Also

[[`chebadd`](../c-1/chebadd.md)](../c-1/chebadd.md), [[`chebsub`](chebsub.md)](chebsub.md), [[`chebmulx`](chebmulx.md)](chebmulx.md), [[`chebmul`](chebmul.md)](chebmul.md) of the same series family.
