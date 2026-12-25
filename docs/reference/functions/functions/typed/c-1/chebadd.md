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

Series of first-kind Chebyshev polynomials `T_k`: arithmetic, evaluation, calculus, fits, roots and conversions, with the names and conventions of `numpy.polynomial.chebyshev`. The shared kernel is `series-kernel.ts`. / import { assertAllocSize } from '../../../shared/limits.js'; import { cleanZero } from '../helpers.js'; import { MAX_POLYNOMIAL_DEGREE } from '../size-limits.js'; import { bindAdd, bindCompanion, bindDerivative, bindDiv, bindFit, bindFromPower, bindFromRoots, bindGrid2d, bindGrid3d, bindIntegral, bindLine, bindMul, bindMulx, bindPow, bindRoots, bindToPower, bindTrim, bindVal, bindVal2d, bindVal3d, bindValNd, bindVander, bindVander2d, bindVander3d, bindWeight, readCount, type SeriesBinary, type SeriesCompanion, type SeriesDerivative, type SeriesDivision, type SeriesEvaluation, type SeriesEvaluation2D, type SeriesEvaluation3D, type SeriesEvaluationND, type SeriesFit, type SeriesFromRoots, type SeriesIntegral, type SeriesLine, type SeriesPower, type SeriesRoots, type SeriesTrim, type SeriesUnary, type SeriesVandermonde, type SeriesVandermonde2D, type SeriesVandermonde3D, type SeriesWeight, } from './series-bindings.js'; import { CHEBYSHEV_FAMILY } from './series-families.js'; import { vandermonde } from './series-kernel.js'; /** Sum of two Chebyshev series, as `numpy.polynomial.chebyshev.chebadd`.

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

[[`chebsub`](../c-2/chebsub.md)](../c-2/chebsub.md), [[`chebmulx`](../c-2/chebmulx.md)](../c-2/chebmulx.md), [[`chebmul`](../c-2/chebmul.md)](../c-2/chebmul.md), [[`chebdiv`](chebdiv.md)](chebdiv.md) of the same series family.
