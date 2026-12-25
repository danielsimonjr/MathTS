# sfdr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/measurements/harmonic-distortion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/measurements/harmonic-distortion.ts)

**Surfaces:** functions export

**Usage**

```ts
sfdr(x: SignalOrSpectrum, opts?: SfdrOptions): SfdrResult
```

**See Also:** [`sinad`](sinad.md) · [`snr`](snr.md) · [`thd`](../t/thd.md) · [`toi`](../t/toi.md)
<!-- END GENERATED -->

Spurious-free dynamic range.

## Details

- `sfdr(x, opts?)` returns `{ sfdr, spurPower, spurFrequency }`: the ratio of the strongest tone to the strongest other component of the spectrum, with DC removed, in dB (MATLAB `sfdr`).
- `minSpurDistance` ignores the spur candidates that lie closer than its distance to the tone.
- A short signal reads as constant to this measure; it needs enough samples that the Kaiser window's main lobe stays inside one tone.

## Examples

### Basic Examples

```ts
const x = [];
for (let k = 0; k < 64; k++) x.push(Math.sin((2 * Math.PI * k) / 8));
sfdr(x, { fs: 64 }).sfdr; // => 300.2826272842755
```

## See Also

[`snr`](../s-1/snr.md) sums the whole rest of the spectrum instead of taking its peak.
