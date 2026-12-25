# hermevander3d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermevander3d(x: number | readonly number[] | Float64Array, y: number | readonly number[] | Float64Array, z: number | readonly number[] | Float64Array, deg: readonly [number, number, number]): number[][]
hermevander3d(x: SeriesOperand, y: SeriesOperand, z: SeriesOperand, deg: readonly [number, number, number]): SeriesValue[] | import("@danielsi...
```

**See Also:** [`herme2poly`](../h-1/herme2poly.md) · [`hermeadd`](../h-1/hermeadd.md) · [`hermecompanion`](../h-1/hermecompanion.md) · [`hermeder`](../h-1/hermeder.md) · [`hermediv`](../h-1/hermediv.md) · [`hermefit`](../h-1/hermefit.md) · [`hermefromroots`](../h-1/hermefromroots.md) · [`hermegauss`](../h-1/hermegauss.md)
<!-- END GENERATED -->

Vandermonde matrix of three variables, as `numpy.polynomial.hermite_e.hermevander3d`: the column `(deg[1] + 1) * (deg[2] + 1) * i + (deg[2] + 1) * j + k` is `He_i(x) He_j(y) He_k(z)`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates, with the shape of `x`.
- `z` — Third coordinates, with the shape of `x`.
- `deg` — Largest degrees `[degX, degY, degZ]`.
- Returns matrix with one row for each point.

## Examples

### Basic Examples

```ts
hermevander3d([2], [3], [4], [1, 1, 0]); // => [[1, 3, 2, 6]]
```

## See Also

[[`hermeadd`](../h-1/hermeadd.md)](../h-1/hermeadd.md), [[`hermesub`](../h-1/hermesub.md)](../h-1/hermesub.md), [[`hermemulx`](../h-1/hermemulx.md)](../h-1/hermemulx.md), [[`hermemul`](../h-1/hermemul.md)](../h-1/hermemul.md) of the same series family.
