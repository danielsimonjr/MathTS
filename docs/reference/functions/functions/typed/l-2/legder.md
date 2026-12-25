# legder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/legendre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/legendre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
legder(c: RealSeriesOperand, m?: number | SeriesDerivativeOptions, scl?: number, axis?: number): number[]
legder(c: SeriesOperand, m?: number | SeriesDerivativeOptions, scl?: number, axis?: number): SeriesValue | O...
```

**See Also:** [`leg2poly`](leg2poly.md) · [`legadd`](legadd.md) · [`legcompanion`](legcompanion.md) · [`legdiv`](legdiv.md) · [`legfit`](legfit.md) · [`legfromroots`](legfromroots.md) · [`leggrid2d`](leggrid2d.md) · [`leggrid3d`](leggrid3d.md)
<!-- END GENERATED -->

Derivative of a Legendre series as a Legendre series, as `numpy.polynomial.legendre.legder`.

## Details

- `c` — Coefficients of `P_0, P_1, ...`, real or complex, in ascending degree.
- `m` — Order of the derivative (default 1), or an options object `{ m, scl, axis }`.
- `scl` — Factor applied at each differentiation, for a linear change of variable (default 1).
- `axis` — Axis of `c` that holds the degrees (default 0).
- Returns the coefficients of the derivative.

## Examples

### Basic Examples

```ts
legder([1, 2, 3, 4]); // => [6, 9, 20]
```

## See Also

[[`legadd`](legadd.md)](legadd.md), [[`legsub`](legsub.md)](legsub.md), [[`legmulx`](legmulx.md)](legmulx.md), [[`legmul`](legmul.md)](legmul.md) of the same series family.
