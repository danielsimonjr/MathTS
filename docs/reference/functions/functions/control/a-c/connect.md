# connect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/interconnect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/interconnect.ts)

**Surfaces:** functions export

**Usage**

```ts
connect(systems: LtiModelInput | readonly LtiModelInput[], connectionsOrInputs: readonly string[] | ConnectNamedSpec | ConnectIndexSpec | readonly (readonly number[])[], outputsOrInputs?: readonly string[] | readonly number[], maybeOutputs?: re...
connect(systems: DelayStateSpaceModel | readonly DelaySystemInput[], connectionsOrInputs: readonly string[] | ConnectNamedSpec | ConnectIndexSpec | readonly (readonly number[])[], outputsOrInputs?: readonly string[] | readonly number[], maybeOu...
connect(systems: DelaySystemInput | readonly DelaySystemInput[], connectionsOrInputs: readonly string[] | ConnectNamedSpec | ConnectIndexSpec | readonly (readonly number[])[], outputsOrInputs?: readonly string[] | readonly number[], maybeOutput...
```

**See Also:** [`feedback`](../e-h/feedback.md) · [`parallel`](../p-r/parallel.md) · [`seriesConnect`](../s-1/seriesConnect.md) · [`systemsModelFeedbackConnect`](../s-1/systemsModelFeedbackConnect.md) · [`systemsModelSeriesConnect`](../s-2/systemsModelSeriesConnect.md)
<!-- END GENERATED -->

Block-diagram interconnection of models.

## Details

- The name-based form wires matching `outputName` to `inputName` channels across the blocks, with optional summing junctions in `sumBlocks`, and exposes the named `inputs` and `outputs`.
- The index-based form uses a `1`-based signed connection matrix `Q`, where row `[uIdx, y1, -y2]` means `u_{uIdx} = y_1 - y_2`, and keeps the `1`-based external inputs and outputs.
- Sample delays become states; a continuous delay throws unless one block is a [`delayss`](../d/delayss.md) model, and the result is then an exact delay model.
- Returns an interconnected state-space model.

## Examples

### Basic Examples

```ts
const C = tf([2], [1, 0], { inputName: ['e'], outputName: ['u'] });
const G = tf([1], [1, 1], { inputName: ['u'], outputName: ['y'] });
const cl = connect([C, G], {
  inputs: ['r'],
  outputs: ['y'],
  sumBlocks: [
    {
      output: 'e',
      terms: [
        { name: 'r', sign: 1 },
        { name: 'y', sign: -1 },
      ],
    },
  ],
});
cl.inputs; // => 1
```

## See Also

[`feedback`](../e-h/feedback.md), [`seriesConnect`](../s-1/seriesConnect.md), [`parallel`](../p-r/parallel.md).
