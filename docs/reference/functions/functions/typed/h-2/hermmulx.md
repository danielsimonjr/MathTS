# hermmulx

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermmulx(c: RealSeriesOperand): number[]
hermmulx(c: SeriesOperand): SeriesVector
```

**See Also:** [`herm2poly`](../h-1/herm2poly.md) · [`hermadd`](../h-1/hermadd.md) · [`hermcompanion`](../h-1/hermcompanion.md) · [`hermder`](../h-1/hermder.md) · [`hermdiv`](../h-1/hermdiv.md) · [`hermfit`](hermfit.md) · [`hermfromroots`](hermfromroots.md) · [`hermgrid2d`](hermgrid2d.md)
<!-- END GENERATED -->

Product of a Hermite series and the variable `x`, as `numpy.polynomial.hermite.hermmulx`.

## Details

- `c` — Coefficients of `H_0, H_1, ...`, real or complex, in ascending degree.
- Returns the coefficients of the result in ascending degree.

## Examples

### Basic Examples

```ts
hermmulx([1, 2, 3]); // => [2, 6.5, 1, 1.5]
```

## See Also

[[`hermadd`](../h-1/hermadd.md)](../h-1/hermadd.md), [[`hermsub`](hermsub.md)](hermsub.md), [[`hermmul`](hermmul.md)](hermmul.md), [[`hermdiv`](../h-1/hermdiv.md)](../h-1/hermdiv.md) of the same series family.
