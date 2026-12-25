# systemsModelExtract

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/block-operations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/block-operations.ts)

**Surfaces:** functions export

**Usage**

```ts
systemsModelExtract(sys: LtiModelInput, selection: ModelSelection): LtiModel
```

**See Also:** [`appendSystems`](../a-c/appendSystems.md) · [`dualSystemsModel`](../d/dualSystemsModel.md) · [`lft`](../l-m/lft.md) · [`systemsConnectionsModel`](systemsConnectionsModel.md) · [`systemsModelDelete`](systemsModelDelete.md) · [`systemsModelMerge`](systemsModelMerge.md) · [`systemsModelParallelConnect`](systemsModelParallelConnect.md) · [`systemsModelStateFeedbackConnect`](../s-2/systemsModelStateFeedbackConnect.md)
<!-- END GENERATED -->

Extract inputs, outputs and states of a system.

## Details

- `selection` holds zero-based `{ inputs, outputs, states }`; an omitted list keeps every channel.
- Channels follow the order of the list, while kept states stay in their original order.
- The result is a subsystem of the same model type.
- Extracting the second input of a two-input model keeps its gain of `2`.

## Examples

### Basic Examples

```ts
systemsModelExtract(ss([[-1]], [[1, 2]], [[1]], [[0, 0]]), { inputs: [1] }).toSs().B; // => [[2]]
```

## See Also

[`systemsModelDelete`](systemsModelDelete.md), [`dualSystemsModel`](../d/dualSystemsModel.md), [`ss2ss`](ss2ss.md).
