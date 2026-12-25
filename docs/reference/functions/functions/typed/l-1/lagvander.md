# lagvander

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
lagvander(x: number | readonly number[] | Float64Array, deg: number, options?: SeriesMapOptions): number[][]
lagvander(x: SeriesOperand, deg: number, options?: SeriesMapOptions): SeriesValue[] | OutputMatrix
```

**See Also:** [`lag2poly`](lag2poly.md) · [`lagadd`](lagadd.md) · [`lagcompanion`](lagcompanion.md) · [`lagder`](lagder.md) · [`lagdiv`](lagdiv.md) · [`lagfit`](lagfit.md) · [`lagfromroots`](lagfromroots.md) · [`laggrid2d`](laggrid2d.md)
<!-- END GENERATED -->

Vandermonde matrix with the columns `L_0(x), ..., L_deg(x)`, as `numpy.polynomial.laguerre.lagvander`.

## Details

- `x` — Sample points; a scalar gives one row.
- `deg` — Largest degree.
- `options` — `{ domain, window }` to map the points first.
- Returns matrix of the shape `[...x.shape, deg + 1]`.

## Examples

### Basic Examples

```ts
lagvander([0, 2], 2); // => [[1, 1, 1], [1, -1, -1]]
```

## See Also

[[`lagadd`](lagadd.md)](lagadd.md), [[`lagsub`](lagsub.md)](lagsub.md), [[`lagmulx`](lagmulx.md)](lagmulx.md), [[`lagmul`](lagmul.md)](lagmul.md) of the same series family.
