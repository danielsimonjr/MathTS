# stepwiseglm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-fitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-fitting.ts)

**Surfaces:** functions export

**Usage**

```ts
stepwiseglm(XInput: NativeMatrixInput<number[][]>, yInput: ScientificVector, options?: StepwiseGlmOptions): GeneralizedLinearModelObject
```

**See Also:** [`CensoredLinearModel`](../a-c/CensoredLinearModel.md) · [`GeneralizedLinearModel`](../g-k/GeneralizedLinearModel.md) · [`LinearModel`](../l/LinearModel.md) · [`MultinomialRegression`](../m-o/MultinomialRegression.md) · [`fitglm`](../f/fitglm.md) · [`fitlmcens`](../f/fitlmcens.md) · [`fitmnr`](../f/fitmnr.md) · [`fitrqlinear`](../f/fitrqlinear.md)
<!-- END GENERATED -->

Stepwise generalized linear model selection.

## Details

- `stepwiseglm(X, y, options?)` runs the stepwise in/out selection over the design columns `X` for the generalized linear model of the response `y` (`options` follows `StepwiseGlmOptions` with family, entry and removal levels), returning the fitted `GeneralizedLinearModelObject` of the selected model.

## Examples

### Basic Examples

```ts
const m = stepwiseglm([[1], [2], [3], [4]], [0, 0, 1, 1]);
m.kind; // => 'GeneralizedLinearModel'
```

## See Also

[`fitglm`](../f/fitglm.md) fits without selection, and [`GeneralizedLinearModel`](../g-k/GeneralizedLinearModel.md) documents the object.
