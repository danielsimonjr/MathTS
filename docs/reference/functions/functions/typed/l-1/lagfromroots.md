# lagfromroots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
lagfromroots(roots: readonly number[] | Float64Array): number[]
lagfromroots(roots: SeriesOperand): number[] | Complex[]
```

**See Also:** [`lag2poly`](lag2poly.md) · [`lagadd`](lagadd.md) · [`lagcompanion`](lagcompanion.md) · [`lagder`](lagder.md) · [`lagdiv`](lagdiv.md) · [`lagfit`](lagfit.md) · [`laggrid2d`](laggrid2d.md) · [`laggrid3d`](laggrid3d.md)
<!-- END GENERATED -->

Laguerre series of the monic polynomial with the given roots, as `numpy.polynomial.laguerre.lagfromroots`. Conjugate pairs of roots give real coefficients (imaginary parts below `1e-12` of the largest coefficient are rounding).

## Details

- [`roots`](../r-2/roots.md) — Real or complex roots; a multiple root occurs as often as its multiplicity.
- Returns the coefficients of the result in ascending degree.

## Examples

### Basic Examples

```ts
lagfromroots([-1, 1]); // => [1, -4, 2]
```

## See Also

[[`lagadd`](lagadd.md)](lagadd.md), [[`lagsub`](lagsub.md)](lagsub.md), [[`lagmulx`](lagmulx.md)](lagmulx.md), [[`lagmul`](lagmul.md)](lagmul.md) of the same series family.
