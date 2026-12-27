# appendSystems

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/system-algebra/block-operations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/system-algebra/block-operations.ts)

**Surfaces:** functions export

**Usage**

```ts
appendSystems(...systems: readonly LtiModelInput[]): LtiModel
```

**See Also:** [`dualSystemsModel`](../d/dualSystemsModel.md) · [`lft`](../l-m/lft.md) · [`systemsConnectionsModel`](../s-1/systemsConnectionsModel.md) · [`systemsModelDelete`](../s-1/systemsModelDelete.md) · [`systemsModelExtract`](../s-1/systemsModelExtract.md) · [`systemsModelMerge`](../s-1/systemsModelMerge.md) · [`systemsModelParallelConnect`](../s-1/systemsModelParallelConnect.md) · [`systemsModelStateFeedbackConnect`](../s-2/systemsModelStateFeedbackConnect.md)
<!-- END GENERATED -->

Group systems into one block-diagonal model, with stacked inputs and outputs.

## Details

- No signal is shared: every input of every block stays an input, and every output an output.
- Transfer functions give a transfer matrix, and any other mix gives a state-space model.
- The sample times must agree, and no argument throws `RangeError`.
- Two first-order lags give a model with two inputs and two outputs; `append` in this package adds an element to a list, hence the name.

## Examples

### Basic Examples

```ts
const g = appendSystems(tf([1], [1, 1]), tf([2], [1, 2]));
g.inputs; // => 2
g.outputs; // => 2
```

## See Also

[`systemsModelMerge`](../s-1/systemsModelMerge.md), [`seriesConnect`](../s-1/seriesConnect.md), [`parallel`](../p-r/parallel.md).
