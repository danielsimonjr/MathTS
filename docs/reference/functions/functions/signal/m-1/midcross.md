# midcross

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/pulse-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/pulse-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
midcross(x: SignalInput, opts?: MidcrossOptions): MidcrossResult
```

**See Also:** [`dutycycle`](../d-2/dutycycle.md) · [`falltime`](../f-1/falltime.md) · [`overshoot`](../n-o/overshoot.md) · [`pulseperiod`](../p-2/pulseperiod.md) · [`pulsesep`](../p-2/pulsesep.md) · [`pulsewidth`](../p-2/pulsewidth.md) · [`risetime`](../r-1/risetime.md) · [`settlingtime`](../s-1/settlingtime.md)
<!-- END GENERATED -->

Mid-reference-level crossings.

## Details

- `midcross(x, opts?)` returns `{ crossings, level }`: the times at which a two-level waveform crosses its mid level, interpolated between the samples that straddle it (MATLAB `midcross`).
- `midPercent` shifts the reference level (default 50).

## Examples

### Basic Examples

```ts
midcross([0, 0, 0, 2, 2, 2, 0, 0, 2, 2, 2, 0]).crossings; // => [2.5, 5.5, 7.5, 10.5]
```

## See Also

[`pulsewidth`](../p-2/pulsewidth.md) spans the crossings of one pulse.
