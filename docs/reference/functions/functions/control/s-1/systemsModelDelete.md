# systemsModelDelete

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/block-operations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/block-operations.ts)

**Surfaces:** functions export

**Usage**

```ts
systemsModelDelete(sys: LtiModelInput, selection: ModelSelection): LtiModel
```

**See Also:** [`appendSystems`](../a-c/appendSystems.md) · [`dualSystemsModel`](../d/dualSystemsModel.md) · [`lft`](../l-m/lft.md) · [`systemsConnectionsModel`](systemsConnectionsModel.md) · [`systemsModelExtract`](systemsModelExtract.md) · [`systemsModelMerge`](systemsModelMerge.md) · [`systemsModelParallelConnect`](systemsModelParallelConnect.md) · [`systemsModelStateFeedbackConnect`](../s-2/systemsModelStateFeedbackConnect.md)
<!-- END GENERATED -->

Delete inputs, outputs and states of a system.

## Details

- `selection` holds zero-based `{ inputs, outputs, states }` to remove; an omitted list removes nothing.
- States that remain keep their order.
- The result is a subsystem of the same model type.
- Deleting the first input of a two-input model keeps the second, whose gain is `2`.

## Examples

### Basic Examples

```ts
systemsModelDelete(ss([[-1]], [[1, 2]], [[1]], [[0, 0]]), { inputs: [0] }).toSs().B; // => [[2]]
```

## See Also

[`systemsModelExtract`](systemsModelExtract.md), [`ss2ss`](ss2ss.md), [`xperm`](../t-z/xperm.md).
