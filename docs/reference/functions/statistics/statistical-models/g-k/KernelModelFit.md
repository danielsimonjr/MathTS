# KernelModelFit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
KernelModelFit(XInput: NativeMatrixInput<number[][]> | ScientificVector, yInput: ScientificVector, options?: KernelModelFitOptions): KernelModelFitObject
```

**See Also:** [`DecisionTreeModel`](../d-e/DecisionTreeModel.md) · [`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) · [`ExponentialModel`](../d-e/ExponentialModel.md) · [`FittedModel`](../f/FittedModel.md) · [`FormulaModel`](../f/FormulaModel.md) · [`LocalModelFit`](../l/LocalModelFit.md) · [`LogModel`](../l/LogModel.md) · [`ModelFit`](../m-o/ModelFit.md)
<!-- END GENERATED -->

Kernel-smoothing (Nadaraya-Watson) model.

## Details

- `KernelModelFit(X, y, options?)` fits the nonparametric kernel smoother over the design `X` (rows are observations) against the response `y`, with the `options` kernel (`'gaussian'` default), `bandwidth` (automatic by default) and smoothing `order`.
- The object exposes `fittedValues`, `residuals`, `r2`, `mse` and the `predict(Xnew)` reader.

## Examples

### Basic Examples

```ts
const m = KernelModelFit([[1], [2], [3], [4]], [0, 0, 1, 1]);
[m.kind, m.kernel]; // => ['KernelModelFit', 'gaussian']
```

## See Also

[`LocalModelFit`](../l/LocalModelFit.md) fits local polynomials instead of the kernel mean.
