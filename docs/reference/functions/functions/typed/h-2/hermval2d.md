# hermval2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermval2d(x: number, y: number, c: readonly (readonly number[])[]): number
hermval2d(x: SeriesOperand, y: SeriesOperand, c: SeriesOperand): SeriesValue | OutputMatrix
```

**See Also:** [`herm2poly`](../h-1/herm2poly.md) · [`hermadd`](../h-1/hermadd.md) · [`hermcompanion`](../h-1/hermcompanion.md) · [`hermder`](../h-1/hermder.md) · [`hermdiv`](../h-1/hermdiv.md) · [`hermfit`](hermfit.md) · [`hermfromroots`](hermfromroots.md) · [`hermgrid2d`](hermgrid2d.md)
<!-- END GENERATED -->

Values of the 2-D Hermite series `sum c[i][j] H_i(x) H_j(y)` at paired points, as `numpy.polynomial.hermite.hermval2d`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates, with the shape of `x`.
- `c` — Coefficients `c[i][j]`.
- Returns the values, with the shape of `x`.

## Examples

### Basic Examples

```ts
hermval2d(2, 3, [
  [1, 2],
  [3, 4],
]); // => 121
```

## See Also

[[`hermadd`](../h-1/hermadd.md)](../h-1/hermadd.md), [[`hermsub`](hermsub.md)](hermsub.md), [[`hermmulx`](hermmulx.md)](hermmulx.md), [[`hermmul`](hermmul.md)](hermmul.md) of the same series family.
