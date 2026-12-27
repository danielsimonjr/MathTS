# systemsModelDelayApproximate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/delays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/delays.ts)

**Surfaces:** functions export

**Usage**

```ts
systemsModelDelayApproximate(sys: LtiModelInput | DelayStateSpaceModel, order = 1): LtiModel
```

**See Also:** [`absorbDelay`](../a-c/absorbDelay.md) · [`delayss`](../d/delayss.md) · [`pade`](../p-r/pade.md) · [`smithDelayCompensator`](smithDelayCompensator.md) · [`systemsModelDelay`](systemsModelDelay.md) · [`thiran`](../t-z/thiran.md) · [`totaldelay`](../t-z/totaldelay.md)
<!-- END GENERATED -->

Delay-free approximation of a model with delays.

## Details

- A continuous-time delay becomes a Padé approximation of the given order.
- A discrete-time delay becomes an exact shift register.
- The order defaults to `1`, so `exp(-s)` becomes `(2 - s) / (s + 2)`.
- The result is a delay-free model of the input type.

## Examples

### Basic Examples

```ts
systemsModelDelayApproximate(systemsModelDelay(1), 1).den; // => [1,2]
```

## See Also

[`systemsModelDelay`](systemsModelDelay.md), [`pade`](../p-r/pade.md), [`absorbDelay`](../a-c/absorbDelay.md).
