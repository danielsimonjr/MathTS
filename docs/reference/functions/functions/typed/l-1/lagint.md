# lagint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
lagint(c: RealSeriesOperand, m?: number | (SeriesIntegralOptions & { k?: number | readonly number[]; }), k?: number | readonly number[], lbnd?: number, scl?: number, axis?: number):...
lagint(c: SeriesOperand, m?: number | SeriesIntegralOptions, k?: PolynomialScalar | readonly PolynomialScalar[], lbnd?: number, scl?: num...
```

**See Also:** [`lag2poly`](lag2poly.md) · [`lagadd`](lagadd.md) · [`lagcompanion`](lagcompanion.md) · [`lagder`](lagder.md) · [`lagdiv`](lagdiv.md) · [`lagfit`](lagfit.md) · [`lagfromroots`](lagfromroots.md) · [`laggrid2d`](laggrid2d.md)
<!-- END GENERATED -->

Integral of a Laguerre series as a Laguerre series, as `numpy.polynomial.laguerre.lagint`. After each integration the result has the value `k[i]` at `lbnd`.

## Details

- `c` — Coefficients of `L_0, L_1, ...`, real or complex, in ascending degree.
- `m` — Number of integrations (default 1), or an options object `{ m, k, lbnd, scl, axis }`.
- `k` — Integration constants, at most `m` of them (default 0).
- `lbnd` — Lower bound of the integral (default 0).
- `scl` — Factor applied at each integration (default 1).
- `axis` — Axis of `c` that holds the degrees (default 0).
- Returns the coefficients of the integral.

## Examples

### Basic Examples

```ts
lagint([1, 2, 3]); // => [1, 1, 1, -3]
```

## See Also

[[`lagadd`](lagadd.md)](lagadd.md), [[`lagsub`](lagsub.md)](lagsub.md), [[`lagmulx`](lagmulx.md)](lagmulx.md), [[`lagmul`](lagmul.md)](lagmul.md) of the same series family.
