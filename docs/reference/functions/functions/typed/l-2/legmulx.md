# legmulx

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/legendre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/legendre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
legmulx(c: RealSeriesOperand): number[]
legmulx(c: SeriesOperand): SeriesVector
```

**See Also:** [`leg2poly`](leg2poly.md) · [`legadd`](legadd.md) · [`legcompanion`](legcompanion.md) · [`legder`](legder.md) · [`legdiv`](legdiv.md) · [`legfit`](legfit.md) · [`legfromroots`](legfromroots.md) · [`leggrid2d`](leggrid2d.md)
<!-- END GENERATED -->

Product of a Legendre series and the variable `x`, as `numpy.polynomial.legendre.legmulx`.

## Details

- `c` — Coefficients of `P_0, P_1, ...`, real or complex, in ascending degree.
- Returns the coefficients of the result in ascending degree.

## Examples

### Basic Examples

```ts
legmulx([1, 2, 3]); // => [0.6666666666666666, 2.2, 1.3333333333333333, 1.8]
```

## See Also

[[`legadd`](legadd.md)](legadd.md), [[`legsub`](legsub.md)](legsub.md), [[`legmul`](legmul.md)](legmul.md), [[`legdiv`](legdiv.md)](legdiv.md) of the same series family.
