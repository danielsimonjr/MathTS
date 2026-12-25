# settlingtime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/pulse-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/pulse-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
settlingtime(x: SignalInput, opts: SettlingOptions): SettlingResult
```

**See Also:** [`dutycycle`](../d-2/dutycycle.md) · [`falltime`](../f-1/falltime.md) · [`midcross`](../m-1/midcross.md) · [`overshoot`](../n-o/overshoot.md) · [`pulseperiod`](../p-2/pulseperiod.md) · [`pulsesep`](../p-2/pulsesep.md) · [`pulsewidth`](../p-2/pulsewidth.md) · [`risetime`](../r-1/risetime.md)
<!-- END GENERATED -->

Settling time of each transition.

## Details

- `settlingtime(x, opts)` measures, for each transition, the time from the mid crossing to the last entry of the waveform into the boundary that `tolerance` (default 2 %) draws around the final state, matching MATLAB `settlingtime`.
- `duration` (required) is the interval over which the state can settle; the search ends at the next transition or the end of the data, whichever comes first.
- The result is `{ duration, levels, instants }`.

## Examples

### Basic Examples

```ts
settlingtime([0, 0, 1, 1.02, 1], { tolerance: 0.05, duration: 5 }).duration.length; // => 1
```

### Possible Issues

A transition that never settles inside the `duration` window gives an infinite time.

## See Also

[`risetime`](../r-1/risetime.md) measures the transition itself.
