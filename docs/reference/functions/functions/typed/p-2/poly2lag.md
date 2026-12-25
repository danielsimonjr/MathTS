# poly2lag

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
poly2lag(c: RealSeriesOperand): number[]
poly2lag(c: SeriesOperand): SeriesVector
```

**See Also:** [`lag2poly`](../l-1/lag2poly.md) · [`lagadd`](../l-1/lagadd.md) · [`lagcompanion`](../l-1/lagcompanion.md) · [`lagder`](../l-1/lagder.md) · [`lagdiv`](../l-1/lagdiv.md) · [`lagfit`](../l-1/lagfit.md) · [`lagfromroots`](../l-1/lagfromroots.md) · [`laggrid2d`](../l-1/laggrid2d.md)
<!-- END GENERATED -->

Convert the coefficients of the powers of `x` to a Laguerre series, as `numpy.polynomial.laguerre.poly2lag`.

## Details

- `c` — Power coefficients, in ascending order.
- Returns the coefficients of the Laguerre series.

## Examples

### Basic Examples

```ts
poly2lag([0, 1, 2]); // => [5, -9, 4]
```

## See Also

[[`lagadd`](../l-1/lagadd.md)](../l-1/lagadd.md), [[`lagsub`](../l-1/lagsub.md)](../l-1/lagsub.md), [[`lagmulx`](../l-1/lagmulx.md)](../l-1/lagmulx.md), [[`lagmul`](../l-1/lagmul.md)](../l-1/lagmul.md) of the same series family.
