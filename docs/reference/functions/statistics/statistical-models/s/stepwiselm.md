# stepwiselm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/regression-fitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/regression-fitting.ts)

**Surfaces:** functions export

**Usage**

```ts
stepwiselm(XInput: NativeMatrixInput<number[][]>, yInput: ScientificVector, options?: StepwiseLmOptions): LinearModelObject
```

**See Also:** [`CensoredLinearModel`](../a-c/CensoredLinearModel.md) · [`GeneralizedLinearModel`](../g-k/GeneralizedLinearModel.md) · [`LinearModel`](../l/LinearModel.md) · [`MultinomialRegression`](../m-o/MultinomialRegression.md) · [`fitglm`](../f/fitglm.md) · [`fitlmcens`](../f/fitlmcens.md) · [`fitmnr`](../f/fitmnr.md) · [`fitrqlinear`](../f/fitrqlinear.md)
<!-- END GENERATED -->

Stepwise linear model selection.

## Details

- `stepwiselm(X, y, options?)` runs the stepwise in/out selection over the design columns `X` for the linear model of the response `y` (`options` follows `StepwiseLmOptions` with the entry and removal p-value levels), returning the fitted `LinearModelObject` of the selected model.

## Examples

### Basic Examples

```ts
const m = stepwiselm(
  [
    [1, 2],
    [2, 3],
    [3, 5],
    [4, 5],
    [5, 7],
  ],
  [2.5, 4, 6.5, 7.5, 10]
);
m.kind; // => 'LinearModel'
```

## See Also

[`stepwisefit`](stepwisefit.md) exposes the search as a plain result, and [`LinearModel`](../l/LinearModel.md) documents the object.
