# herm2poly

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
herm2poly(c: RealSeriesOperand): number[]
herm2poly(c: SeriesOperand): SeriesVector
```

**See Also:** [`hermadd`](hermadd.md) · [`hermcompanion`](hermcompanion.md) · [`hermder`](hermder.md) · [`hermdiv`](hermdiv.md) · [`hermfit`](../h-2/hermfit.md) · [`hermfromroots`](../h-2/hermfromroots.md) · [`hermgrid2d`](../h-2/hermgrid2d.md) · [`hermgrid3d`](../h-2/hermgrid3d.md)
<!-- END GENERATED -->

Convert a Hermite series to the coefficients of the powers of `x`, as `numpy.polynomial.hermite.herm2poly`.

## Details

- `c` — Coefficients of `H_0, H_1, ...`, real or complex, in ascending degree.
- Returns the power coefficients in ascending order.

## Examples

### Basic Examples

```ts
herm2poly([0, 1, 2]); // => [-4, 2, 8]
```

## See Also

[[`hermadd`](hermadd.md)](hermadd.md), [[`hermsub`](../h-2/hermsub.md)](../h-2/hermsub.md), [[`hermmulx`](../h-2/hermmulx.md)](../h-2/hermmulx.md), [[`hermmul`](../h-2/hermmul.md)](../h-2/hermmul.md) of the same series family.
