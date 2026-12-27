# fitglm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-fitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-fitting.ts)

**Surfaces:** functions export

**Usage**

```ts
fitglm(XInput: NativeMatrixInput<number[][]>, yInput: ScientificVector, options?: FitGlmOptions): GeneralizedLinearModelObject
```

**See Also:** [`CensoredLinearModel`](../a-c/CensoredLinearModel.md) · [`GeneralizedLinearModel`](../g-k/GeneralizedLinearModel.md) · [`LinearModel`](../l/LinearModel.md) · [`MultinomialRegression`](../m-o/MultinomialRegression.md) · [`fitlmcens`](fitlmcens.md) · [`fitmnr`](fitmnr.md) · [`fitrqlinear`](fitrqlinear.md) · [`mvregress`](../m-o/mvregress.md)
<!-- END GENERATED -->

MATLAB `fitglm`-shaped generalized linear model object.

## Details

- `fitglm(X, y, options?)` returns the same `GeneralizedLinearModelObject` as [`GeneralizedLinearModel`](../g-k/GeneralizedLinearModel.md): IRLS fit with `coefficients`, residual families, `deviance`, `aic`, `bic`, `family`, `link`, the `predict`, `coefCI`, `coefTest`, `devianceTest` and `anova` methods.
- `options` follows `FitGlmOptions`; the default family is the Gaussian identity-link regression.

## Examples

### Basic Examples

```ts
const m = fitglm([[1], [2], [3], [4]], [0, 0, 1, 1]);
[Math.round(m.coefficients[1] * 1e6) / 1e6, m.family]; // => [0.4, 'normal']
```

## See Also

[`stepwiseglm`](../s/stepwiseglm.md) adds stepwise predictor selection.
