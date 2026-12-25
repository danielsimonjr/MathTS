# lft

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/block-operations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/block-operations.ts)

**Surfaces:** functions export

**Usage**

```ts
lft(sys1: LtiModelInput, sys2: LtiModelInput, nu?: number, ny?: number): StateSpaceModel
```

**See Also:** [`appendSystems`](../a-c/appendSystems.md) · [`dualSystemsModel`](../d/dualSystemsModel.md) · [`systemsConnectionsModel`](../s-1/systemsConnectionsModel.md) · [`systemsModelDelete`](../s-1/systemsModelDelete.md) · [`systemsModelExtract`](../s-1/systemsModelExtract.md) · [`systemsModelMerge`](../s-1/systemsModelMerge.md) · [`systemsModelParallelConnect`](../s-1/systemsModelParallelConnect.md) · [`systemsModelStateFeedbackConnect`](../s-2/systemsModelStateFeedbackConnect.md)
<!-- END GENERATED -->

Redheffer star product and linear fractional transformation.

## Details

- The last `ny` outputs of the first system drive the first `ny` inputs of the second, and the first `nu` outputs of the second drive the last `nu` inputs of the first.
- Without `nu` and `ny` the smaller system is absorbed completely, as `F_l(sys1, sys2)` when it fits into the first system and `F_u` otherwise.
- Returns a state-space model of the interconnection.
- A static gain `0.5` fed back through a unit gain gives the closed-loop gain `2`.

## Examples

### Basic Examples

```ts
lft(
  ss(
    [],
    [],
    [],
    [
      [0, 1],
      [1, 0.5],
    ]
  ),
  ss([], [], [], [[1]])
).D; // => [[2]]
```

## See Also

[`systemsConnectionsModel`](../s-1/systemsConnectionsModel.md), [`connect`](../a-c/connect.md), [`feedback`](../e-h/feedback.md).
