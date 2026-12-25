# hermeval3d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermeval3d(x: number, y: number, z: number, c: readonly (readonly (readonly number[])[])[]): number
hermeval3d(x: SeriesOperand, y: SeriesOperand, z: SeriesOperand, c: SeriesOperand): SeriesValue | import("@danie...
```

**See Also:** [`herme2poly`](../h-1/herme2poly.md) · [`hermeadd`](../h-1/hermeadd.md) · [`hermecompanion`](../h-1/hermecompanion.md) · [`hermeder`](../h-1/hermeder.md) · [`hermediv`](../h-1/hermediv.md) · [`hermefit`](../h-1/hermefit.md) · [`hermefromroots`](../h-1/hermefromroots.md) · [`hermegauss`](../h-1/hermegauss.md)
<!-- END GENERATED -->

Values of the 3-D HermiteE series `sum c[i][j][k] He_i(x) He_j(y) He_k(z)` at paired points, as `numpy.polynomial.hermite_e.hermeval3d`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates, with the shape of `x`.
- `z` — Third coordinates, with the shape of `x`.
- `c` — Coefficients `c[i][j][k]`.
- Returns the values, with the shape of `x`.

## Examples

### Basic Examples

```ts
hermeval3d(1, 2, 3, [
  [
    [1, 2],
    [3, 4],
  ],
  [
    [5, 6],
    [7, 8],
  ],
]); // => 122
```

## See Also

[[`hermeadd`](../h-1/hermeadd.md)](../h-1/hermeadd.md), [[`hermesub`](../h-1/hermesub.md)](../h-1/hermesub.md), [[`hermemulx`](../h-1/hermemulx.md)](../h-1/hermemulx.md), [[`hermemul`](../h-1/hermemul.md)](../h-1/hermemul.md) of the same series family.
