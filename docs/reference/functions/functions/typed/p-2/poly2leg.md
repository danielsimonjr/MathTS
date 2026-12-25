# poly2leg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/legendre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/legendre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
poly2leg(c: RealSeriesOperand): number[]
poly2leg(c: SeriesOperand): SeriesVector
```

**See Also:** [`leg2poly`](../l-2/leg2poly.md) · [`legadd`](../l-2/legadd.md) · [`legcompanion`](../l-2/legcompanion.md) · [`legder`](../l-2/legder.md) · [`legdiv`](../l-2/legdiv.md) · [`legfit`](../l-2/legfit.md) · [`legfromroots`](../l-2/legfromroots.md) · [`leggrid2d`](../l-2/leggrid2d.md)
<!-- END GENERATED -->

Convert the coefficients of the powers of `x` to a Legendre series, as `numpy.polynomial.legendre.poly2leg`.

## Details

- `c` — Power coefficients, in ascending order.
- Returns the coefficients of the Legendre series.

## Examples

### Basic Examples

```ts
poly2leg([0, 1, 2]); // => [0.6666666666666666, 1, 1.3333333333333333]
```

## See Also

[[`legadd`](../l-2/legadd.md)](../l-2/legadd.md), [[`legsub`](../l-2/legsub.md)](../l-2/legsub.md), [[`legmulx`](../l-2/legmulx.md)](../l-2/legmulx.md), [[`legmul`](../l-2/legmul.md)](../l-2/legmul.md) of the same series family.
