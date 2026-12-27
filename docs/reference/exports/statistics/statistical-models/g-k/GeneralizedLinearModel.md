# GeneralizedLinearModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-fitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-fitting.ts)

**Surfaces:** functions export

**Usage**

```ts
GeneralizedLinearModel(XInput: NativeMatrixInput<number[][]>, yInput: ScientificVector, options?: FitGlmOptions): GeneralizedLinearModelObject
```

**See Also:** [`CensoredLinearModel`](../a-c/CensoredLinearModel.md) · [`LinearModel`](../l/LinearModel.md) · [`MultinomialRegression`](../m-o/MultinomialRegression.md) · [`fitglm`](../f/fitglm.md) · [`fitlmcens`](../f/fitlmcens.md) · [`fitmnr`](../f/fitmnr.md) · [`fitrqlinear`](../f/fitrqlinear.md) · [`mvregress`](../m-o/mvregress.md)
<!-- END GENERATED -->

Mathematica-style generalized linear model object.

## Details

- `GeneralizedLinearModel(X, y, options?)` fits the GLM of the design `X` (rows are observations) against the response `y` and returns a `GeneralizedLinearModelObject` with `coefficients`, `stderr`, `tValues`, `pValues`, `covb`, `fittedValues`, the three residual families (`residuals`, `pearsonResiduals`, `devianceResiduals`, `workingResiduals`), `deviance`, `nullDeviance`, `dispersion`, `dfResidual`, `logLikelihood`, `aic`, `bic`, `family`, `link`, `intercept`, `iterations`, `predict`, `coefCI`, `coefTest`, `devianceTest` and `anova`.
- `options` follows `FitGlmOptions` (family name and its parameters, link override, intercept).

## Examples

### Basic Examples

```ts
const m = GeneralizedLinearModel([[1], [2], [3], [4]], [0, 0, 1, 1]);
[Math.round(m.coefficients[1] * 1e6) / 1e6, m.family]; // => [0.4, 'normal']
```

## See Also

[`fitglm`](../f/fitglm.md) is the MATLAB-named twin, and [`stepwiseglm`](../s/stepwiseglm.md) adds stepwise selection.
