# srs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/vibration/shock-response.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/vibration/shock-response.ts)

**Surfaces:** functions export

**Usage**

```ts
srs(x: SignalInput, fs: number, f: SignalInput, opts?: SrsOptions): number[]
```

<!-- END GENERATED -->

Shock response spectrum.

## Details

- `srs(x, fs, f, opts?)` computes the peak response of the single-DOF oscillators at the natural frequencies `f` to the base acceleration `x`, with a viscous `damping` (default 0.05), by the ramp-invariant method of Smallwood and ISO 18431-4.
- `response` selects the measured quantity (`'absolute-acceleration'` by default), and `peak` or `time` shifts the window of the maximum.
- Sample at least 10 times faster than the highest frequency, or a peak between two samples is missed.

## Examples

### Basic Examples

```ts
srs([0, 0, 1, 0, 0], 4, [10]).length; // => 1
```

## See Also

[`rainflow`](../r-1/rainflow.md) counts the cycles of the same load history.
