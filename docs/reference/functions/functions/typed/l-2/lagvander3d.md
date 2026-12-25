# lagvander3d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
lagvander3d(x: number | readonly number[] | Float64Array, y: number | readonly number[] | Float64Array, z: number | readonly number[] | Float64Array, deg: readonly [number, number, number]): number[][]
lagvander3d(x: SeriesOperand, y: SeriesOperand, z: SeriesOperand, deg: readonly [number, number, number]): SeriesValue[] | import("@danielsi...
```

**See Also:** [`lag2poly`](../l-1/lag2poly.md) · [`lagadd`](../l-1/lagadd.md) · [`lagcompanion`](../l-1/lagcompanion.md) · [`lagder`](../l-1/lagder.md) · [`lagdiv`](../l-1/lagdiv.md) · [`lagfit`](../l-1/lagfit.md) · [`lagfromroots`](../l-1/lagfromroots.md) · [`laggrid2d`](../l-1/laggrid2d.md)
<!-- END GENERATED -->

Vandermonde matrix of three variables, as `numpy.polynomial.laguerre.lagvander3d`: the column `(deg[1] + 1) * (deg[2] + 1) * i + (deg[2] + 1) * j + k` is `L_i(x) L_j(y) L_k(z)`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates, with the shape of `x`.
- `z` — Third coordinates, with the shape of `x`.
- `deg` — Largest degrees `[degX, degY, degZ]`.
- Returns matrix with one row for each point.

## Examples

### Basic Examples

```ts
lagvander3d([2], [3], [4], [1, 1, 0]); // => [[1, -2, -1, 2]]
```

## See Also

[[`lagadd`](../l-1/lagadd.md)](../l-1/lagadd.md), [[`lagsub`](../l-1/lagsub.md)](../l-1/lagsub.md), [[`lagmulx`](../l-1/lagmulx.md)](../l-1/lagmulx.md), [[`lagmul`](../l-1/lagmul.md)](../l-1/lagmul.md) of the same series family.
