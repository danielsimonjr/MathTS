# hermder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermder(c: RealSeriesOperand, m?: number | SeriesDerivativeOptions, scl?: number, axis?: number): number[]
hermder(c: SeriesOperand, m?: number | SeriesDerivativeOptions, scl?: number, axis?: number): SeriesValue | O...
```

**See Also:** [`herm2poly`](herm2poly.md) · [`hermadd`](hermadd.md) · [`hermcompanion`](hermcompanion.md) · [`hermdiv`](hermdiv.md) · [`hermfit`](../h-2/hermfit.md) · [`hermfromroots`](../h-2/hermfromroots.md) · [`hermgrid2d`](../h-2/hermgrid2d.md) · [`hermgrid3d`](../h-2/hermgrid3d.md)
<!-- END GENERATED -->

Derivative of a Hermite series as a Hermite series, as `numpy.polynomial.hermite.hermder`.

## Details

- `c` — Coefficients of `H_0, H_1, ...`, real or complex, in ascending degree.
- `m` — Order of the derivative (default 1), or an options object `{ m, scl, axis }`.
- `scl` — Factor applied at each differentiation, for a linear change of variable (default 1).
- `axis` — Axis of `c` that holds the degrees (default 0).
- Returns the coefficients of the derivative.

## Examples

### Basic Examples

```ts
hermder([1, 2, 3, 4]); // => [4, 12, 24]
```

## See Also

[[`hermadd`](hermadd.md)](hermadd.md), [[`hermsub`](../h-2/hermsub.md)](../h-2/hermsub.md), [[`hermmulx`](../h-2/hermmulx.md)](../h-2/hermmulx.md), [[`hermmul`](../h-2/hermmul.md)](../h-2/hermmul.md) of the same series family.
