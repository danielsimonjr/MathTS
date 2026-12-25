# hermadd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermadd(c1: RealSeriesOperand, c2: RealSeriesOperand): number[]
hermadd(c1: SeriesOperand, c2: SeriesOperand): SeriesVector
```

**See Also:** [`herm2poly`](herm2poly.md) · [`hermcompanion`](hermcompanion.md) · [`hermder`](hermder.md) · [`hermdiv`](hermdiv.md) · [`hermfit`](../h-2/hermfit.md) · [`hermfromroots`](../h-2/hermfromroots.md) · [`hermgrid2d`](../h-2/hermgrid2d.md) · [`hermgrid3d`](../h-2/hermgrid3d.md)
<!-- END GENERATED -->

Series of physicists' Hermite polynomials `H_k`: arithmetic, evaluation, calculus, fits, roots and conversions, with the names and conventions of `numpy.polynomial.hermite`. The shared kernel is `series-kernel.ts`. / import { bindAdd, bindCompanion, bindDerivative, bindDiv, bindFit, bindFromPower, bindFromRoots, bindGrid2d, bindGrid3d, bindIntegral, bindLine, bindMul, bindMulx, bindPow, bindRoots, bindToPower, bindTrim, bindVal, bindVal2d, bindVal3d, bindValNd, bindVander, bindVander2d, bindVander3d, bindWeight, type SeriesBinary, type SeriesCompanion, type SeriesDerivative, type SeriesDivision, type SeriesEvaluation, type SeriesEvaluation2D, type SeriesEvaluation3D, type SeriesEvaluationND, type SeriesFit, type SeriesFromRoots, type SeriesIntegral, type SeriesLine, type SeriesPower, type SeriesRoots, type SeriesTrim, type SeriesUnary, type SeriesVandermonde, type SeriesVandermonde2D, type SeriesVandermonde3D, type SeriesWeight, } from './series-bindings.js'; import { HERMITE_FAMILY } from './series-families.js'; /** Sum of two Hermite series, as `numpy.polynomial.hermite.hermadd`.

## Details

- `c1` — Coefficients of the first series, in ascending degree.
- `c2` — Coefficients of the second series, in ascending degree.
- Returns the coefficients of the result in ascending degree, without trailing zeros.

## Examples

### Basic Examples

```ts
hermadd([1, 2, 3], [3, 2, 1]); // => [4, 4, 4]
```

## See Also

[[`hermsub`](../h-2/hermsub.md)](../h-2/hermsub.md), [[`hermmulx`](../h-2/hermmulx.md)](../h-2/hermmulx.md), [[`hermmul`](../h-2/hermmul.md)](../h-2/hermmul.md), [[`hermdiv`](hermdiv.md)](hermdiv.md) of the same series family.
