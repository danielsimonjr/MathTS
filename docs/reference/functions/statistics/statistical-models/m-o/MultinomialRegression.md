# MultinomialRegression

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-fitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-fitting.ts)

**Surfaces:** functions export

**Usage**

```ts
MultinomialRegression(XInput: NativeMatrixInput<number[][]>, yInput: readonly (number | string)[], options?: FitMnrOptions): MultinomialRegressionObject
```

**See Also:** [`CensoredLinearModel`](../a-c/CensoredLinearModel.md) · [`GeneralizedLinearModel`](../g-k/GeneralizedLinearModel.md) · [`LinearModel`](../l/LinearModel.md) · [`fitglm`](../f/fitglm.md) · [`fitlmcens`](../f/fitlmcens.md) · [`fitmnr`](../f/fitmnr.md) · [`fitrqlinear`](../f/fitrqlinear.md) · [`mvregress`](mvregress.md)
<!-- END GENERATED -->

Mathematica-style multinomial (nominal or hierarchical) regression model object.

## Details

- `MultinomialRegression(X, y, options?)` fits the categorical logit model of the design `X` (rows are observations) against the class labels `y` (numbers or strings) and returns a `MultinomialRegressionObject` with `kind`, `classes`, `modelType` (`'nominal'` default, or `'hierarchical'`), `coefficients`, `stderr`, `tValues`, `pValues`, `covb`, `deviance`, `logLikelihood`, `aic`, `bic`, `iterations`, `predictProba(Xnew)` and `predict(Xnew)`.
- `options` follows `FitMnrOptions` (model type, reference class, penalization).

## Examples

### Basic Examples

```ts
const m = MultinomialRegression([[1], [2], [3], [4]], [0, 0, 1, 1]);
m.modelType; // => 'nominal'
```

## See Also

[`fitmnr`](../f/fitmnr.md) is the MATLAB-named twin.
