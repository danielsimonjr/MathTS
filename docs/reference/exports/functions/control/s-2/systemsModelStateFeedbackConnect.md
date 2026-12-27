# systemsModelStateFeedbackConnect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/block-operations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/block-operations.ts)

**Surfaces:** functions export

**Usage**

```ts
systemsModelStateFeedbackConnect(sys: LtiModelInput, K: ControlMatrixInput, controls?: readonly number[]): StateSpaceModel
```

**See Also:** [`appendSystems`](../a-c/appendSystems.md) · [`dualSystemsModel`](../d/dualSystemsModel.md) · [`lft`](../l-m/lft.md) · [`systemsConnectionsModel`](../s-1/systemsConnectionsModel.md) · [`systemsModelDelete`](../s-1/systemsModelDelete.md) · [`systemsModelExtract`](../s-1/systemsModelExtract.md) · [`systemsModelMerge`](../s-1/systemsModelMerge.md) · [`systemsModelParallelConnect`](../s-1/systemsModelParallelConnect.md)
<!-- END GENERATED -->

Close a state-feedback loop `u = v - K x`.

## Details

- The closed loop is `A - B K` with the output matrix `C - D K`, and the external inputs `v` stay available.
- `K` has one row per controlled input.
- `controls` lists the zero-based controlled inputs and defaults to all of them.
- A pole at `+1` with a gain of `3` closes to a pole at `-2`.

## Examples

### Basic Examples

```ts
systemsModelStateFeedbackConnect(ss([[1]], [[1]], [[1]], [[0]]), [[3]]).A; // => [[-2]]
```

## See Also

[`feedback`](../e-h/feedback.md), [`lqr`](../l-m/lqr.md), [`systemsModelParallelConnect`](../s-1/systemsModelParallelConnect.md).
