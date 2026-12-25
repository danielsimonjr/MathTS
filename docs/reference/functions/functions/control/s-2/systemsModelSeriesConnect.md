# systemsModelSeriesConnect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/interconnect.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/interconnect.ts)

**Surfaces:** functions export

**Usage**

```ts
systemsModelSeriesConnect(...systems: readonly LtiModelInput[]): LtiModel
systemsModelSeriesConnect(...systems: readonly DelaySystemInput[]): LtiModel | DelayStateSpaceModel
systemsModelSeriesConnect(...systems: readonly DelaySystemInput[]): LtiModel | DelayStateSpaceModel
```

**See Also:** [`connect`](../a-c/connect.md) · [`feedback`](../e-h/feedback.md) · [`parallel`](../p-r/parallel.md) · [`seriesConnect`](../s-1/seriesConnect.md) · [`systemsModelFeedbackConnect`](../s-1/systemsModelFeedbackConnect.md)
<!-- END GENERATED -->

Variadic series interconnection from left to right.

## Details

- Connects one or more models in cascade, so the last argument is the downstream model.
- A single argument is returned as the interconnection of one model.
- The result is the same as chaining [`seriesConnect`](../s-1/seriesConnect.md).
- Three first-order lags give the denominator `s^3 + 6s^2 + 11s + 6`.

## Examples

### Basic Examples

```ts
systemsModelSeriesConnect(tf([1], [1, 1]), tf([2], [1, 2]), tf([3], [1, 3])).den; // => [1,6,11,6]
```

## See Also

[`seriesConnect`](../s-1/seriesConnect.md), [`systemsModelFeedbackConnect`](../s-1/systemsModelFeedbackConnect.md), [`parallel`](../p-r/parallel.md).
