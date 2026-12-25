# hermpow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermpow(c: RealSeriesOperand, pow: number, maxpower?: number): number[]
hermpow(c: SeriesOperand, pow: number, maxpower?: number): SeriesVector
```

**See Also:** [`herm2poly`](../h-1/herm2poly.md) · [`hermadd`](../h-1/hermadd.md) · [`hermcompanion`](../h-1/hermcompanion.md) · [`hermder`](../h-1/hermder.md) · [`hermdiv`](../h-1/hermdiv.md) · [`hermfit`](hermfit.md) · [`hermfromroots`](hermfromroots.md) · [`hermgrid2d`](hermgrid2d.md)
<!-- END GENERATED -->

Integer power of a Hermite series, as `numpy.polynomial.hermite.hermpow`.

## Details

- `c` — Coefficients of `H_0, H_1, ...`, real or complex, in ascending degree.
- [`pow`](../../../arithmetic/arith-dispatch/m-s/pow.md) — Non-negative integer exponent.
- `maxpower` — Largest exponent to accept (default 16; `Infinity` for no limit).
- Returns the coefficients of the result in ascending degree.

## Examples

### Basic Examples

```ts
hermpow([1, 1], 2); // => [3, 2, 1]
```

## See Also

[[`hermadd`](../h-1/hermadd.md)](../h-1/hermadd.md), [[`hermsub`](hermsub.md)](hermsub.md), [[`hermmulx`](hermmulx.md)](hermmulx.md), [[`hermmul`](hermmul.md)](hermmul.md) of the same series family.
