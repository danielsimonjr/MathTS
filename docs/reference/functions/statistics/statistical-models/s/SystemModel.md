# SystemModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
SystemModel(spec: SystemModelSpec): SystemModelObject
```

**See Also:** [`DecisionTreeModel`](../d-e/DecisionTreeModel.md) · [`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) · [`ExponentialModel`](../d-e/ExponentialModel.md) · [`FittedModel`](../f/FittedModel.md) · [`FormulaModel`](../f/FormulaModel.md) · [`KernelModelFit`](../g-k/KernelModelFit.md) · [`LocalModelFit`](../l/LocalModelFit.md) · [`LogModel`](../l/LogModel.md)
<!-- END GENERATED -->

State-space system model object.

## Details

- `SystemModel({ A, B, C, D?, sampleTime? })` builds the state-space model from the transition `A` (`n x n`), input `B` (`n x m`), output `C` (`p x n`) and optional feedthrough `D` matrices; `sampleTime` above `0` marks the model discrete.
- The object exposes the frozen matrices, `discrete`, `sampleTime`, and the methods `simulate(u)`, `stepResponse()`, `impulseResponse()`, `poles()`, `isStable()` and `dcGain()`.

## Examples

### Basic Examples

```ts
const m = SystemModel({
  A: [
    [1, 0],
    [0, 1],
  ],
  B: [[0], [1]],
  C: [[1, 0]],
});
[m.kind, m.discrete]; // => ['SystemModel', false]
```

## See Also

[`KalmanFilter`](../../stochastic-processes/i-p/KalmanFilter.md) consumes the same state-space form.
