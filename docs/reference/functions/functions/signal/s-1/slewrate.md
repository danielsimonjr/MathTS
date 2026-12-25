# slewrate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/pulse-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/pulse-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
slewrate(x: SignalInput, opts?: TransitionOptions): SlewrateResult
```

**See Also:** [`dutycycle`](../d-2/dutycycle.md) · [`falltime`](../f-1/falltime.md) · [`midcross`](../m-1/midcross.md) · [`overshoot`](../n-o/overshoot.md) · [`pulseperiod`](../p-2/pulseperiod.md) · [`pulsesep`](../p-2/pulsesep.md) · [`pulsewidth`](../p-2/pulsewidth.md) · [`risetime`](../r-1/risetime.md)
<!-- END GENERATED -->

Slope of each transition.

## Details

- `slewrate(x, opts?)` measures the slope of each transition between the 10 % and the 90 % reference level over the time between its crossings, MATLAB `slewrate`.
- The result is `{ rate, lowerCross, upperCross, lowerLevel, upperLevel }`.

## Examples

### Basic Examples

```ts
slewrate([0, 0, 1, 1]).rate; // => [1]
```

## See Also

[`risetime`](../r-1/risetime.md) reports the duration instead of the slope.
