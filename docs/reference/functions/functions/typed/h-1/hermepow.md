# hermepow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermepow(c: RealSeriesOperand, pow: number, maxpower?: number): number[]
hermepow(c: SeriesOperand, pow: number, maxpower?: number): SeriesVector
```

**See Also:** [`herme2poly`](herme2poly.md) · [`hermeadd`](hermeadd.md) · [`hermecompanion`](hermecompanion.md) · [`hermeder`](hermeder.md) · [`hermediv`](hermediv.md) · [`hermefit`](hermefit.md) · [`hermefromroots`](hermefromroots.md) · [`hermegauss`](hermegauss.md)
<!-- END GENERATED -->

Integer power of a HermiteE series, as `numpy.polynomial.hermite_e.hermepow`.

## Details

- `c` — Coefficients of `He_0, He_1, ...`, real or complex, in ascending degree.
- [`pow`](../../../arithmetic/arith-dispatch/m-s/pow.md) — Non-negative integer exponent.
- `maxpower` — Largest exponent to accept (default 16; `Infinity` for no limit).
- Returns the coefficients of the result in ascending degree.

## Examples

### Basic Examples

```ts
hermepow([1, 1], 2); // => [2, 2, 1]
```

## See Also

[[`hermeadd`](hermeadd.md)](hermeadd.md), [[`hermesub`](hermesub.md)](hermesub.md), [[`hermemulx`](hermemulx.md)](hermemulx.md), [[`hermemul`](hermemul.md)](hermemul.md) of the same series family.
