# hermeadd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermeadd(c1: RealSeriesOperand, c2: RealSeriesOperand): number[]
hermeadd(c1: SeriesOperand, c2: SeriesOperand): SeriesVector
```

**See Also:** [`herme2poly`](herme2poly.md) · [`hermecompanion`](hermecompanion.md) · [`hermeder`](hermeder.md) · [`hermediv`](hermediv.md) · [`hermefit`](hermefit.md) · [`hermefromroots`](hermefromroots.md) · [`hermegauss`](hermegauss.md) · [`hermegrid2d`](hermegrid2d.md)
<!-- END GENERATED -->

Series of probabilists' Hermite polynomials `He_k`: arithmetic, evaluation, calculus, fits, roots and conversions, with the names and conventions of `numpy.polynomial.hermite_e`. The shared kernel is `series-kernel.ts`. Sum of two HermiteE series, as `numpy.polynomial.hermite_e.hermeadd`.

## Details

- `c1` — Coefficients of the first series, in ascending degree.
- `c2` — Coefficients of the second series, in ascending degree.
- Returns the coefficients of the result in ascending degree, without trailing zeros.

## Examples

### Basic Examples

```ts
hermeadd([1, 2, 3], [3, 2, 1]); // => [4, 4, 4]
```

## See Also

[`hermesub`](hermesub.md), [`hermemulx`](hermemulx.md), [`hermemul`](hermemul.md), [`hermediv`](hermediv.md) of the same series family.
