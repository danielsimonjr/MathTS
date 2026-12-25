# systemsModelMerge

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/block-operations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/block-operations.ts)

**Surfaces:** functions export

**Usage**

```ts
systemsModelMerge(systems: readonly LtiModelInput[]): LtiModel
```

**See Also:** [`appendSystems`](../a-c/appendSystems.md) · [`dualSystemsModel`](../d/dualSystemsModel.md) · [`lft`](../l-m/lft.md) · [`systemsConnectionsModel`](systemsConnectionsModel.md) · [`systemsModelDelete`](systemsModelDelete.md) · [`systemsModelExtract`](systemsModelExtract.md) · [`systemsModelParallelConnect`](systemsModelParallelConnect.md) · [`systemsModelStateFeedbackConnect`](../s-2/systemsModelStateFeedbackConnect.md)
<!-- END GENERATED -->

Merge systems into one model with stacked inputs and outputs.

## Details

- The result is the block-diagonal model of [`appendSystems`](../a-c/appendSystems.md), so no signal is shared.
- The argument must be an array, or the call throws `TypeError`.
- Two first-order lags give a model with two inputs.
- All systems must share a sample time.

## Examples

### Basic Examples

```ts
systemsModelMerge([tf([1], [1, 1]), tf([2], [1, 2])]).inputs; // => 2
```

## See Also

[`appendSystems`](../a-c/appendSystems.md), [`systemsModelParallelConnect`](systemsModelParallelConnect.md), [`seriesConnect`](seriesConnect.md).
