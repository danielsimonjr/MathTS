# legsub

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/legendre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/legendre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
legsub(c1: RealSeriesOperand, c2: RealSeriesOperand): number[]
legsub(c1: SeriesOperand, c2: SeriesOperand): SeriesVector
```

**See Also:** [`leg2poly`](leg2poly.md) · [`legadd`](legadd.md) · [`legcompanion`](legcompanion.md) · [`legder`](legder.md) · [`legdiv`](legdiv.md) · [`legfit`](legfit.md) · [`legfromroots`](legfromroots.md) · [`leggrid2d`](leggrid2d.md)
<!-- END GENERATED -->

Difference `c1 - c2` of two Legendre series, as `numpy.polynomial.legendre.legsub`.

## Details

- `c1` — Coefficients of the first series, in ascending degree.
- `c2` — Coefficients of the second series, in ascending degree.
- Returns the coefficients of the result in ascending degree, without trailing zeros.

## Examples

### Basic Examples

```ts
legsub([1, 2, 3], [3, 2, 1]); // => [-2, 0, 2]
```

## See Also

[[`legadd`](legadd.md)](legadd.md), [[`legmulx`](legmulx.md)](legmulx.md), [[`legmul`](legmul.md)](legmul.md), [[`legdiv`](legdiv.md)](legdiv.md) of the same series family.
