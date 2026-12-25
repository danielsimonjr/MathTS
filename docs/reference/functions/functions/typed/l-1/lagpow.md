# lagpow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
lagpow(c: RealSeriesOperand, pow: number, maxpower?: number): number[]
lagpow(c: SeriesOperand, pow: number, maxpower?: number): SeriesVector
```

**See Also:** [`lag2poly`](lag2poly.md) · [`lagadd`](lagadd.md) · [`lagcompanion`](lagcompanion.md) · [`lagder`](lagder.md) · [`lagdiv`](lagdiv.md) · [`lagfit`](lagfit.md) · [`lagfromroots`](lagfromroots.md) · [`laggrid2d`](laggrid2d.md)
<!-- END GENERATED -->

Integer power of a Laguerre series, as `numpy.polynomial.laguerre.lagpow`.

## Details

- `c` — Coefficients of `L_0, L_1, ...`, real or complex, in ascending degree.
- [`pow`](../../../arithmetic/arith-dispatch/m-s/pow.md) — Non-negative integer exponent.
- `maxpower` — Largest exponent to accept (default 16; `Infinity` for no limit).
- Returns the coefficients of the result in ascending degree.

## Examples

### Basic Examples

```ts
lagpow([1, 1], 2); // => [2, 0, 2]
```

## See Also

[[`lagadd`](lagadd.md)](lagadd.md), [[`lagsub`](lagsub.md)](lagsub.md), [[`lagmulx`](lagmulx.md)](lagmulx.md), [[`lagmul`](lagmul.md)](lagmul.md) of the same series family.
