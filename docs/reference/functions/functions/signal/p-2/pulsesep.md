# pulsesep

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/pulse-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/pulse-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
pulsesep(x: SignalInput, opts?: PulseTrainOptions): PulseResult
```

**See Also:** [`dutycycle`](../d-2/dutycycle.md) · [`falltime`](../f-1/falltime.md) · [`midcross`](../m-1/midcross.md) · [`overshoot`](../n-o/overshoot.md) · [`pulseperiod`](pulseperiod.md) · [`pulsewidth`](pulsewidth.md) · [`risetime`](../r-1/risetime.md) · [`settlingtime`](../s-1/settlingtime.md)
<!-- END GENERATED -->

Separation of adjacent pulses.

## Details

- `pulsesep(x, opts?)` measures the time from the end of each pulse to the start of the next, matching MATLAB `pulsesep`.
- The result is `{ values, initialCross, finalCross, nextCross, level }`.

## Examples

### Basic Examples

```ts
pulsesep([0, 0, 0, 2, 2, 2, 0, 0, 2, 2, 2, 0]).values; // => [2]
```

## See Also

[`pulseperiod`](pulseperiod.md) includes the pulse itself.
