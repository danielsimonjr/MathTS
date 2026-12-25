# hermeint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermeint(c: RealSeriesOperand, m?: number | (SeriesIntegralOptions & { k?: number | readonly number[]; }), k?: number | readonly number[], lbnd?: number, scl?: number, axis?: number):...
hermeint(c: SeriesOperand, m?: number | SeriesIntegralOptions, k?: PolynomialScalar | readonly PolynomialScalar[], lbnd?: number, scl?: num...
```

**See Also:** [`herme2poly`](herme2poly.md) · [`hermeadd`](hermeadd.md) · [`hermecompanion`](hermecompanion.md) · [`hermeder`](hermeder.md) · [`hermediv`](hermediv.md) · [`hermefit`](hermefit.md) · [`hermefromroots`](hermefromroots.md) · [`hermegauss`](hermegauss.md)
<!-- END GENERATED -->

Integral of a HermiteE series as a HermiteE series, as `numpy.polynomial.hermite_e.hermeint`. After each integration the result has the value `k[i]` at `lbnd`.

## Details

- `c` — Coefficients of `He_0, He_1, ...`, real or complex, in ascending degree.
- `m` — Number of integrations (default 1), or an options object `{ m, k, lbnd, scl, axis }`.
- `k` — Integration constants, at most `m` of them (default 0).
- `lbnd` — Lower bound of the integral (default 0).
- `scl` — Factor applied at each integration (default 1).
- `axis` — Axis of `c` that holds the degrees (default 0).
- Returns the coefficients of the integral.

## Examples

### Basic Examples

```ts
hermeint([1, 2, 3]); // => [1, 1, 1, 1]
```

## See Also

[[`hermeadd`](hermeadd.md)](hermeadd.md), [[`hermesub`](hermesub.md)](hermesub.md), [[`hermemulx`](hermemulx.md)](hermemulx.md), [[`hermemul`](hermemul.md)](hermemul.md) of the same series family.
