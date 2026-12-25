# hermint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermint(c: RealSeriesOperand, m?: number | (SeriesIntegralOptions & { k?: number | readonly number[]; }), k?: number | readonly number[], lbnd?: number, scl?: number, axis?: number):...
hermint(c: SeriesOperand, m?: number | SeriesIntegralOptions, k?: PolynomialScalar | readonly PolynomialScalar[], lbnd?: number, scl?: num...
```

**See Also:** [`herm2poly`](../h-1/herm2poly.md) · [`hermadd`](../h-1/hermadd.md) · [`hermcompanion`](../h-1/hermcompanion.md) · [`hermder`](../h-1/hermder.md) · [`hermdiv`](../h-1/hermdiv.md) · [`hermfit`](hermfit.md) · [`hermfromroots`](hermfromroots.md) · [`hermgrid2d`](hermgrid2d.md)
<!-- END GENERATED -->

Integral of a Hermite series as a Hermite series, as `numpy.polynomial.hermite.hermint`. After each integration the result has the value `k[i]` at `lbnd`.

## Details

- `c` — Coefficients of `H_0, H_1, ...`, real or complex, in ascending degree.
- `m` — Number of integrations (default 1), or an options object `{ m, k, lbnd, scl, axis }`.
- `k` — Integration constants, at most `m` of them (default 0).
- `lbnd` — Lower bound of the integral (default 0).
- `scl` — Factor applied at each integration (default 1).
- `axis` — Axis of `c` that holds the degrees (default 0).
- Returns the coefficients of the integral.

## Examples

### Basic Examples

```ts
hermint([1, 2, 3]); // => [1, 0.5, 0.5, 0.5]
```

## See Also

[[`hermadd`](../h-1/hermadd.md)](../h-1/hermadd.md), [[`hermsub`](hermsub.md)](hermsub.md), [[`hermmulx`](hermmulx.md)](hermmulx.md), [[`hermmul`](hermmul.md)](hermmul.md) of the same series family.
