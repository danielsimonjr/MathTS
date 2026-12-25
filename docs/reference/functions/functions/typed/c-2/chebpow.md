# chebpow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
chebpow(c: RealSeriesOperand, pow: number, maxpower?: number): number[]
chebpow(c: SeriesOperand, pow: number, maxpower?: number): SeriesVector
```

**See Also:** [`cheb2poly`](../c-1/cheb2poly.md) · [`chebadd`](../c-1/chebadd.md) · [`chebcompanion`](../c-1/chebcompanion.md) · [`chebder`](../c-1/chebder.md) · [`chebdiv`](../c-1/chebdiv.md) · [`chebfit`](../c-1/chebfit.md) · [`chebfromroots`](../c-1/chebfromroots.md) · [`chebgrid2d`](../c-1/chebgrid2d.md)
<!-- END GENERATED -->

Integer power of a Chebyshev series, as `numpy.polynomial.chebyshev.chebpow`.

## Details

- `c` — Coefficients of `T_0, T_1, ...`, real or complex, in ascending degree.
- [`pow`](../../../arithmetic/arith-dispatch/m-s/pow.md) — Non-negative integer exponent.
- `maxpower` — Largest exponent to accept (default 16; `Infinity` for no limit).
- Returns the coefficients of the result in ascending degree.

## Examples

### Basic Examples

```ts
chebpow([1, 1], 2); // => [1.5, 2, 0.5]
```

## See Also

[[`chebadd`](../c-1/chebadd.md)](../c-1/chebadd.md), [[`chebsub`](chebsub.md)](chebsub.md), [[`chebmulx`](chebmulx.md)](chebmulx.md), [[`chebmul`](chebmul.md)](chebmul.md) of the same series family.
