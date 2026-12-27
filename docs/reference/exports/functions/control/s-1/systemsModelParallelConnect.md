# systemsModelParallelConnect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/block-operations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/block-operations.ts)

**Surfaces:** functions export

**Usage**

```ts
systemsModelParallelConnect(systems: readonly LtiModelInput[], inputs?: readonly SystemPort[], outputs?: readonly SystemPort[]): LtiModel
```

**See Also:** [`appendSystems`](../a-c/appendSystems.md) · [`dualSystemsModel`](../d/dualSystemsModel.md) · [`lft`](../l-m/lft.md) · [`systemsConnectionsModel`](systemsConnectionsModel.md) · [`systemsModelDelete`](systemsModelDelete.md) · [`systemsModelExtract`](systemsModelExtract.md) · [`systemsModelMerge`](systemsModelMerge.md) · [`systemsModelStateFeedbackConnect`](../s-2/systemsModelStateFeedbackConnect.md)
<!-- END GENERATED -->

Parallel connection of two or more systems, where the outputs add up.

## Details

- With more than two systems the inputs are shared and every output adds up.
- With two systems, the `inputs` pairs select the shared inputs and the `outputs` pairs the summed outputs; the other channels stay separate.
- A pair is `[channel of the first system, channel of the second]`, zero-based.
- Two first-order lags add to a second-order model with denominator `s^2 + 3s + 2`.

## Examples

### Basic Examples

```ts
systemsModelParallelConnect([tf([1], [1, 1]), tf([1], [1, 2])]).den; // => [1,3,2]
```

## See Also

[`parallel`](../p-r/parallel.md), [`systemsModelMerge`](systemsModelMerge.md), [`systemsModelStateFeedbackConnect`](../s-2/systemsModelStateFeedbackConnect.md).
