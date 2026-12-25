# LinearModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-fitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-fitting.ts)

**Surfaces:** functions export

**Usage**

```ts
LinearModel(XInput: NativeMatrixInput<number[][]>, yInput: ScientificVector, options?: LinearModelOptions): LinearModelObject
```

**See Also:** [`CensoredLinearModel`](../a-c/CensoredLinearModel.md) · [`GeneralizedLinearModel`](../g-k/GeneralizedLinearModel.md) · [`MultinomialRegression`](../m-o/MultinomialRegression.md) · [`fitglm`](../f/fitglm.md) · [`fitlmcens`](../f/fitlmcens.md) · [`fitmnr`](../f/fitmnr.md) · [`fitrqlinear`](../f/fitrqlinear.md) · [`mvregress`](../m-o/mvregress.md)
<!-- END GENERATED -->

Mathematica-style linear regression model object.

## Details

- `LinearModel(X, y, options?)` fits the linear model of the design `X` (rows are observations) against the response `y` and returns a `LinearModelObject`: `coefficients`, `stderr`, `tValues`, `pValues`, `covb`, `r2`, `adjR2`, `fStat`, `fPValue`, `sse`, `sst`, `mse`, `rmse`, `dfResidual`, `dfModel`, `numObservations`, `logLikelihood`, `aic`, `bic`, `fittedValues`, `residuals`, `varNames`, plus the methods `predict(Xnew)`, `coefCI`, `coefTest` and `anova`.
- `options` follows `LinearModelOptions` (intercept inclusion and model formula pieces).

## Examples

### Basic Examples

```ts
const m = LinearModel([[1], [2], [3], [4]], [2, 3.9, 6, 8.2]);
[Math.round(m.coefficients[1] * 1e12) / 1e12, Math.round(m.r2 * 1e12) / 1e12];
// => [2.07, 0.998927613941]
Math.round(m.predict([[2.5]])[0] * 1e12) / 1e12; // => 5.025
```

## See Also

[`fitlm`](../f/fitlm.md) is the MATLAB-named twin and [`CensoredLinearModel`](../a-c/CensoredLinearModel.md) handles censoring.
