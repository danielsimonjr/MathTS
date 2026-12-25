# falltime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/pulse-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/pulse-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
falltime(x: SignalInput, opts?: TransitionOptions): TransitionTimeResult
```

**See Also:** [`dutycycle`](../d-2/dutycycle.md) · [`midcross`](../m-1/midcross.md) · [`overshoot`](../n-o/overshoot.md) · [`pulseperiod`](../p-2/pulseperiod.md) · [`pulsesep`](../p-2/pulsesep.md) · [`pulsewidth`](../p-2/pulsewidth.md) · [`risetime`](../r-1/risetime.md) · [`settlingtime`](../s-1/settlingtime.md)
<!-- END GENERATED -->

Falling transition times.

## Details

- `falltime(x, opts?)` measures the time of each falling transition between the 90 % and the 10 % reference level, matched to the waveform states, MATLAB `falltime`.
- The result is `{ duration, levels, instants }`.

## Examples

### Basic Examples

```ts
falltime([1, 1, 0, 0]).duration; // => [0.792]
```

## See Also

[`risetime`](../r-1/risetime.md) measures the rising transitions.
