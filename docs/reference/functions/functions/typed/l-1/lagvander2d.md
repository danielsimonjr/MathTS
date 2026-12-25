# lagvander2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
lagvander2d(x: number | readonly number[] | Float64Array, y: number | readonly number[] | Float64Array, deg: readonly [number, number]): number[][]
lagvander2d(x: SeriesOperand, y: SeriesOperand, deg: readonly [number, number]): SeriesValue[] | OutputMatrix
```

**See Also:** [`lag2poly`](lag2poly.md) · [`lagadd`](lagadd.md) · [`lagcompanion`](lagcompanion.md) · [`lagder`](lagder.md) · [`lagdiv`](lagdiv.md) · [`lagfit`](lagfit.md) · [`lagfromroots`](lagfromroots.md) · [`laggrid2d`](laggrid2d.md)
<!-- END GENERATED -->

Vandermonde matrix of two variables, as `numpy.polynomial.laguerre.lagvander2d`: the column `(deg[1] + 1) * i + j` is `L_i(x) L_j(y)`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates, with the shape of `x`.
- `deg` — Largest degrees `[degX, degY]`.
- Returns matrix with one row for each point.

## Examples

### Basic Examples

```ts
lagvander2d([2], [3], [1, 1]); // => [[1, -2, -1, 2]]
```

## See Also

[[`lagadd`](lagadd.md)](lagadd.md), [[`lagsub`](lagsub.md)](lagsub.md), [[`lagmulx`](lagmulx.md)](lagmulx.md), [[`lagmul`](lagmul.md)](lagmul.md) of the same series family.
