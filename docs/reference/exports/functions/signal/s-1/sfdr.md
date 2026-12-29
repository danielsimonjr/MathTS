# sfdr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/measurements/harmonic-distortion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/measurements/harmonic-distortion.ts)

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

A 43 Hz spur at 1% of the 16 Hz carrier’s amplitude gives 40 dB of spurious-free dynamic range.

```ts
const x = [];
for (let k = 0; k < 256; k++) {
  const t = k / 128;
  x.push(Math.sin(2 * Math.PI * 16 * t) + 0.01 * Math.sin(2 * Math.PI * 43 * t));
}
Math.round(sfdr(x, { fs: 128 }).sfdr * 100) / 100; // => 40
```

## See Also

[`snr`](../s-1/snr.md) sums the whole rest of the spectrum instead of taking its peak.
