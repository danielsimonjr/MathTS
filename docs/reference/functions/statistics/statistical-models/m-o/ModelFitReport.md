# ModelFitReport

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/mathematica-models.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/mathematica-models.ts)

**Surfaces:** functions export

**Usage**

```ts
ModelFitReport(model: ReportableModel, alpha?: number): ModelFitReportObject
```

**See Also:** [`DecisionTreeModel`](../d-e/DecisionTreeModel.md) · [`EstimatedVariogramModel`](../d-e/EstimatedVariogramModel.md) · [`ExponentialModel`](../d-e/ExponentialModel.md) · [`FittedModel`](../f/FittedModel.md) · [`FormulaModel`](../f/FormulaModel.md) · [`KernelModelFit`](../g-k/KernelModelFit.md) · [`LocalModelFit`](../l/LocalModelFit.md) · [`LogModel`](../l/LogModel.md)
<!-- END GENERATED -->

Parameter-table report of a fitted model.

## Details

- `ModelFitReport(model, alpha?)` builds the tabular report of the `FittedModel`: `kind: 'ModelFitReport'`, the `modelType`, the `confidenceLevel` (`1 - alpha`, default `0.95`) and the `parameterTable` — one row per parameter with `name`, `estimate`, `stderr`, `tStat`, `pValue`, `ciLower` and `ciUpper`.

## Examples

### Basic Examples

```ts
const m = ModelFit(
  [
    [1, 1],
    [2, 2],
    [3, 3],
  ],
  'linear'
);
ModelFitReport(m).parameterTable[1].estimate; // => 1
```

## See Also

[`ModelFit`](ModelFit.md) produces the model this tabulates.
