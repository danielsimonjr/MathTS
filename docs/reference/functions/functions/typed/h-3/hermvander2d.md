# hermvander2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermvander2d(x: number | readonly number[] | Float64Array, y: number | readonly number[] | Float64Array, deg: readonly [number, number]): number[][]
hermvander2d(x: SeriesOperand, y: SeriesOperand, deg: readonly [number, number]): SeriesValue[] | OutputMatrix
```

**See Also:** [`herm2poly`](../h-1/herm2poly.md) · [`hermadd`](../h-1/hermadd.md) · [`hermcompanion`](../h-1/hermcompanion.md) · [`hermder`](../h-1/hermder.md) · [`hermdiv`](../h-1/hermdiv.md) · [`hermfit`](../h-2/hermfit.md) · [`hermfromroots`](../h-2/hermfromroots.md) · [`hermgrid2d`](../h-2/hermgrid2d.md)
<!-- END GENERATED -->

Vandermonde matrix of two variables, as `numpy.polynomial.hermite.hermvander2d`: the column `(deg[1] + 1) * i + j` is `H_i(x) H_j(y)`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates, with the shape of `x`.
- `deg` — Largest degrees `[degX, degY]`.
- Returns matrix with one row for each point.

## Examples

### Basic Examples

```ts
hermvander2d([2], [3], [1, 1]); // => [[1, 6, 4, 24]]
```

## See Also

[[`hermadd`](../h-1/hermadd.md)](../h-1/hermadd.md), [[`hermsub`](../h-2/hermsub.md)](../h-2/hermsub.md), [[`hermmulx`](../h-2/hermmulx.md)](../h-2/hermmulx.md), [[`hermmul`](../h-2/hermmul.md)](../h-2/hermmul.md) of the same series family.
