# chebvander3d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
chebvander3d(x: number | readonly number[] | Float64Array, y: number | readonly number[] | Float64Array, z: number | readonly number[] | Float64Array, deg: readonly [number, number, number]): number[][]
chebvander3d(x: SeriesOperand, y: SeriesOperand, z: SeriesOperand, deg: readonly [number, number, number]): SeriesValue[] | import("@danielsi...
```

**See Also:** [`cheb2poly`](../c-1/cheb2poly.md) · [`chebadd`](../c-1/chebadd.md) · [`chebcompanion`](../c-1/chebcompanion.md) · [`chebder`](../c-1/chebder.md) · [`chebdiv`](../c-1/chebdiv.md) · [`chebfit`](../c-1/chebfit.md) · [`chebfromroots`](../c-1/chebfromroots.md) · [`chebgrid2d`](../c-1/chebgrid2d.md)
<!-- END GENERATED -->

Vandermonde matrix of three variables, as `numpy.polynomial.chebyshev.chebvander3d`: the column `(deg[1] + 1) * (deg[2] + 1) * i + (deg[2] + 1) * j + k` is `T_i(x) T_j(y) T_k(z)`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates, with the shape of `x`.
- `z` — Third coordinates, with the shape of `x`.
- `deg` — Largest degrees `[degX, degY, degZ]`.
- Returns matrix with one row for each point.

## Examples

### Basic Examples

```ts
chebvander3d([2], [3], [4], [1, 1, 0]); // => [[1, 3, 2, 6]]
```

## See Also

[[`chebadd`](../c-1/chebadd.md)](../c-1/chebadd.md), [[`chebsub`](chebsub.md)](chebsub.md), [[`chebmulx`](chebmulx.md)](chebmulx.md), [[`chebmul`](chebmul.md)](chebmul.md) of the same series family.
