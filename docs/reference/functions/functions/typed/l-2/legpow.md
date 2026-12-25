# legpow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/legendre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/legendre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
legpow(c: RealSeriesOperand, pow: number, maxpower?: number): number[]
legpow(c: SeriesOperand, pow: number, maxpower?: number): SeriesVector
```

**See Also:** [`leg2poly`](leg2poly.md) · [`legadd`](legadd.md) · [`legcompanion`](legcompanion.md) · [`legder`](legder.md) · [`legdiv`](legdiv.md) · [`legfit`](legfit.md) · [`legfromroots`](legfromroots.md) · [`leggrid2d`](leggrid2d.md)
<!-- END GENERATED -->

Integer power of a Legendre series, as `numpy.polynomial.legendre.legpow`.

## Details

- `c` — Coefficients of `P_0, P_1, ...`, real or complex, in ascending degree.
- [`pow`](../../../arithmetic/arith-dispatch/m-s/pow.md) — Non-negative integer exponent.
- `maxpower` — Largest exponent to accept (default 16; `Infinity` for no limit).
- Returns the coefficients of the result in ascending degree.

## Examples

### Basic Examples

```ts
legpow([1, 1], 2); // => [1.3333333333333333, 2, 0.6666666666666666]
```

## See Also

[[`legadd`](legadd.md)](legadd.md), [[`legsub`](legsub.md)](legsub.md), [[`legmulx`](legmulx.md)](legmulx.md), [[`legmul`](legmul.md)](legmul.md) of the same series family.
