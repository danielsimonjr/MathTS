# hermmul

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermmul(c1: RealSeriesOperand, c2: RealSeriesOperand): number[]
hermmul(c1: SeriesOperand, c2: SeriesOperand): SeriesVector
```

**See Also:** [`herm2poly`](../h-1/herm2poly.md) · [`hermadd`](../h-1/hermadd.md) · [`hermcompanion`](../h-1/hermcompanion.md) · [`hermder`](../h-1/hermder.md) · [`hermdiv`](../h-1/hermdiv.md) · [`hermfit`](hermfit.md) · [`hermfromroots`](hermfromroots.md) · [`hermgrid2d`](hermgrid2d.md)
<!-- END GENERATED -->

Product of two Hermite series, written as a Hermite series, as `numpy.polynomial.hermite.hermmul`.

## Details

- `c1` — Coefficients of the first series, in ascending degree.
- `c2` — Coefficients of the second series, in ascending degree.
- Returns the coefficients of the result in ascending degree.

## Examples

### Basic Examples

```ts
hermmul([1, 2], [0, 1]); // => [4, 1, 2]
```

## See Also

[[`hermadd`](../h-1/hermadd.md)](../h-1/hermadd.md), [[`hermsub`](hermsub.md)](hermsub.md), [[`hermmulx`](hermmulx.md)](hermmulx.md), [[`hermdiv`](../h-1/hermdiv.md)](../h-1/hermdiv.md) of the same series family.
