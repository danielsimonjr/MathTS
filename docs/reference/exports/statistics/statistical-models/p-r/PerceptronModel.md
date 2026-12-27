# PerceptronModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
PerceptronModel(XInput: NativeMatrixInput<number[][]>, yInput: readonly (number | string)[], options?: PerceptronOptions): PerceptronModelObject
```

**See Also:** [`DecisionTreeModel`](../d-e/DecisionTreeModel.md) · [`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) · [`ExponentialModel`](../d-e/ExponentialModel.md) · [`FittedModel`](../f/FittedModel.md) · [`FormulaModel`](../f/FormulaModel.md) · [`KernelModelFit`](../g-k/KernelModelFit.md) · [`LocalModelFit`](../l/LocalModelFit.md) · [`LogModel`](../l/LogModel.md)
<!-- END GENERATED -->

Perceptron linear classifier.

## Details

- `PerceptronModel(X, y, options?)` trains the perceptron over the design `X` (rows are observations) and the binary labels `y` (with `options` epochs and step size from `PerceptronOptions`), returning the fitted `weights`, `bias`, the sorted `classes`, the iteration count `iterations` and the `converged` flag (whether the last pass made zero corrections).
- The object exposes `decisionFunction(Xnew)`, `predict(Xnew)` and `score`.

## Examples

### Basic Examples

```ts
const m = PerceptronModel([[1], [2], [3], [4]], [0, 0, 1, 1]);
[m.kind, m.converged]; // => ['PerceptronModel', true]
```

## See Also

[`NearestModel`](../m-o/NearestModel.md) and [`DecisionTreeModel`](../d-e/DecisionTreeModel.md) are the other classifiers of the file.
