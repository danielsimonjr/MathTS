# smithDelayCompensator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/delays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/delays.ts)

**Surfaces:** functions export

**Usage**

```ts
smithDelayCompensator(sys: LtiModelInput, controller: LtiModelInput): DelayStateSpaceModel
```

**See Also:** [`absorbDelay`](../a-c/absorbDelay.md) · [`delayss`](../d/delayss.md) · [`pade`](../p-r/pade.md) · [`systemsModelDelay`](systemsModelDelay.md) · [`systemsModelDelayApproximate`](systemsModelDelayApproximate.md) · [`thiran`](../t-z/thiran.md) · [`totaldelay`](../t-z/totaldelay.md)
<!-- END GENERATED -->

Smith delay compensator for a plant with a transport delay.

## Details

- For a plant `P0(s) exp(-s tau)` and a controller `K` designed for the delay-free plant, returns `C = K / (1 + K P0 (1 - exp(-s tau)))`.
- In a negative feedback loop the delay then leaves the characteristic equation, and the closed loop is `exp(-s tau) K P0 / (1 + K P0)`.
- The result is a delay state-space model whose first term carries the delay.
- The plant and the controller must be single-input single-output.

## Examples

### Basic Examples

```ts
const c = smithDelayCompensator(systemsModelDelay(1, tf([1], [1, 1])), tf([2], [1]));
c.terms[0].delay; // => 1
```

## See Also

[`systemsModelDelay`](systemsModelDelay.md), [`feedback`](../e-h/feedback.md), [`pade`](../p-r/pade.md).
