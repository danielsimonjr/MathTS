# DecisionTreeModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
DecisionTreeModel(XInput: NativeMatrixInput<number[][]>, yInput: readonly (number | string)[], options?: DecisionTreeOptions): DecisionTreeModelObject
```

**See Also:** [`EstimatedVariogramModel`](EstimatedVariogramModel.md) · [`ExponentialModel`](ExponentialModel.md) · [`FittedModel`](../f/FittedModel.md) · [`FormulaModel`](../f/FormulaModel.md) · [`KernelModelFit`](../g-k/KernelModelFit.md) · [`LocalModelFit`](../l/LocalModelFit.md) · [`LogModel`](../l/LogModel.md) · [`ModelFit`](../m-o/ModelFit.md)
<!-- END GENERATED -->

Classification or regression decision tree.

## Details

- `DecisionTreeModel(X, y, options?)` builds the CART tree over the design `X` (rows are observations) and the class or numeric labels `y`, choosing the task (`'classification'` for non-numeric labels, `'regression'` otherwise) by the labels; `options` follows `DecisionTreeOptions` (split criterion, `maxDepth`, min leaf size).
- The model object exposes `root` (the readable node tree with `feature`, `threshold`, `left`, `right` and per-leaf `value`), `depth`, `numLeaves`, `featureImportances` and the `predict(Xnew)` and `score` methods.

## Examples

### Basic Examples

```ts
const m = DecisionTreeModel([[1], [2], [3], [4]], [0, 0, 1, 1]);
m.kind; // => 'DecisionTreeModel'
m.task; // => 'regression'
```

## See Also

[`NearestModel`](../m-o/NearestModel.md) and [`PerceptronModel`](../p-r/PerceptronModel.md) are the other classifiers of this file.
