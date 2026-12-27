# systemsModelFeedbackConnect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/interconnect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/interconnect.ts)

**Surfaces:** functions export

**Usage**

```ts
systemsModelFeedbackConnect(sys1: LtiModelInput, sys2?: LtiModelInput | number, opts?: FeedbackConnectOptions): LtiModel
systemsModelFeedbackConnect(sys1: DelayStateSpaceModel, sys2?: DelaySystemInput | number, opts?: FeedbackConnectOptions): DelayStateSpaceModel
systemsModelFeedbackConnect(sys1: DelaySystemInput, sys2: DelayStateSpaceModel, opts?: FeedbackConnectOptions): DelayStateSpaceModel
systemsModelFeedbackConnect(sys1: DelaySystemInput, sys2?: DelaySystemInput | number, opts?: FeedbackConnectOptions): LtiModel | DelayStateSpaceModel
```

**See Also:** [`connect`](../a-c/connect.md) · [`feedback`](../e-h/feedback.md) · [`parallel`](../p-r/parallel.md) · [`seriesConnect`](seriesConnect.md) · [`systemsModelSeriesConnect`](../s-2/systemsModelSeriesConnect.md)
<!-- END GENERATED -->

Feedback interconnection under the Mathematica name.

## Details

- `systemsModelFeedbackConnect(sys1, sys2?, opts?)` defaults to unity negative feedback.
- `sys2` is the feedback path and may be a scalar gain.
- `opts.sign` is `-1` (default) or `1`.
- A positive sign changes the closed-loop denominator from `s + 2` to `s`.

## Examples

### Basic Examples

```ts
const g = tf([1], [1, 1]);
systemsModelFeedbackConnect(g, 2, { sign: -1 }).den; // => [1,3]
systemsModelFeedbackConnect(g, 2, { sign: 1 }).den; // => [1,-1]
```

## See Also

[`feedback`](../e-h/feedback.md), [`systemsModelSeriesConnect`](../s-2/systemsModelSeriesConnect.md), [`connect`](../a-c/connect.md).
