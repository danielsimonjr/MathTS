# hermfromroots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermfromroots(roots: readonly number[] | Float64Array): number[]
hermfromroots(roots: SeriesOperand): number[] | Complex[]
```

**See Also:** [`herm2poly`](../h-1/herm2poly.md) · [`hermadd`](../h-1/hermadd.md) · [`hermcompanion`](../h-1/hermcompanion.md) · [`hermder`](../h-1/hermder.md) · [`hermdiv`](../h-1/hermdiv.md) · [`hermfit`](hermfit.md) · [`hermgrid2d`](hermgrid2d.md) · [`hermgrid3d`](hermgrid3d.md)
<!-- END GENERATED -->

Hermite series of the monic polynomial with the given roots, as `numpy.polynomial.hermite.hermfromroots`. Conjugate pairs of roots give real coefficients (imaginary parts below `1e-12` of the largest coefficient are rounding).

## Details

- [`roots`](../r-2/roots.md) — Real or complex roots; a multiple root occurs as often as its multiplicity.
- Returns the coefficients of the result in ascending degree.

## Examples

### Basic Examples

```ts
hermfromroots([-1, 1]); // => [-0.5, 0, 0.25]
```

## See Also

[[`hermadd`](../h-1/hermadd.md)](../h-1/hermadd.md), [[`hermsub`](hermsub.md)](hermsub.md), [[`hermmulx`](hermmulx.md)](hermmulx.md), [[`hermmul`](hermmul.md)](hermmul.md) of the same series family.
