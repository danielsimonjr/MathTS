# chebadd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/chebyshev-series.ts)

**Surfaces:** functions export

**Usage**

```ts
chebadd(c1: RealSeriesOperand, c2: RealSeriesOperand): number[]
chebadd(c1: SeriesOperand, c2: SeriesOperand): SeriesVector
```

**See Also:** [`cheb2poly`](cheb2poly.md) · [`chebcompanion`](chebcompanion.md) · [`chebder`](chebder.md) · [`chebdiv`](chebdiv.md) · [`chebfit`](chebfit.md) · [`chebfromroots`](chebfromroots.md) · [`chebgrid2d`](chebgrid2d.md) · [`chebgrid3d`](chebgrid3d.md)
<!-- END GENERATED -->

Series of first-kind Chebyshev polynomials `T_k`: arithmetic, evaluation, calculus, fits, roots and conversions, with the names and conventions of `numpy.polynomial.chebyshev`. The shared kernel is `series-kernel.ts`. Sum of two Chebyshev series, as `numpy.polynomial.chebyshev.chebadd`.

## Details

- `c1` — Coefficients of the first series, in ascending degree.
- `c2` — Coefficients of the second series, in ascending degree.
- Returns the coefficients of the result in ascending degree, without trailing zeros.

## Examples

### Basic Examples

```ts
chebadd([1, 2, 3], [3, 2, 1]); // => [4, 4, 4]
```

## See Also

[`chebsub`](../c-2/chebsub.md), [`chebmulx`](../c-2/chebmulx.md), [`chebmul`](../c-2/chebmul.md), [`chebdiv`](chebdiv.md) of the same series family.
