# hermgrid2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermgrid2d(x: number, y: number, c: readonly (readonly number[])[]): number
hermgrid2d(x: SeriesOperand, y: SeriesOperand, c: SeriesOperand): SeriesValue | OutputMatrix
```

**See Also:** [`herm2poly`](../h-1/herm2poly.md) · [`hermadd`](../h-1/hermadd.md) · [`hermcompanion`](../h-1/hermcompanion.md) · [`hermder`](../h-1/hermder.md) · [`hermdiv`](../h-1/hermdiv.md) · [`hermfit`](hermfit.md) · [`hermfromroots`](hermfromroots.md) · [`hermgrid3d`](hermgrid3d.md)
<!-- END GENERATED -->

Values of a 2-D Hermite series on the Cartesian product of `x` and `y`, as `numpy.polynomial.hermite.hermgrid2d`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates.
- `c` — Coefficients `c[i][j]`.
- Returns the values, with the shape `[...x.shape, ...y.shape]`.

## Examples

### Basic Examples

```ts
hermgrid2d(
  [1, 2],
  [3, 4],
  [
    [1, 2],
    [3, 4],
  ]
); // => [[67, 87], [121, 157]]
```

## See Also

[[`hermadd`](../h-1/hermadd.md)](../h-1/hermadd.md), [[`hermsub`](hermsub.md)](hermsub.md), [[`hermmulx`](hermmulx.md)](hermmulx.md), [[`hermmul`](hermmul.md)](hermmul.md) of the same series family.
