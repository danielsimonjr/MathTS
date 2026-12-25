# feedback

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/interconnect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/interconnect.ts)

**Surfaces:** functions export

**Usage**

```ts
feedback(sys1: LtiModelInput, sys2?: LtiModelInput | number, sign?: 1 | -1): LtiModel
feedback(sys1: DelayStateSpaceModel, sys2?: DelaySystemInput | number, sign?: 1 | -1): DelayStateSpaceModel
feedback(sys1: DelaySystemInput, sys2: DelayStateSpaceModel, sign?: 1 | -1): DelayStateSpaceModel
feedback(sys1: DelaySystemInput, sys2?: DelaySystemInput | number, sign: 1 | -1 = -1): LtiModel | DelayStateSpaceModel
```

**See Also:** [`connect`](../a-c/connect.md) · [`parallel`](../p-r/parallel.md) · [`seriesConnect`](../s-1/seriesConnect.md) · [`systemsModelFeedbackConnect`](../s-1/systemsModelFeedbackConnect.md) · [`systemsModelSeriesConnect`](../s-2/systemsModelSeriesConnect.md)
<!-- END GENERATED -->

Feedback interconnection of a forward path and a feedback path.

## Details

- `feedback(sys1, sys2, sign)` closes the loop, with `sys2` defaulting to unity and `sign` to `-1` for negative feedback.
- A positive `sign` gives positive feedback.
- Sample delays in the loop become states; a continuous delay throws unless a [`delayss`](../d/delayss.md) model is passed.
- Incompatible sample times, an improper model, a dimension mismatch or a singular algebraic loop throws `RangeError`.
- Unity negative feedback on `1/(s+1)` gives `1/(s+2)`.

## Examples

### Basic Examples

```ts
feedback(tf([1], [1, 1])).den; // => [1,2]
feedback(tf([1], [1, 1]), 2, -1).den; // => [1,3]
```

## See Also

[`seriesConnect`](../s-1/seriesConnect.md), [`parallel`](../p-r/parallel.md), [`connect`](../a-c/connect.md), [`systemsModelFeedbackConnect`](../s-1/systemsModelFeedbackConnect.md).
