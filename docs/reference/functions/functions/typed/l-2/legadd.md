# legadd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/legendre-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/legendre-series.ts)

**Surfaces:** functions export

**Usage**

```ts
legadd(c1: RealSeriesOperand, c2: RealSeriesOperand): number[]
legadd(c1: SeriesOperand, c2: SeriesOperand): SeriesVector
```

**See Also:** [`leg2poly`](leg2poly.md) · [`legcompanion`](legcompanion.md) · [`legder`](legder.md) · [`legdiv`](legdiv.md) · [`legfit`](legfit.md) · [`legfromroots`](legfromroots.md) · [`leggrid2d`](leggrid2d.md) · [`leggrid3d`](leggrid3d.md)
<!-- END GENERATED -->

Series of Legendre polynomials `P_k`: arithmetic, evaluation, calculus, fits, roots and conversions, with the names and conventions of `numpy.polynomial.legendre`. The shared kernel is `series-kernel.ts`. / import { bindAdd, bindCompanion, bindDerivative, bindDiv, bindFit, bindFromPower, bindFromRoots, bindGrid2d, bindGrid3d, bindIntegral, bindLine, bindMul, bindMulx, bindPow, bindRoots, bindToPower, bindTrim, bindVal, bindVal2d, bindVal3d, bindValNd, bindVander, bindVander2d, bindVander3d, bindWeight, type SeriesBinary, type SeriesCompanion, type SeriesDerivative, type SeriesDivision, type SeriesEvaluation, type SeriesEvaluation2D, type SeriesEvaluation3D, type SeriesEvaluationND, type SeriesFit, type SeriesFromRoots, type SeriesIntegral, type SeriesLine, type SeriesPower, type SeriesRoots, type SeriesTrim, type SeriesUnary, type SeriesVandermonde, type SeriesVandermonde2D, type SeriesVandermonde3D, type SeriesWeight, } from './series-bindings.js'; import { LEGENDRE_FAMILY } from './series-families.js'; import { unitAt } from './series-kernel.js'; /** Sum of two Legendre series, as `numpy.polynomial.legendre.legadd`.

## Details

- `c1` — Coefficients of the first series, in ascending degree.
- `c2` — Coefficients of the second series, in ascending degree.
- Returns the coefficients of the result in ascending degree, without trailing zeros.

## Examples

### Basic Examples

```ts
legadd([1, 2, 3], [3, 2, 1]); // => [4, 4, 4]
```

## See Also

[[`legsub`](legsub.md)](legsub.md), [[`legmulx`](legmulx.md)](legmulx.md), [[`legmul`](legmul.md)](legmul.md), [[`legdiv`](legdiv.md)](legdiv.md) of the same series family.
