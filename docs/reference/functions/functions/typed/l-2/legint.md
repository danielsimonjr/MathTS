# legint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/legendre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/legendre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
legint(c: RealSeriesOperand, m?: number | (SeriesIntegralOptions & { k?: number | readonly number[]; }), k?: number | readonly number[], lbnd?: number, scl?: number, axis?: number):...
legint(c: SeriesOperand, m?: number | SeriesIntegralOptions, k?: PolynomialScalar | readonly PolynomialScalar[], lbnd?: number, scl?: num...
```

**See Also:** [`leg2poly`](leg2poly.md) · [`legadd`](legadd.md) · [`legcompanion`](legcompanion.md) · [`legder`](legder.md) · [`legdiv`](legdiv.md) · [`legfit`](legfit.md) · [`legfromroots`](legfromroots.md) · [`leggrid2d`](leggrid2d.md)
<!-- END GENERATED -->

Integral of a Legendre series as a Legendre series, as `numpy.polynomial.legendre.legint`. After each integration the result has the value `k[i]` at `lbnd`.

## Details

- `c` — Coefficients of `P_0, P_1, ...`, real or complex, in ascending degree.
- `m` — Number of integrations (default 1), or an options object `{ m, k, lbnd, scl, axis }`.
- `k` — Integration constants, at most `m` of them (default 0).
- `lbnd` — Lower bound of the integral (default 0).
- `scl` — Factor applied at each integration (default 1).
- `axis` — Axis of `c` that holds the degrees (default 0).
- Returns the coefficients of the integral.

## Examples

### Basic Examples

```ts
legint([1, 2, 3]); // => [0.3333333333333333, 0.4, 0.6666666666666666, 0.6]
```

## See Also

[[`legadd`](legadd.md)](legadd.md), [[`legsub`](legsub.md)](legsub.md), [[`legmulx`](legmulx.md)](legmulx.md), [[`legmul`](legmul.md)](legmul.md) of the same series family.
