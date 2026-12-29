# sinad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/measurements/harmonic-distortion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/measurements/harmonic-distortion.ts)

**Surfaces:** functions export

**Usage**

```ts
sinad(x: SignalOrSpectrum, opts?: ToneOptions): SinadResult
```

**See Also:** [`sfdr`](sfdr.md) · [`snr`](snr.md) · [`thd`](../t/thd.md) · [`toi`](../t/toi.md)
<!-- END GENERATED -->

Signal to noise and distortion ratio.

## Details

- `sinad(x, opts?)` returns `{ sinad, noiseDistortionPower }`: everything except DC and the strongest tone counts as noise or distortion, in dBc (MATLAB `sinad`).

## Examples

### Basic Examples

Add a second harmonic at 1% of the 16 Hz fundamental’s amplitude. The resulting distortion limits the ratio to 40 dB.

```ts
const x = [];
for (let k = 0; k < 256; k++) {
  const t = k / 128;
  x.push(Math.sin(2 * Math.PI * 16 * t) + 0.01 * Math.sin(2 * Math.PI * 32 * t));
}
Math.round(sinad(x, { fs: 128 }).sinad * 100) / 100; // => 40
```

## See Also

[`snr`](../s-1/snr.md) leaves the harmonics out of the noise, and [`thd`](../t/thd.md) lists them.
