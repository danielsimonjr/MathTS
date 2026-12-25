# tsa

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/vibration/averages-and-envelopes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/vibration/averages-and-envelopes.ts)

**Surfaces:** functions export

**Usage**

```ts
tsa(x: SignalInput, fs: number, pulses: SignalInput | number, opts?: TsaOptions): TsaResult
```

**See Also:** [`envspectrum`](../e/envspectrum.md)
<!-- END GENERATED -->

Time-synchronous average.

## Details

- `tsa(x, fs, pulses, opts?)` resamples each rotation of the signal (between the `pulses` times, or each `pulses` interval) to the same number of samples and averages the samples of equal phase, leaving `{ average, t, phase, rpm, segments }` — the part of the signal the rotation carries, without what is not locked to it (MATLAB `tsa`).
- `pulsesPerRotation` and `numRotations` group the pulses; `method` is `'linear'` (default), `'spline'`, `'pchip'` or `'fft'`.

## Examples

### Basic Examples

```ts
const a = tsa([0, 1, 0, -1], 8, 0.1);
a.segments; // => 3
```

## See Also

[`envspectrum`](../e/envspectrum.md) demodulates the averaged signal.
