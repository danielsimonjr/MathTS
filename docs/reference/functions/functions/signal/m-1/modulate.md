# modulate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/modulation-pulses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/modulation-pulses.ts)

**Surfaces:** functions export

**Usage**

```ts
modulate(x: RealSeq, fc: number, fs: number, method: ModulationMethod = 'am', opt?: number | RealSeq): number[]
```

**See Also:** [`demod`](../d-1/demod.md) · [`diric`](../d-2/diric.md) · [`gauspuls`](../g-h/gauspuls.md) · [`gmonopuls`](../g-h/gmonopuls.md) · [`marcumq`](marcumq.md) · [`pulstran`](../p-2/pulstran.md) · [`rectpuls`](../r-1/rectpuls.md) · [`sawtoothWave`](../s-1/sawtoothWave.md)
<!-- END GENERATED -->

Analog modulation of a baseband signal.

## Details

- `modulate(x, fc, fs, method?, opt?)` caries the baseband message `x` on the cosine of `2π fc n / fs`, matching MATLAB `modulate`; `fc` must be positive and below `fs / 2`.
- Methods: `'am'` and `'amdsb-sc'` (default, suppressed carrier), `'amdsb-tc'` (with `opt` as the carrier offset, default `min(x)`), `'amssb'` (single sideband), `'fm'` (`opt` scales the cumulative phase), `'pm'` (`opt` scales the phase), `'qam'` (`opt` is the quadrature vector), `'pwm'` and `'ppm'`.
- The input must lie in `[0, 1]` for `'pwm'` and `'ppm'`.

## Examples

### Basic Examples

```ts
modulate([1, 0, -1], 2, 8, 'am'); // => [1, 0, 1]
```

## See Also

[`demod`](../d-1/demod.md) recovers the message, and [`vco`](../u-v/vco.md) moves the carrier frequency instead of the amplitude.
