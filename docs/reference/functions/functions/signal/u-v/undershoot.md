# undershoot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/pulse-metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/pulse-metrics.ts)

**Surfaces:** functions export

**Usage**

```ts
undershoot(x: SignalInput, opts?: AberrationOptions): AberrationResult
```

**See Also:** [`dutycycle`](../d-2/dutycycle.md) · [`falltime`](../f-1/falltime.md) · [`midcross`](../m-1/midcross.md) · [`overshoot`](../n-o/overshoot.md) · [`pulseperiod`](../p-2/pulseperiod.md) · [`pulsesep`](../p-2/pulsesep.md) · [`pulsewidth`](../p-2/pulsewidth.md) · [`risetime`](../r-1/risetime.md)
<!-- END GENERATED -->

Undershoot of each transition.

## Details

- `undershoot(x, opts?)` measures the largest deviation below the final state (`'postshoot'`) or below the initial state (`'preshoot'`) in percent of the amplitude, matching MATLAB `undershoot`.

## Examples

### Basic Examples

```ts
undershoot([1, 1, -0.2, 0, 0]).percent; // => [19.87951807228913]
```

## See Also

[`overshoot`](../n-o/overshoot.md) measures the deviations above the state.
