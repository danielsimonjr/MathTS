# interpolateSignal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/multirate/interpolate-signal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/multirate/interpolate-signal.ts)

**Surfaces:** functions export

**Usage**

```ts
interpolateSignal(x: SignalInput, r: number, opts?: InterpolateSignalOptions): number[]
```

**See Also:** [`fillgaps`](../f-1/fillgaps.md)
<!-- END GENERATED -->

Interpolate a signal to a higher rate.

## Details

- `interpolateSignal(x, r, opts?)` raises the sample rate by the factor `r` with a lowpass filter that minimizes the mean-square error for the bandwidth `cutoff` (MATLAB `interp`).
- The input samples stay unchanged in the output (`y[k r] = x[k]`), and beyond the ends the signal continues turned by 180° about the end samples.

## Examples

### Basic Examples

```ts
interpolateSignal([1, 2, 3, 4, 5, 6, 7, 8, 9], 2).length; // => 18
```

## See Also

[`fillgaps`](../f-1/fillgaps.md) keeps the rate and closes gaps.
