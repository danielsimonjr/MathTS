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

Series of probabilists' Hermite polynomials `He_k`: arithmetic, evaluation, calculus, fits, roots and conversions, with the names and conventions of `numpy.polynomial.hermite_e`. The shared kernel is `series-kernel.ts`. / import type { GaussRule } from '../../../numeric/quadrature/weighted-gauss-nodes.js'; import { rootsHermite } from '../../../numeric/quadrature/weighted-gauss-nodes.js'; import { bindAdd, bindCompanion, bindDerivative, bindDiv, bindFit, bindFromPower, bindFromRoots, bindGrid2d, bindGrid3d, bindIntegral, bindLine, bindMul, bindMulx, bindPow, bindRoots, bindToPower, bindTrim, bindVal, bindVal2d, bindVal3d, bindValNd, bindVander, bindVander2d, bindVander3d, bindWeight, readCount, type SeriesBinary, type SeriesCompanion, type SeriesDerivative, type SeriesDivision, type SeriesEvaluation, type SeriesEvaluation2D, type SeriesEvaluation3D, type SeriesEvaluationND, type SeriesFit, type SeriesFromRoots, type SeriesIntegral, type SeriesLine, type SeriesPower, type SeriesRoots, type SeriesTrim, type SeriesUnary, type SeriesVandermonde, type SeriesVandermonde2D, type SeriesVandermonde3D, type SeriesWeight, } from './series-bindings.js'; import { HERMITE_E_FAMILY } from './series-families.js'; /** Sum of two HermiteE series, as `numpy.polynomial.hermite_e.hermeadd`.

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

[[`hermesub`](hermesub.md)](hermesub.md), [[`hermemulx`](hermemulx.md)](hermemulx.md), [[`hermemul`](hermemul.md)](hermemul.md), [[`hermediv`](hermediv.md)](hermediv.md) of the same series family.
