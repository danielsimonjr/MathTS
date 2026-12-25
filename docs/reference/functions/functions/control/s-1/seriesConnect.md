# seriesConnect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/interconnect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/interconnect.ts)

**Surfaces:** functions export

**Usage**

```ts
seriesConnect(sys1: LtiModelInput, sys2: LtiModelInput, outputs1?: readonly number[], inputs2?: readonly number[]): LtiModel
seriesConnect(sys1: DelayStateSpaceModel, sys2: DelaySystemInput, outputs1?: readonly number[], inputs2?: readonly number[]): DelayStateSpaceModel
seriesConnect(sys1: DelaySystemInput, sys2: DelayStateSpaceModel, outputs1?: readonly number[], inputs2?: readonly number[]): DelayStateSpaceModel
seriesConnect(sys1: DelaySystemInput, sys2: DelaySystemInput, outputs1?: readonly number[], inputs2?: readonly number[]): LtiModel | DelayStateSpaceModel
```

**See Also:** [`connect`](../a-c/connect.md) · [`feedback`](../e-h/feedback.md) · [`parallel`](../p-r/parallel.md) · [`systemsModelFeedbackConnect`](systemsModelFeedbackConnect.md) · [`systemsModelSeriesConnect`](../s-2/systemsModelSeriesConnect.md)
<!-- END GENERATED -->

Series (cascade) interconnection, where the outputs of the first model feed the second.

## Details

- Computes `sys2 * sys1`, so the first argument is the upstream model.
- The optional channel indices select which outputs of the first model feed which inputs of the second, with `0`-based indices.
- A full single-input single-output cascade keeps the transfer-function or zero-pole-gain form, and any other case returns a state-space model.
- The name avoids a collision with the CAS Taylor `series`; every model also exposes `.series(other)`.

## Examples

### Basic Examples

```ts
const g = seriesConnect(tf([1], [1, 1]), tf([2], [1, 2]));
g.num; // => [2]
g.den; // => [1,3,2]
```

## See Also

[`parallel`](../p-r/parallel.md), [`feedback`](../e-h/feedback.md), [`systemsModelSeriesConnect`](../s-2/systemsModelSeriesConnect.md).
