# dutycycle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/pulse-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/pulse-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
dutycycle(tau: number, prf: number): number
dutycycle(x: SignalInput, opts?: PulseTrainOptions): PulseResult
dutycycle(x: SignalInput | number, opts?: PulseTrainOptions | number): PulseResult | number
```

**See Also:** [`falltime`](../f-1/falltime.md) · [`midcross`](../m-1/midcross.md) · [`overshoot`](../n-o/overshoot.md) · [`pulseperiod`](../p-2/pulseperiod.md) · [`pulsesep`](../p-2/pulsesep.md) · [`pulsewidth`](../p-2/pulsewidth.md) · [`risetime`](../r-1/risetime.md) · [`settlingtime`](../s-1/settlingtime.md)
<!-- END GENERATED -->

Duty cycle of a pulse train.

## Details

- `dutycycle(tau, prf)` for two numbers gives the product of a pulse width `tau` and a repetition frequency `prf`.
- `dutycycle(x, opts?)` measures the pulse train: the ratio of each pulse width to the next period.
- The result is `{ values, initialCross, finalCross, nextCross, level }`, with `level` the mid level of the two states.

## Examples

### Basic Examples

```ts
dutycycle(0.002, 100); // => 0.2
```

## See Also

[`pulsewidth`](../p-2/pulsewidth.md) measures the widths that this ratio uses.
