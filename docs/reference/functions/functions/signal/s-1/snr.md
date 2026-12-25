# snr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/harmonic-distortion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/harmonic-distortion.ts)

**Surfaces:** functions export

**Usage**

```ts
snr(x: SignalOrSpectrum, opts?: HarmonicOptions | SignalInput): SnrResult
```

**See Also:** [`sfdr`](sfdr.md) · [`sinad`](sinad.md) · [`thd`](../t/thd.md) · [`toi`](../t/toi.md)
<!-- END GENERATED -->

Signal-to-noise ratio.

## Details

- `snr(x, opts?)` returns `{ snr }` in dBc of the strongest tone against everything that is not DC, the tone or a harmonic, measured on the Kaiser (`beta = 38`) periodogram (MATLAB `snr`).
- With a noise vector `y` the ratio is `20 log10(rssq(x) / rssq(y))`, and both vectors must have the same length.
- `harmonics` counts the tones of the fundamental (default 6), and `aliased` folds them.

## Examples

### Basic Examples

```ts
const x = [];
for (let k = 0; k < 64; k++) x.push(Math.sin((2 * Math.PI * k) / 8));
snr(x, { fs: 64 }).snr; // => 293.7497160885298
```

## See Also

[`thd`](../t/thd.md) keeps the harmonics inside the distortion budget, and [`sinad`](../s-1/sinad.md) folds them into the noise.
