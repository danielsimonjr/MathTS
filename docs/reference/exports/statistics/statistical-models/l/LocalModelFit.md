# LocalModelFit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
LocalModelFit(XInput: NativeMatrixInput<number[][]> | ScientificVector, yInput: ScientificVector, options?: LocalModelFitOptions): LocalModelFitObject
```

**See Also:** [`DecisionTreeModel`](../d-e/DecisionTreeModel.md) · [`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) · [`ExponentialModel`](../d-e/ExponentialModel.md) · [`FittedModel`](../f/FittedModel.md) · [`FormulaModel`](../f/FormulaModel.md) · [`KernelModelFit`](../g-k/KernelModelFit.md) · [`LogModel`](LogModel.md) · [`ModelFit`](../m-o/ModelFit.md)
<!-- END GENERATED -->

Locally weighted polynomial regression (LOESS).

## Details

- `LocalModelFit(X, y, options?)` fits the local polynomial smoother over the design `X` (rows are observations) against the response `y`, with the `options` span (default `0.75`) and local `degree` (default `1`).
- The object exposes `fittedValues`, `residuals`, `r2`, `mse` and the `predict(Xnew)` reader.

## Examples

### Basic Examples

```ts
const m = LocalModelFit([[1], [2], [3], [4]], [0, 0, 1, 1]);
[m.kind, m.degree]; // => ['LocalModelFit', 1]
```

## See Also

[`KernelModelFit`](../g-k/KernelModelFit.md) is the kernel-smoothing alternative.
