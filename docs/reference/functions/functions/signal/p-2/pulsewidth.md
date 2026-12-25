# pulsewidth

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/pulse-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/pulse-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
pulsewidth(x: SignalInput, opts?: PulseTrainOptions): PulseResult
```

**See Also:** [`dutycycle`](../d-2/dutycycle.md) · [`falltime`](../f-1/falltime.md) · [`midcross`](../m-1/midcross.md) · [`overshoot`](../n-o/overshoot.md) · [`pulseperiod`](pulseperiod.md) · [`pulsesep`](pulsesep.md) · [`risetime`](../r-1/risetime.md) · [`settlingtime`](../s-1/settlingtime.md)
<!-- END GENERATED -->

Width of each pulse.

## Details

- `pulsewidth(x, opts?)` measures each pulse of a two-level waveform between its mid crossings, matching MATLAB `pulsewidth`.
- The result is `{ values, initialCross, finalCross, nextCross, level }`; `midPercent` shifts the reference level (default 50).

## Examples

### Basic Examples

```ts
pulsewidth([0, 0, 0, 2, 2, 2, 0, 0, 2, 2, 2, 0]).values; // => [3, 3]
```

## See Also

[`pulseperiod`](pulseperiod.md) measures the time to the next pulse.
