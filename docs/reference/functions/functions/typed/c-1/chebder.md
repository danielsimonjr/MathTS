# chebder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
chebder(c: RealSeriesOperand, m?: number | SeriesDerivativeOptions, scl?: number, axis?: number): number[]
chebder(c: SeriesOperand, m?: number | SeriesDerivativeOptions, scl?: number, axis?: number): SeriesValue | O...
```

**See Also:** [`cheb2poly`](cheb2poly.md) · [`chebadd`](chebadd.md) · [`chebcompanion`](chebcompanion.md) · [`chebdiv`](chebdiv.md) · [`chebfit`](chebfit.md) · [`chebfromroots`](chebfromroots.md) · [`chebgrid2d`](chebgrid2d.md) · [`chebgrid3d`](chebgrid3d.md)
<!-- END GENERATED -->

Derivative of a Chebyshev series as a Chebyshev series, as `numpy.polynomial.chebyshev.chebder`.

## Details

- `c` — Coefficients of `T_0, T_1, ...`, real or complex, in ascending degree.
- `m` — Order of the derivative (default 1), or an options object `{ m, scl, axis }`.
- `scl` — Factor applied at each differentiation, for a linear change of variable (default 1).
- `axis` — Axis of `c` that holds the degrees (default 0).
- Returns the coefficients of the derivative.

## Examples

### Basic Examples

```ts
chebder([1, 2, 3, 4]); // => [14, 12, 24]
```

## See Also

[[`chebadd`](chebadd.md)](chebadd.md), [[`chebsub`](../c-2/chebsub.md)](../c-2/chebsub.md), [[`chebmulx`](../c-2/chebmulx.md)](../c-2/chebmulx.md), [[`chebmul`](../c-2/chebmul.md)](../c-2/chebmul.md) of the same series family.
