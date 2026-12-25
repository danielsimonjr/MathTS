# sinad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/harmonic-distortion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/harmonic-distortion.ts)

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

```ts
const x = [];
for (let k = 0; k < 64; k++) x.push(Math.sin((2 * Math.PI * k) / 8));
sinad(x, { fs: 64 }).sinad; // => 294.4916446818252
```

## See Also

[`snr`](../s-1/snr.md) leaves the harmonics out of the noise, and [`thd`](../t/thd.md) lists them.
