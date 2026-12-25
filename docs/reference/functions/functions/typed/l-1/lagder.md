# lagder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
lagder(c: RealSeriesOperand, m?: number | SeriesDerivativeOptions, scl?: number, axis?: number): number[]
lagder(c: SeriesOperand, m?: number | SeriesDerivativeOptions, scl?: number, axis?: number): SeriesValue | O...
```

**See Also:** [`lag2poly`](lag2poly.md) · [`lagadd`](lagadd.md) · [`lagcompanion`](lagcompanion.md) · [`lagdiv`](lagdiv.md) · [`lagfit`](lagfit.md) · [`lagfromroots`](lagfromroots.md) · [`laggrid2d`](laggrid2d.md) · [`laggrid3d`](laggrid3d.md)
<!-- END GENERATED -->

Derivative of a Laguerre series as a Laguerre series, as `numpy.polynomial.laguerre.lagder`.

## Details

- `c` — Coefficients of `L_0, L_1, ...`, real or complex, in ascending degree.
- `m` — Order of the derivative (default 1), or an options object `{ m, scl, axis }`.
- `scl` — Factor applied at each differentiation, for a linear change of variable (default 1).
- `axis` — Axis of `c` that holds the degrees (default 0).
- Returns the coefficients of the derivative.

## Examples

### Basic Examples

```ts
lagder([1, 2, 3, 4]); // => [-9, -7, -4]
```

## See Also

[[`lagadd`](lagadd.md)](lagadd.md), [[`lagsub`](lagsub.md)](lagsub.md), [[`lagmulx`](lagmulx.md)](lagmulx.md), [[`lagmul`](lagmul.md)](lagmul.md) of the same series family.
