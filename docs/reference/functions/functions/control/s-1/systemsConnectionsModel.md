# systemsConnectionsModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/block-operations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/block-operations.ts)

**Surfaces:** functions export

**Usage**

```ts
systemsConnectionsModel(systems: readonly LtiModelInput[], connections: readonly SystemConnection[], inputs: readonly SystemPort[], outputs: readonly SystemPort[]): StateSpaceModel
```

**See Also:** [`appendSystems`](../a-c/appendSystems.md) · [`dualSystemsModel`](../d/dualSystemsModel.md) · [`lft`](../l-m/lft.md) · [`systemsModelDelete`](systemsModelDelete.md) · [`systemsModelExtract`](systemsModelExtract.md) · [`systemsModelMerge`](systemsModelMerge.md) · [`systemsModelParallelConnect`](systemsModelParallelConnect.md) · [`systemsModelStateFeedbackConnect`](../s-2/systemsModelStateFeedbackConnect.md)
<!-- END GENERATED -->

Connect several systems by a list of signals.

## Details

- A connection is `{ from: [system, output], to: [system, input], gain }`, and several signals into one input add up.
- `inputs` and `outputs` list the external ports as `[system, channel]` pairs.
- All systems must share a sample time, and the result is a state-space model of the network.
- Connections use zero-based system and channel indices.

## Examples

### Basic Examples

```ts
const C = tf([2], [1, 0]);
const G = tf([1], [1, 1]);
const cl = systemsConnectionsModel(
  [C, G],
  [
    { from: [0, 0], to: [1, 0] },
    { from: [1, 0], to: [0, 0], gain: -1 },
  ],
  [[0, 0]],
  [[1, 0]]
);
cl.inputs; // => 1
```

## See Also

[`connect`](../a-c/connect.md), [`lft`](../l-m/lft.md), [`systemsModelParallelConnect`](systemsModelParallelConnect.md).
