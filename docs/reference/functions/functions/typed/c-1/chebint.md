# chebint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
chebint(c: RealSeriesOperand, m?: number | (SeriesIntegralOptions & { k?: number | readonly number[]; }), k?: number | readonly number[], lbnd?: number, scl?: number, axis?: number):...
chebint(c: SeriesOperand, m?: number | SeriesIntegralOptions, k?: PolynomialScalar | readonly PolynomialScalar[], lbnd?: number, scl?: num...
```

**See Also:** [`cheb2poly`](cheb2poly.md) · [`chebadd`](chebadd.md) · [`chebcompanion`](chebcompanion.md) · [`chebder`](chebder.md) · [`chebdiv`](chebdiv.md) · [`chebfit`](chebfit.md) · [`chebfromroots`](chebfromroots.md) · [`chebgrid2d`](chebgrid2d.md)
<!-- END GENERATED -->

Integral of a Chebyshev series as a Chebyshev series, as `numpy.polynomial.chebyshev.chebint`. After each integration the result has the value `k[i]` at `lbnd`.

## Details

- `c` — Coefficients of `T_0, T_1, ...`, real or complex, in ascending degree.
- `m` — Number of integrations (default 1), or an options object `{ m, k, lbnd, scl, axis }`.
- `k` — Integration constants, at most `m` of them (default 0).
- `lbnd` — Lower bound of the integral (default 0).
- `scl` — Factor applied at each integration (default 1).
- `axis` — Axis of `c` that holds the degrees (default 0).
- Returns the coefficients of the integral.

## Examples

### Basic Examples

```ts
chebint([1, 2, 3]); // => [0.5, -0.5, 0.5, 0.5]
```

## See Also

[[`chebadd`](chebadd.md)](chebadd.md), [[`chebsub`](../c-2/chebsub.md)](../c-2/chebsub.md), [[`chebmulx`](../c-2/chebmulx.md)](../c-2/chebmulx.md), [[`chebmul`](../c-2/chebmul.md)](../c-2/chebmul.md) of the same series family.
