# thd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/harmonic-distortion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/harmonic-distortion.ts)

**Surfaces:** functions export

**Usage**

```ts
thd(x: SignalOrSpectrum, opts?: HarmonicOptions): ThdResult
```

**See Also:** [`sfdr`](../s-1/sfdr.md) · [`sinad`](../s-1/sinad.md) · [`snr`](../s-1/snr.md) · [`toi`](toi.md)
<!-- END GENERATED -->

Total harmonic distortion.

## Details

- `thd(x, opts?)` returns `{ thd, harmonicPower, harmonicFrequency }`: the power of the harmonics 2 to `harmonics` (default 6) relative to the strongest tone, in dBc (MATLAB `thd`).
- `aliased` folds the harmonic frequencies back into `[0, fs/2]`; an unfolded harmonic above Nyquist leaves a `NaN` entry.

## Examples

### Basic Examples

```ts
const x = [];
for (let k = 0; k < 64; k++) x.push(Math.sin((2 * Math.PI * k) / 8));
thd(x, { fs: 64 }).harmonicPower.length; // => 6
```

## See Also

[`snr`](../s-1/snr.md) counts the harmonics as signal, and [`sinad`](../s-1/sinad.md) as noise.
