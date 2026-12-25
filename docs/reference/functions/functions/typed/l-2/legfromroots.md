# legfromroots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/legendre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/legendre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
legfromroots(roots: readonly number[] | Float64Array): number[]
legfromroots(roots: SeriesOperand): number[] | Complex[]
```

**See Also:** [`leg2poly`](leg2poly.md) · [`legadd`](legadd.md) · [`legcompanion`](legcompanion.md) · [`legder`](legder.md) · [`legdiv`](legdiv.md) · [`legfit`](legfit.md) · [`leggrid2d`](leggrid2d.md) · [`leggrid3d`](leggrid3d.md)
<!-- END GENERATED -->

Legendre series of the monic polynomial with the given roots, as `numpy.polynomial.legendre.legfromroots`. Conjugate pairs of roots give real coefficients (imaginary parts below `1e-12` of the largest coefficient are rounding).

## Details

- [`roots`](../r-2/roots.md) — Real or complex roots; a multiple root occurs as often as its multiplicity.
- Returns the coefficients of the result in ascending degree.

## Examples

### Basic Examples

```ts
legfromroots([-1, 1]); // => [-0.6666666666666667, 0, 0.6666666666666666]
```

## See Also

[[`legadd`](legadd.md)](legadd.md), [[`legsub`](legsub.md)](legsub.md), [[`legmulx`](legmulx.md)](legmulx.md), [[`legmul`](legmul.md)](legmul.md) of the same series family.
