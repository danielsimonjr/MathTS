# legvander2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/legendre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/legendre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
legvander2d(x: number | readonly number[] | Float64Array, y: number | readonly number[] | Float64Array, deg: readonly [number, number]): number[][]
legvander2d(x: SeriesOperand, y: SeriesOperand, deg: readonly [number, number]): SeriesValue[] | OutputMatrix
```

**See Also:** [`leg2poly`](../l-2/leg2poly.md) · [`legadd`](../l-2/legadd.md) · [`legcompanion`](../l-2/legcompanion.md) · [`legder`](../l-2/legder.md) · [`legdiv`](../l-2/legdiv.md) · [`legfit`](../l-2/legfit.md) · [`legfromroots`](../l-2/legfromroots.md) · [`leggrid2d`](../l-2/leggrid2d.md)
<!-- END GENERATED -->

Vandermonde matrix of two variables, as `numpy.polynomial.legendre.legvander2d`: the column `(deg[1] + 1) * i + j` is `P_i(x) P_j(y)`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates, with the shape of `x`.
- `deg` — Largest degrees `[degX, degY]`.
- Returns matrix with one row for each point.

## Examples

### Basic Examples

```ts
legvander2d([2], [3], [1, 1]); // => [[1, 3, 2, 6]]
```

## See Also

[[`legadd`](../l-2/legadd.md)](../l-2/legadd.md), [[`legsub`](../l-2/legsub.md)](../l-2/legsub.md), [[`legmulx`](../l-2/legmulx.md)](../l-2/legmulx.md), [[`legmul`](../l-2/legmul.md)](../l-2/legmul.md) of the same series family.
