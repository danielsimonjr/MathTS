# hermeder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermeder(c: RealSeriesOperand, m?: number | SeriesDerivativeOptions, scl?: number, axis?: number): number[]
hermeder(c: SeriesOperand, m?: number | SeriesDerivativeOptions, scl?: number, axis?: number): SeriesValue | O...
```

**See Also:** [`herme2poly`](herme2poly.md) · [`hermeadd`](hermeadd.md) · [`hermecompanion`](hermecompanion.md) · [`hermediv`](hermediv.md) · [`hermefit`](hermefit.md) · [`hermefromroots`](hermefromroots.md) · [`hermegauss`](hermegauss.md) · [`hermegrid2d`](hermegrid2d.md)
<!-- END GENERATED -->

Derivative of a HermiteE series as a HermiteE series, as `numpy.polynomial.hermite_e.hermeder`.

## Details

- `c` — Coefficients of `He_0, He_1, ...`, real or complex, in ascending degree.
- `m` — Order of the derivative (default 1), or an options object `{ m, scl, axis }`.
- `scl` — Factor applied at each differentiation, for a linear change of variable (default 1).
- `axis` — Axis of `c` that holds the degrees (default 0).
- Returns the coefficients of the derivative.

## Examples

### Basic Examples

```ts
hermeder([1, 2, 3, 4]); // => [2, 6, 12]
```

## See Also

[[`hermeadd`](hermeadd.md)](hermeadd.md), [[`hermesub`](hermesub.md)](hermesub.md), [[`hermemulx`](hermemulx.md)](hermemulx.md), [[`hermemul`](hermemul.md)](hermemul.md) of the same series family.
