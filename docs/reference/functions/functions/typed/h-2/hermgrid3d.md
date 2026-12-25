# hermgrid3d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermgrid3d(x: number, y: number, z: number, c: readonly (readonly (readonly number[])[])[]): number
hermgrid3d(x: SeriesOperand, y: SeriesOperand, z: SeriesOperand, c: SeriesOperand): SeriesValue | import("@danie...
```

**See Also:** [`herm2poly`](../h-1/herm2poly.md) · [`hermadd`](../h-1/hermadd.md) · [`hermcompanion`](../h-1/hermcompanion.md) · [`hermder`](../h-1/hermder.md) · [`hermdiv`](../h-1/hermdiv.md) · [`hermfit`](hermfit.md) · [`hermfromroots`](hermfromroots.md) · [`hermgrid2d`](hermgrid2d.md)
<!-- END GENERATED -->

Values of a 3-D Hermite series on the Cartesian product of `x`, `y` and `z`, as `numpy.polynomial.hermite.hermgrid3d`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates.
- `z` — Third coordinates.
- `c` — Coefficients `c[i][j][k]`.
- Returns the values, with the shape `[...x.shape, ...y.shape, ...z.shape]`.

## Examples

### Basic Examples

```ts
hermgrid3d(
  [1, 2],
  [2],
  [3],
  [
    [
      [1, 2],
      [3, 4],
    ],
    [
      [5, 6],
      [7, 8],
    ],
  ]
); // => [[[643]], [[1165]]]
```

## See Also

[[`hermadd`](../h-1/hermadd.md)](../h-1/hermadd.md), [[`hermsub`](hermsub.md)](hermsub.md), [[`hermmulx`](hermmulx.md)](hermmulx.md), [[`hermmul`](hermmul.md)](hermmul.md) of the same series family.
