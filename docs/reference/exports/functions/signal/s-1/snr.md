# snr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/measurements/harmonic-distortion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/measurements/harmonic-distortion.ts)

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

Measure a 16 Hz tone with a 43 Hz interferer at 1% of its amplitude. The interferer is outside the harmonic series, so it counts toward noise.

```ts
const x = [];
for (let k = 0; k < 256; k++) {
  const t = k / 128;
  x.push(Math.sin(2 * Math.PI * 16 * t) + 0.01 * Math.sin(2 * Math.PI * 43 * t));
}
Math.round(snr(x, { fs: 128 }).snr * 100) / 100; // => 40
```

## See Also

[`thd`](../t/thd.md) keeps the harmonics inside the distortion budget, and [`sinad`](../s-1/sinad.md) folds them into the noise.
