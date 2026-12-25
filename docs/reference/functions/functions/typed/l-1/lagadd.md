# lagadd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/laguerre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
lagadd(c1: RealSeriesOperand, c2: RealSeriesOperand): number[]
lagadd(c1: SeriesOperand, c2: SeriesOperand): SeriesVector
```

**See Also:** [`lag2poly`](lag2poly.md) · [`lagcompanion`](lagcompanion.md) · [`lagder`](lagder.md) · [`lagdiv`](lagdiv.md) · [`lagfit`](lagfit.md) · [`lagfromroots`](lagfromroots.md) · [`laggrid2d`](laggrid2d.md) · [`laggrid3d`](laggrid3d.md)
<!-- END GENERATED -->

Series of Laguerre polynomials `L_k`: arithmetic, evaluation, calculus, fits, roots and conversions, with the names and conventions of `numpy.polynomial.laguerre`. The shared kernel is `series-kernel.ts`. / import { bindAdd, bindCompanion, bindDerivative, bindDiv, bindFit, bindFromPower, bindFromRoots, bindGrid2d, bindGrid3d, bindIntegral, bindLine, bindMul, bindMulx, bindPow, bindRoots, bindToPower, bindTrim, bindVal, bindVal2d, bindVal3d, bindValNd, bindVander, bindVander2d, bindVander3d, bindWeight, type SeriesBinary, type SeriesCompanion, type SeriesDerivative, type SeriesDivision, type SeriesEvaluation, type SeriesEvaluation2D, type SeriesEvaluation3D, type SeriesEvaluationND, type SeriesFit, type SeriesFromRoots, type SeriesIntegral, type SeriesLine, type SeriesPower, type SeriesRoots, type SeriesTrim, type SeriesUnary, type SeriesVandermonde, type SeriesVandermonde2D, type SeriesVandermonde3D, type SeriesWeight, } from './series-bindings.js'; import { LAGUERRE_FAMILY } from './series-families.js'; /** Sum of two Laguerre series, as `numpy.polynomial.laguerre.lagadd`.

## Details

- `c1` — Coefficients of the first series, in ascending degree.
- `c2` — Coefficients of the second series, in ascending degree.
- Returns the coefficients of the result in ascending degree, without trailing zeros.

## Examples

### Basic Examples

```ts
lagadd([1, 2, 3], [3, 2, 1]); // => [4, 4, 4]
```

## See Also

[[`lagsub`](lagsub.md)](lagsub.md), [[`lagmulx`](lagmulx.md)](lagmulx.md), [[`lagmul`](lagmul.md)](lagmul.md), [[`lagdiv`](lagdiv.md)](lagdiv.md) of the same series family.
