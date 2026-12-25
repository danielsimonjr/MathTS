# overshoot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/pulse-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/pulse-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
overshoot(x: SignalInput, opts?: AberrationOptions): AberrationResult
```

**See Also:** [`dutycycle`](../d-2/dutycycle.md) · [`falltime`](../f-1/falltime.md) · [`midcross`](../m-1/midcross.md) · [`pulseperiod`](../p-2/pulseperiod.md) · [`pulsesep`](../p-2/pulsesep.md) · [`pulsewidth`](../p-2/pulsewidth.md) · [`risetime`](../r-1/risetime.md) · [`settlingtime`](../s-1/settlingtime.md)
<!-- END GENERATED -->

Overshoot of each transition.

## Details

- `overshoot(x, opts?)` measures the largest deviation above the final state (`'postshoot'`) or above the initial state (`'preshoot'`) in percent of the amplitude, matching MATLAB `overshoot`.
- The result is `{ percent, polarity, reference, ... }` with the aberration of each transition.

## Examples

### Basic Examples

```ts
overshoot([0, 0, 1.2, 1, 1]).percent; // => [19.879518072289148]
```

## See Also

[`undershoot`](../u-v/undershoot.md) measures the deviations below the state.
