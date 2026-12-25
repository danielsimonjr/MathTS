# hermvander

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermvander(x: number | readonly number[] | Float64Array, deg: number, options?: SeriesMapOptions): number[][]
hermvander(x: SeriesOperand, deg: number, options?: SeriesMapOptions): SeriesValue[] | OutputMatrix
```

**See Also:** [`herm2poly`](../h-1/herm2poly.md) · [`hermadd`](../h-1/hermadd.md) · [`hermcompanion`](../h-1/hermcompanion.md) · [`hermder`](../h-1/hermder.md) · [`hermdiv`](../h-1/hermdiv.md) · [`hermfit`](../h-2/hermfit.md) · [`hermfromroots`](../h-2/hermfromroots.md) · [`hermgrid2d`](../h-2/hermgrid2d.md)
<!-- END GENERATED -->

Vandermonde matrix with the columns `H_0(x), ..., H_deg(x)`, as `numpy.polynomial.hermite.hermvander`.

## Details

- `x` — Sample points; a scalar gives one row.
- `deg` — Largest degree.
- `options` — `{ domain, window }` to map the points first.
- Returns matrix of the shape `[...x.shape, deg + 1]`.

## Examples

### Basic Examples

```ts
hermvander([0, 2], 2); // => [[1, 0, -2], [1, 4, 14]]
```

## See Also

[[`hermadd`](../h-1/hermadd.md)](../h-1/hermadd.md), [[`hermsub`](../h-2/hermsub.md)](../h-2/hermsub.md), [[`hermmulx`](../h-2/hermmulx.md)](../h-2/hermmulx.md), [[`hermmul`](../h-2/hermmul.md)](../h-2/hermmul.md) of the same series family.
