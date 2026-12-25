# NearestModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
NearestModel(XInput: NativeMatrixInput<number[][]>, yInput: readonly (number | string)[], options?: NearestModelOptions): NearestModelObject
```

**See Also:** [`DecisionTreeModel`](../d-e/DecisionTreeModel.md) · [`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) · [`ExponentialModel`](../d-e/ExponentialModel.md) · [`FittedModel`](../f/FittedModel.md) · [`FormulaModel`](../f/FormulaModel.md) · [`KernelModelFit`](../g-k/KernelModelFit.md) · [`LocalModelFit`](../l/LocalModelFit.md) · [`LogModel`](../l/LogModel.md)
<!-- END GENERATED -->

k-nearest-neighbor model.

## Details

- `NearestModel(X, y, options?)` builds the k-NN learner over the design `X` (rows are observations) and labels `y`, with `options.k` (default `4`), `metric` (default `'euclidean'`) and `weights` (`'uniform'` default or `'distance'`).
- The object exposes `k`, `task` (decided by the labels), `metric`, `weights` and the `predict(Xnew)` and `kneighbors(Xnew)` readers.

## Examples

### Basic Examples

```ts
const m = NearestModel([[1], [2], [3], [4]], [0, 0, 1, 1]);
[m.kind, m.metric]; // => ['NearestModel', 'euclidean']
```

## See Also

[`DecisionTreeModel`](../d-e/DecisionTreeModel.md) learns a global split structure instead of local neighborhoods.
