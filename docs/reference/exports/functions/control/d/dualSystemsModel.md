# dualSystemsModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/block-operations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/block-operations.ts)

**Surfaces:** functions export

**Usage**

```ts
dualSystemsModel(sys: LtiModelInput): LtiModel
```

**See Also:** [`appendSystems`](../a-c/appendSystems.md) · [`lft`](../l-m/lft.md) · [`systemsConnectionsModel`](../s-1/systemsConnectionsModel.md) · [`systemsModelDelete`](../s-1/systemsModelDelete.md) · [`systemsModelExtract`](../s-1/systemsModelExtract.md) · [`systemsModelMerge`](../s-1/systemsModelMerge.md) · [`systemsModelParallelConnect`](../s-1/systemsModelParallelConnect.md) · [`systemsModelStateFeedbackConnect`](../s-2/systemsModelStateFeedbackConnect.md)
<!-- END GENERATED -->

Dual (transposed) system.

## Details

- A state-space model becomes `(A^T, C^T, B^T, D^T)`.
- A transfer matrix is transposed, so its inputs and outputs swap.
- The model type is kept, and the channel names follow their channels.
- The dual of a model with output matrix `[7, 8]` has the input matrix `[[7], [8]]`.

## Examples

### Basic Examples

```ts
dualSystemsModel(
  ss(
    [
      [1, 2],
      [3, 4],
    ],
    [[5], [6]],
    [[7, 8]],
    [[0]]
  )
).toSs().B; // => [[7],[8]]
```

## See Also

[`systemsModelExtract`](../s-1/systemsModelExtract.md), [`appendSystems`](../a-c/appendSystems.md), [`ss`](../s-1/ss.md).
