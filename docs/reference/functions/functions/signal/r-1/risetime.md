# risetime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/pulse-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/pulse-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
risetime(x: SignalInput, opts?: TransitionOptions): TransitionTimeResult
```

**See Also:** [`dutycycle`](../d-2/dutycycle.md) · [`falltime`](../f-1/falltime.md) · [`midcross`](../m-1/midcross.md) · [`overshoot`](../n-o/overshoot.md) · [`pulseperiod`](../p-2/pulseperiod.md) · [`pulsesep`](../p-2/pulsesep.md) · [`pulsewidth`](../p-2/pulsewidth.md) · [`settlingtime`](../s-1/settlingtime.md)
<!-- END GENERATED -->

Rising transition times.

## Details

- `risetime(x, opts?)` measures the time of each rising transition between the 10 % and the 90 % reference level, matched to the waveform states, MATLAB `risetime`.
- The result is `{ duration, levels, instants }`.

## Examples

### Basic Examples

```ts
risetime([0, 0, 1, 1]).duration; // => [0.792]
```

## See Also

[`falltime`](../f-1/falltime.md) measures the falling transitions, and [`slewrate`](../s-1/slewrate.md) their slope.
