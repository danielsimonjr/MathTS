# systemsModelDelay

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/model-data/delays.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/model-data/delays.ts)

**Surfaces:** functions export

**Usage**

```ts
systemsModelDelay(tau: number, sysOrDt: LtiModelInput | number = 0): LtiModel
```

**See Also:** [`absorbDelay`](../a-c/absorbDelay.md) · [`delayss`](../d/delayss.md) · [`pade`](../p-r/pade.md) · [`smithDelayCompensator`](smithDelayCompensator.md) · [`systemsModelDelayApproximate`](systemsModelDelayApproximate.md) · [`thiran`](../t-z/thiran.md) · [`totaldelay`](../t-z/totaldelay.md)
<!-- END GENERATED -->

Pure time delay, alone or in front of a model.

## Details

- `systemsModelDelay(tau)` is the model `exp(-s tau)` in continuous time.
- `systemsModelDelay(tau, dt)` with a number is the sample delay `z^-tau`.
- `systemsModelDelay(tau, sys)` delays every input of the model.
- `tau` must be finite and at least `0`; otherwise the call throws `RangeError`.

## Examples

### Basic Examples

```ts
totaldelay(systemsModelDelay(0.5, tf([1], [1, 1]))); // => [[0.5]]
```

## See Also

[`systemsModelDelayApproximate`](systemsModelDelayApproximate.md), [`totaldelay`](../t-z/totaldelay.md), [`delayss`](../d/delayss.md).
