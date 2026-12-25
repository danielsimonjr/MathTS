# absorbDelay

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/delays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/delays.ts)

**Surfaces:** functions export

**Usage**

```ts
absorbDelay(sys: LtiModelInput): LtiModel
```

**See Also:** [`delayss`](../d/delayss.md) · [`pade`](../p-r/pade.md) · [`smithDelayCompensator`](../s-1/smithDelayCompensator.md) · [`systemsModelDelay`](../s-1/systemsModelDelay.md) · [`systemsModelDelayApproximate`](../s-1/systemsModelDelayApproximate.md) · [`thiran`](../t-z/thiran.md) · [`totaldelay`](../t-z/totaldelay.md)
<!-- END GENERATED -->

Replace the delays of a discrete-time model by poles at `z = 0`.

## Details

- A model without delays comes back unchanged.
- A whole-sample input, output or I/O delay becomes that many poles at the origin, so the denominator gains that many zeros.
- A delayed continuous-time model throws, because a continuous delay is not rational; use [`pade`](../p-r/pade.md) there.
- The model type is kept.

## Examples

### Basic Examples

```ts
absorbDelay(tf([1], [1, -0.5], { dt: 1, inputDelay: [2] })).den; // => [1,-0.5,0,0]
```

## See Also

[`totaldelay`](../t-z/totaldelay.md), [`pade`](../p-r/pade.md), [`delayss`](../d/delayss.md).
