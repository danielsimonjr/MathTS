# parallel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/interconnect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/interconnect.ts)

**Surfaces:** functions export

**Usage**

```ts
parallel(sys1: LtiModelInput, sys2: LtiModelInput, in1?: readonly number[], in2?: readonly number[], out1?: readonly number[], out2?: readonly number[]): LtiModel
parallel(sys1: DelayStateSpaceModel, sys2: DelaySystemInput, in1?: readonly number[], in2?: readonly number[], out1?: readonly number[], out2?: readonly number[]): DelayStateSpaceModel
parallel(sys1: DelaySystemInput, sys2: DelayStateSpaceModel, in1?: readonly number[], in2?: readonly number[], out1?: readonly number[], out2?: readonly number[]): DelayStateSpaceModel
parallel(sys1: DelaySystemInput, sys2: DelaySystemInput, in1?: readonly number[], in2?: readonly number[], out1?: readonly number[], out2?: readonly number[]): LtiModel | DelayStateSpaceModel
```

**See Also:** [`connect`](../a-c/connect.md) · [`feedback`](../e-h/feedback.md) · [`seriesConnect`](../s-1/seriesConnect.md) · [`systemsModelFeedbackConnect`](../s-1/systemsModelFeedbackConnect.md) · [`systemsModelSeriesConnect`](../s-2/systemsModelSeriesConnect.md)
<!-- END GENERATED -->

Parallel interconnection of two models, which adds them.

## Details

- `parallel(sys1, sys2)` computes `sys1 + sys2` on the full channel set.
- The partial form shares the given inputs and sums the given outputs, with `0`-based channel indices.
- Equal delays are kept; other delays become states, and a continuous delay throws unless a [`delayss`](../d/delayss.md) model is passed.
- Two first-order lags add to a second-order model with denominator `s^2 + 3s + 2`.

## Examples

### Basic Examples

```ts
parallel(tf([1], [1, 1]), tf([1], [1, 2])).den; // => [1,3,2]
```

## See Also

[`seriesConnect`](../s-1/seriesConnect.md), [`feedback`](../e-h/feedback.md), [`connect`](../a-c/connect.md).
