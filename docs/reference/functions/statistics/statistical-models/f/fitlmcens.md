# fitlmcens

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-fitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-fitting.ts)

**Surfaces:** functions export

**Usage**

```ts
fitlmcens(XInput: NativeMatrixInput<number[][]>, yInput: ScientificVector, censoredInput?: readonly CensorFlag[], options?: FitLmCensOptions): CensoredLinearModelObject
```

**See Also:** [`CensoredLinearModel`](../a-c/CensoredLinearModel.md) · [`GeneralizedLinearModel`](../g-k/GeneralizedLinearModel.md) · [`LinearModel`](../l/LinearModel.md) · [`MultinomialRegression`](../m-o/MultinomialRegression.md) · [`fitglm`](fitglm.md) · [`fitmnr`](fitmnr.md) · [`fitrqlinear`](fitrqlinear.md) · [`mvregress`](../m-o/mvregress.md)
<!-- END GENERATED -->

MATLAB `fitlmcens`-shaped censored linear regression.

## Details

- `fitlmcens(X, y, censoredInput?, options?)` fits the Tobit-likelihood linear model of the design `X` against the response `y` with the censor flags per observation, returning the `CensoredLinearModelObject` (see [`CensoredLinearModel`](../a-c/CensoredLinearModel.md) for the fields).
- Without censor flags every observation is uncensored, so the fit reduces to the ordinary least-squares one.

## Examples

### Basic Examples

```ts
fitlmcens([[1], [2], [3], [4]], [2, 3.9, 6, 8.2]).numCensored; // => 0
```

## See Also

[`CensoredLinearModel`](../a-c/CensoredLinearModel.md) documents the model object in full.
