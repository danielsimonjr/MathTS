# pulseperiod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/pulse-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/pulse-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
pulseperiod(x: SignalInput, opts?: PulseTrainOptions): PulseResult
```

**See Also:** [`dutycycle`](../d-2/dutycycle.md) · [`falltime`](../f-1/falltime.md) · [`midcross`](../m-1/midcross.md) · [`overshoot`](../n-o/overshoot.md) · [`pulsesep`](pulsesep.md) · [`pulsewidth`](pulsewidth.md) · [`risetime`](../r-1/risetime.md) · [`settlingtime`](../s-1/settlingtime.md)
<!-- END GENERATED -->

Period of each pulse.

## Details

- `pulseperiod(x, opts?)` measures the time from the first mid crossing of each pulse to that of the next one, matching MATLAB `pulseperiod`.
- The result is `{ values, initialCross, finalCross, nextCross, level }`.

## Examples

### Basic Examples

```ts
const p = pulseperiod([0, 0, 0, 2, 2, 2, 0, 0, 2, 2, 2, 0]);
p.values; // => [5]
```

## See Also

[`pulsesep`](pulsesep.md) measures the gap between pulses, and [`dutycycle`](../d-2/dutycycle.md) their ratio.
