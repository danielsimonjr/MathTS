# hermtrim

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermtrim(c: RealSeriesOperand, tol?: number): number[]
hermtrim(c: SeriesOperand, tol?: number): SeriesVector
```

**See Also:** [`herm2poly`](../h-1/herm2poly.md) · [`hermadd`](../h-1/hermadd.md) · [`hermcompanion`](../h-1/hermcompanion.md) · [`hermder`](../h-1/hermder.md) · [`hermdiv`](../h-1/hermdiv.md) · [`hermfit`](hermfit.md) · [`hermfromroots`](hermfromroots.md) · [`hermgrid2d`](hermgrid2d.md)
<!-- END GENERATED -->

Remove the trailing coefficients of magnitude at most `tol` from a Hermite series, as `numpy.polynomial.hermite.hermtrim`. The zero series is `[0]`.

## Details

- `c` — Coefficients of `H_0, H_1, ...`, real or complex, in ascending degree.
- `tol` — Largest magnitude to remove (default 0).
- Returns the remaining coefficients.

## Examples

### Basic Examples

```ts
hermtrim([1, 2, 0.001, 0], 0.01); // => [1, 2]
```

## See Also

[[`hermadd`](../h-1/hermadd.md)](../h-1/hermadd.md), [[`hermsub`](hermsub.md)](hermsub.md), [[`hermmulx`](hermmulx.md)](hermmulx.md), [[`hermmul`](hermmul.md)](hermmul.md) of the same series family.
