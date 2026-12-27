# fitmnr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-fitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-fitting.ts)

**Surfaces:** functions export

**Usage**

```ts
fitmnr(XInput: NativeMatrixInput<number[][]>, yInput: readonly (number | string)[], options?: FitMnrOptions): MultinomialRegressionObject
```

**See Also:** [`CensoredLinearModel`](../a-c/CensoredLinearModel.md) · [`GeneralizedLinearModel`](../g-k/GeneralizedLinearModel.md) · [`LinearModel`](../l/LinearModel.md) · [`MultinomialRegression`](../m-o/MultinomialRegression.md) · [`fitglm`](fitglm.md) · [`fitlmcens`](fitlmcens.md) · [`fitrqlinear`](fitrqlinear.md) · [`mvregress`](../m-o/mvregress.md)
<!-- END GENERATED -->

MATLAB `fitmnr`-shaped multinomial regression.

## Details

- `fitmnr(X, y, options?)` fits the categorical logit model of the design `X` against the class labels `y` and returns the `MultinomialRegressionObject` (see [`MultinomialRegression`](../m-o/MultinomialRegression.md) for the fields and its `predictProba`).
- `options` selects `modelType` (`'nominal'` default, `'hierarchical'`), the reference class and the penalization.

## Examples

### Basic Examples

```ts
const m = fitmnr([[1], [2], [3], [4]], [0, 0, 1, 1]);
[m.kind, m.modelType]; // => ['MultinomialRegression', 'nominal']
```

## See Also

[`MultinomialRegression`](../m-o/MultinomialRegression.md) documents the model object in full.
