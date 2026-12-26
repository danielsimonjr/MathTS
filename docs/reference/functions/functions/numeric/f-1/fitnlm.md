# fitnlm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/nonlinear-regression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/nonlinear-regression.ts)

**Surfaces:** functions export

**Usage**

```ts
fitnlm(x: SplineVectorInput, y: SplineVectorInput, model: RegressionModel<number> | string, beta0: SplineVectorInput, options?: FitnlmOptions): NonLinearModel
fitnlm(x: readonly (readonly number[])[], y: SplineVectorInput, model: RegressionModel<number[]> | string, beta0: SplineVectorInput, options?: FitnlmOptions): NonLinearModel
fitnlm(x: PredictorInput, y: SplineVectorInput, model: AnyRegressionModel | string, beta0: SplineVectorInput, options: FitnlmOptions = {}): NonLinearModel
```

**See Also:** [`nlinfit`](../n/nlinfit.md) · [`nlparci`](../n/nlparci.md) · [`nlpredci`](../n/nlpredci.md) · [`profileLikelihood`](../p/profileLikelihood.md)
<!-- END GENERATED -->

Nonlinear regression model fit with inference (MATLAB `fitnlm`).

## Details

- `fitnlm(x, y, model, beta0, options?)` fits the nonlinear model — formula string such as `'b1*x/(b2+x)'`, a function, or a `NonLinearModel` — from the starting coefficients `beta0`, returning a model object with `coefficients`, `rSquared` and predictions.
- `coefficients` rows carry the `estimate`, standard error `se`, `tStat` and `pValue` of each parameter, so the fit doubles as a hypothesis report.
- `options.weights`, `exclude`, `coefficientNames`, `maxIter` and `tol` tune the fit; the model must be finite at the start.

## Examples

### Basic Examples

The Michaelis-Menten style fit, with adjusted R-squared near 1:

```ts
const mdl = fitnlm([1, 2, 3, 4, 5], [2.9, 4.2, 4.8, 5.4, 5.6], 'b1*x/(b2+x)', [7, 1]);
mdl.rSquared.adjusted; // => 0.9997940863963629
mdl.coefficients[0].estimate; // => 7.355683431051115
```

## See Also

[`nlinfit`](../n/nlinfit.md) returns the raw least-squares output without the inference wrapper, [`confidence`](../c-1/confidence.md) bounds raw parameters, and [`profileLikelihood`](../p/profileLikelihood.md) reads likelihood profiles off the fit.
